use std::fs;
use std::io::Write;
use std::path::PathBuf;
use std::process::Command;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use tauri::{Manager, RunEvent, State};

// 学習バックアップの上限(backup-schema.tsのMAX_BACKUP_BYTES)と揃える。
// 小さくすると、読み込めたバックアップがメモの保存だけで失敗する
const MAX_ANNOTATIONS_BYTES: usize = 32 * 1024 * 1024;
static TMP_COUNTER: AtomicU64 = AtomicU64::new(0);

// マーカー・メモと学習DBの保存先・排他制御をsetup時に一度だけ確定する
struct AnnotationsState {
    dir: Result<PathBuf, String>,
    lock: Arc<Mutex<()>>,
}

// 以前はexeの隣に保存していた。新しい場所にまだ無ければこちらを読む
fn legacy_annotations_path() -> Option<PathBuf> {
    let exe = std::env::current_exe().ok()?;
    Some(exe.parent()?.join("annotations.json"))
}

async fn run_blocking<T, F>(f: F) -> Result<T, String>
where
    T: Send + 'static,
    F: FnOnce() -> Result<T, String> + Send + 'static,
{
    tauri::async_runtime::spawn_blocking(f)
        .await
        .map_err(|e| format!("background task failed: {e}"))?
}

// ファイルが無い場合はNoneを返し、「全部消した」空の配列と区別する。
// フロント側はNoneのときだけlocalStorageの控えを使う
#[tauri::command]
async fn load_annotations(state: State<'_, AnnotationsState>) -> Result<Option<String>, String> {
    let dir = state.dir.clone()?;
    let lock = Arc::clone(&state.lock);
    run_blocking(move || {
        let _guard = lock.lock().map_err(|e| e.to_string())?;
        let path = dir.join("annotations.json");
        if path.is_file() {
            return fs::read_to_string(&path)
                .map(Some)
                .map_err(|e| e.to_string());
        }
        match legacy_annotations_path() {
            Some(old) if old.is_file() => fs::read_to_string(&old)
                .map(Some)
                .map_err(|e| e.to_string()),
            _ => Ok(None),
        }
    })
    .await
}

// 一時ファイルへ書き切ってからrenameで置き換える。
// 排他ロック + 一意な一時ファイル名 + JSON検証 + Windows向けリトライで破損を防ぐ
#[tauri::command]
async fn save_annotations(state: State<'_, AnnotationsState>, data: String) -> Result<(), String> {
    if data.len() > MAX_ANNOTATIONS_BYTES {
        return Err(String::from("annotations payload exceeds size limit"));
    }
    let parsed: serde_json::Value =
        serde_json::from_str(&data).map_err(|_| String::from("invalid annotations JSON"))?;
    if !parsed.is_array() {
        return Err(String::from("annotations payload must be a JSON array"));
    }
    let dir = state.dir.clone()?;
    let lock = Arc::clone(&state.lock);
    run_blocking(move || {
        let _guard = lock.lock().map_err(|e| e.to_string())?;
        fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        let path = dir.join("annotations.json");
        let seq = TMP_COUNTER.fetch_add(1, Ordering::Relaxed);
        let tmp = dir.join(format!("annotations.{}.{}.tmp", std::process::id(), seq));

        let write_result = (|| -> Result<(), String> {
            let mut file = fs::File::create(&tmp).map_err(|e| e.to_string())?;
            file.write_all(data.as_bytes()).map_err(|e| e.to_string())?;
            // renameの前に中身を確実にディスクへ書き出す(しないと停電後に空ファイルが残りうる)
            file.sync_all().map_err(|e| e.to_string())?;
            drop(file);

            let mut last_err = None;
            for attempt in 0..4 {
                match fs::rename(&tmp, &path) {
                    Ok(()) => return Ok(()),
                    Err(err) => {
                        last_err = Some(err);
                        if attempt < 3 {
                            std::thread::sleep(Duration::from_millis(25 * (attempt + 1) as u64));
                        }
                    }
                }
            }
            Err(last_err
                .map(|e| e.to_string())
                .unwrap_or_else(|| String::from("failed to replace annotations.json")))
        })();

        if write_result.is_err() {
            let _ = fs::remove_file(&tmp);
        }
        write_result
    })
    .await
}

// 外部リンクをOSの既定ブラウザで開く。
// WebView内で外部サイトへ遷移するとアプリ画面に戻れなくなるため、
// フロント側(+layout.svelte)がリンクのクリックを横取りしてこのコマンドを呼ぶ
#[tauri::command]
fn open_external(url: String) -> Result<(), String> {
    // 許可するのはhttps・http・mailtoと、RFC 3986の安全な文字だけ(シェル経由や不正制御文字を拒否)
    let target = ["https://", "http://", "mailto:"]
        .iter()
        .find_map(|scheme| url.strip_prefix(scheme))
        .unwrap_or("");
    let has_target = !target.is_empty() && !target.starts_with('/');
    let safe = has_target
        && url.len() <= 2048
        && url
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || "-._~:/?#[]@!$&()*+,;=%".contains(c));
    if !safe {
        return Err(String::from("This URL cannot be opened."));
    }
    #[cfg(target_os = "windows")]
    let mut cmd = Command::new("explorer");
    #[cfg(target_os = "macos")]
    let mut cmd = Command::new("open");
    #[cfg(all(unix, not(target_os = "macos")))]
    let mut cmd = Command::new("xdg-open");

    let mut child = cmd.arg(&url).spawn().map_err(|e| e.to_string())?;
    std::thread::spawn(move || {
        let _ = child.wait();
    });
    Ok(())
}

// ===== 学習(間隔反復 + 進捗): 埋め込みSQLite + FSRS =====
// 重い処理・スキーマ・FSRSはstudy-core側。ここはArc<Mutex>で包んでバックグラウンド実行する。

// 開けなかったときは理由を持っておき、画面に出す(空の進捗だけ見せて黙らない)。
struct StudyState(Arc<Mutex<Result<study_core::Store, String>>>);

// 学習DBと注釈の保存先:
//  - 便携(無安装)版: exeの隣に `data/` フォルダがあればそこへ(フォルダごと持ち運べる)
//  - 安装版: OSのアプリデータ領域(常に書き込め、外には出ない)
fn resolve_data_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            let portable = dir.join("data");
            if portable.is_dir() {
                return Ok(portable);
            }
        }
    }
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

fn validate_lang(lang: &str) -> Result<(), String> {
    if matches!(lang, "zh" | "ja" | "en") {
        Ok(())
    } else {
        Err(String::from("invalid language"))
    }
}

fn validate_id_part(value: &str, name: &str) -> Result<(), String> {
    if value.is_empty() || value.len() > 128 {
        Err(format!("invalid {name}"))
    } else {
        Ok(())
    }
}

fn validate_timestamp(ts: i64, name: &str) -> Result<(), String> {
    if (0..=study_core::MAX_TIMESTAMP).contains(&ts) {
        Ok(())
    } else {
        Err(format!("invalid {name}"))
    }
}

async fn with_store_async<T, F>(state: &State<'_, StudyState>, f: F) -> Result<T, String>
where
    T: Send + 'static,
    F: FnOnce(&study_core::Store) -> study_core::StudyResult<T> + Send + 'static,
{
    let arc = Arc::clone(&state.0);
    run_blocking(move || {
        let guard = arc.lock().map_err(|e| e.to_string())?;
        let store = guard.as_ref().map_err(|e| e.clone())?;
        f(store).map_err(|e| e.to_string())
    })
    .await
}

#[tauri::command]
#[allow(clippy::too_many_arguments)]
async fn study_record_answer(
    state: State<'_, StudyState>,
    lang: String,
    slug: String,
    qn: i64,
    qhash: String,
    correct: bool,
    elapsed_ms: Option<i64>,
    now: i64,
) -> Result<study_core::Card, String> {
    validate_lang(&lang)?;
    validate_id_part(&slug, "slug")?;
    validate_id_part(&qhash, "qhash")?;
    if !(1..=1000).contains(&qn) {
        return Err(String::from("invalid question number"));
    }
    validate_timestamp(now, "timestamp")?;
    let clamped_elapsed = elapsed_ms.map(|ms| ms.clamp(0, study_core::MAX_SAFE));
    with_store_async(&state, move |s| {
        s.record_answer(
            study_core::CardMeta {
                lang,
                slug,
                qn,
                qhash,
            },
            correct,
            clamped_elapsed,
            now,
        )
    })
    .await
}

#[tauri::command]
async fn study_all_cards(
    state: State<'_, StudyState>,
    lang: String,
) -> Result<Vec<study_core::Card>, String> {
    validate_lang(&lang)?;
    with_store_async(&state, move |s| s.all_cards(&lang)).await
}

#[tauri::command]
async fn study_all_reviews(
    state: State<'_, StudyState>,
    lang: String,
) -> Result<Vec<study_core::Review>, String> {
    validate_lang(&lang)?;
    with_store_async(&state, move |s| s.all_reviews(&lang)).await
}

#[tauri::command]
async fn study_mark_read(
    state: State<'_, StudyState>,
    lang: String,
    slug: String,
    ts: i64,
) -> Result<(), String> {
    validate_lang(&lang)?;
    validate_id_part(&slug, "slug")?;
    validate_timestamp(ts, "timestamp")?;
    with_store_async(&state, move |s| s.mark_read(&lang, &slug, ts)).await
}

#[tauri::command]
async fn study_read_slugs(
    state: State<'_, StudyState>,
    lang: String,
) -> Result<Vec<String>, String> {
    validate_lang(&lang)?;
    with_store_async(&state, move |s| s.read_slugs(&lang)).await
}

/// 学習DBを開けなかった理由。開けていればNone。
#[tauri::command]
fn study_open_error(state: State<'_, StudyState>) -> Option<String> {
    match state.0.lock() {
        Ok(guard) => guard.as_ref().err().cloned(),
        Err(e) => Some(e.to_string()),
    }
}

#[tauri::command]
async fn study_reset(state: State<'_, StudyState>) -> Result<(), String> {
    with_store_async(&state, |s| s.reset_progress()).await
}

#[tauri::command]
async fn study_export_snapshot(
    state: State<'_, StudyState>,
) -> Result<study_core::StudySnapshot, String> {
    with_store_async(&state, |s| s.export_snapshot()).await
}

#[tauri::command]
async fn study_import_snapshot(
    state: State<'_, StudyState>,
    snapshot: study_core::StudySnapshot,
) -> Result<(), String> {
    with_store_async(&state, move |s| s.import_snapshot(&snapshot)).await
}

// Computation only: no filesystem paths or external API calls accepted from the UI.
#[tauri::command]
async fn lab_tokenize(
    kind: String,
    text: String,
) -> Result<whats_llm_core::tokenizers::Tokenized, String> {
    run_blocking(move || whats_llm_core::native::tokenize(&kind, &text)).await
}

#[tauri::command]
async fn lab_community_count(text: String) -> Result<whats_llm_core::Count, String> {
    run_blocking(move || whats_llm_core::native::community(&text)).await
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            lab_tokenize,
            lab_community_count,
            load_annotations,
            save_annotations,
            open_external,
            study_record_answer,
            study_all_cards,
            study_all_reviews,
            study_mark_read,
            study_read_slugs,
            study_reset,
            study_open_error,
            study_export_snapshot,
            study_import_snapshot
        ])
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            let resolved_dir = resolve_data_dir(app.handle());
            // 学習DBを開く。失敗してもアプリ自体は動かし、理由は画面に出す(study_open_error)。
            let store = resolved_dir.as_ref().map_err(Clone::clone).and_then(|dir| {
                study_core::Store::open(&dir.join("whatsllm.db")).map_err(|e| e.to_string())
            });
            if let Err(e) = &store {
                log::warn!("study store init failed: {e}");
            }
            app.manage(AnnotationsState {
                dir: resolved_dir,
                lock: Arc::new(Mutex::new(())),
            });
            app.manage(StudyState(Arc::new(Mutex::new(store))));
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app_handle, event| {
        if let RunEvent::Exit = event {
            if let Some(state) = app_handle.try_state::<StudyState>() {
                if let Ok(guard) = state.0.lock() {
                    if let Ok(store) = guard.as_ref() {
                        if let Err(err) = store.checkpoint_truncate() {
                            log::warn!("study store WAL checkpoint on exit failed: {err}");
                        }
                    }
                }
            }
        }
    });
}
