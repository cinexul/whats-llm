//! FSRSによるスケジューリング。選択式クイズの正誤をFSRSの評価へ写像し、
//! カードの記憶状態(stability / difficulty)と次回復習日を更新する。
//! ここはDB非依存の純粋計算に保ち、単体でテストできるようにする。
use fsrs::{ItemState, MemoryState, NextStates, DEFAULT_PARAMETERS, FSRS};

use crate::{Card, StudyResult, STATE_RELEARNING, STATE_REVIEW};

/// 目標保持率(この確率で思い出せる頃に次回を組む)。Anki既定と同じ0.9。
pub const DEFAULT_RETENTION: f32 = 0.9;
const DAY_MS: i64 = 86_400_000;

/// FSRSの4段階評価。選択式では対=Good / 誤=Againの2値だけ使う。
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Rating {
    Again = 1,
    Hard = 2,
    Good = 3,
    Easy = 4,
}

impl Rating {
    /// 答题记录里存的数字(1–4)换回评价。
    pub fn from_i64(value: i64) -> Option<Rating> {
        match value {
            1 => Some(Rating::Again),
            2 => Some(Rating::Hard),
            3 => Some(Rating::Good),
            4 => Some(Rating::Easy),
            _ => None,
        }
    }
}

/// 1回の採点結果。
pub struct Scheduled {
    pub card: Card,
    pub rating: Rating,
    pub interval_days: i64,
}

pub struct Scheduler {
    fsrs: FSRS,
    retention: f32,
}

impl Scheduler {
    /// パラメータ(NoneでFSRS-6既定)と保持率からスケジューラを作る。
    /// あとで利用者自身の復習ログから学習したパラメータを差し込めるよう、引数で受ける。
    pub fn new(params: Option<&[f32]>, retention: f32) -> StudyResult<Self> {
        let fsrs = FSRS::new(params.unwrap_or(&DEFAULT_PARAMETERS))?;
        Ok(Self { fsrs, retention })
    }

    /// 既定パラメータ・既定保持率。
    pub fn with_defaults() -> Self {
        Self::new(None, DEFAULT_RETENTION).expect("FSRS default parameters are always valid")
    }

    /// 選択式の正誤 → 評価。対=Good、誤=Again。
    pub fn rating_from_correct(correct: bool) -> Rating {
        if correct {
            Rating::Good
        } else {
            Rating::Again
        }
    }

    /// 1回の作答でカードを更新した結果を返す(純粋計算)。
    /// `card` がnew(stability/difficultyがNone)なら初回として扱う。
    pub fn apply(&self, card: &Card, rating: Rating, now_ms: i64) -> StudyResult<Scheduled> {
        let memory = match (card.stability, card.difficulty) {
            (Some(s), Some(d)) if s.is_finite() && d.is_finite() && s > 0.0 && d > 0.0 => {
                Some(MemoryState {
                    stability: s as f32,
                    difficulty: d as f32,
                })
            }
            _ => None,
        };
        let days_elapsed = match card.last_review {
            Some(last) => {
                let elapsed = now_ms.saturating_sub(last).max(0);
                u32::try_from(elapsed / DAY_MS).unwrap_or(u32::MAX)
            }
            None => 0,
        };

        let next: NextStates = self
            .fsrs
            .next_states(memory, self.retention, days_elapsed)?;
        let item: ItemState = match rating {
            Rating::Again => next.again,
            Rating::Hard => next.hard,
            Rating::Good => next.good,
            Rating::Easy => next.easy,
        };

        // FSRSのintervalは日数(浮動)。最低1日に丸める。
        let max_days = crate::MAX_TIMESTAMP / DAY_MS;
        let interval_days = if item.interval.is_finite() {
            (item.interval.round() as i64).clamp(1, max_days)
        } else {
            1
        };
        let is_lapse = matches!(rating, Rating::Again) && card.reps > 0;

        let mut updated = card.clone();
        updated.stability = Some(item.memory.stability as f64);
        updated.difficulty = Some(item.memory.difficulty as f64);
        updated.state = if matches!(rating, Rating::Again) {
            STATE_RELEARNING
        } else {
            STATE_REVIEW
        };
        updated.last_review = Some(now_ms);
        updated.due = Some(
            now_ms
                .saturating_add(interval_days.saturating_mul(DAY_MS))
                .clamp(0, crate::MAX_TIMESTAMP),
        );
        updated.reps += 1;
        if is_lapse {
            updated.lapses += 1;
        }

        Ok(Scheduled {
            card: updated,
            rating,
            interval_days,
        })
    }

    /// 从空白卡片开始，按时间顺序重放答题记录。卡片状态完全由答题记录决定，
    /// 所以两台设备的记录合并后重放一遍，结果和在一台设备上依次作答相同。
    pub fn replay(&self, base: &Card, reviews: &[(i64, Rating)]) -> StudyResult<Card> {
        let mut ordered = reviews.to_vec();
        ordered.sort_by_key(|&(ts, _)| ts);
        let mut card = Card {
            stability: None,
            difficulty: None,
            state: crate::STATE_NEW,
            due: None,
            last_review: None,
            reps: 0,
            lapses: 0,
            ..base.clone()
        };
        for (ts, rating) in ordered {
            card = self.apply(&card, rating, ts)?.card;
        }
        Ok(card)
    }
}
