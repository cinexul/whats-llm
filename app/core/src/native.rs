//! Desktop adapter: fixed local assets, identical core types to the WASM build.
use crate::{
    tokenizers::{TextTokenizer, Tokenized},
    CommunityCounter, Count,
};
use std::{
    io::Read,
    sync::{Arc, Mutex},
};
fn inflate(bytes: &[u8]) -> Result<String, String> {
    let mut buf = Vec::new();
    flate2::read::GzDecoder::new(bytes)
        .take(crate::MAX_JSON_BYTES as u64 + 1)
        .read_to_end(&mut buf)
        .map_err(|e| e.to_string())?;
    if buf.len() > crate::MAX_JSON_BYTES {
        return Err("Decompressed tokenizer asset exceeds size limit".into());
    }
    String::from_utf8(buf).map_err(|e| e.to_string())
}
fn check(text: &str) -> Result<(), String> {
    if text.len() > crate::MAX_INPUT_BYTES {
        Err("Text is too long for the teaching experiment".into())
    } else {
        Ok(())
    }
}
fn get_or_init<T>(
    slot: &Mutex<Option<Arc<T>>>,
    init: impl FnOnce() -> Result<T, String>,
) -> Result<Arc<T>, String> {
    {
        let guard = slot.lock().map_err(|e| e.to_string())?;
        if let Some(value) = guard.as_ref() {
            return Ok(Arc::clone(value));
        }
    }
    let created = Arc::new(init()?);
    let mut guard = slot.lock().map_err(|e| e.to_string())?;
    Ok(Arc::clone(guard.get_or_insert(created)))
}
pub fn tokenize(kind: &str, text: &str) -> Result<Tokenized, String> {
    check(text)?;
    static O: Mutex<Option<Arc<TextTokenizer>>> = Mutex::new(None);
    static Q: Mutex<Option<Arc<TextTokenizer>>> = Mutex::new(None);
    let engine = match kind {
        "o200k" => get_or_init(&O, TextTokenizer::openai)?,
        "qwen38" => get_or_init(&Q, || {
            TextTokenizer::qwen(&inflate(include_bytes!(
                "../../static/tokenizers/qwen38.json.gz"
            ))?)
        })?,
        _ => return Err("Unknown tokenizer".into()),
    };
    engine.tokenize(text)
}
pub fn community(text: &str) -> Result<Count, String> {
    check(text)?;
    static C: Mutex<Option<Arc<CommunityCounter>>> = Mutex::new(None);
    let counter = get_or_init(&C, || {
        CommunityCounter::from_json(&inflate(include_bytes!(
            "../../static/tokenizers/ctok-v48.json.gz"
        ))?)
    })?;
    counter.estimate(text)
}
