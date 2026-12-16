use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SymbolAttempt {
    pub symbol: String,
    pub correct: bool,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct SymbolStats {
    pub correct: u32,
    pub incorrect: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MasterySummary {
    pub mastered: Vec<String>,
    pub needs_practice: Vec<String>,
}

/// Child-friendly star formula: finishing a lesson always awards at least 1 star.
pub fn compute_stars(incorrect_count: u32) -> u8 {
    match incorrect_count {
        0..=1 => 3,
        2..=4 => 2,
        _ => 1,
    }
}

/// Update per-symbol mastery stats from a completed learning session.
pub fn apply_attempts(stats: &mut HashMap<String, SymbolStats>, attempts: &[SymbolAttempt]) {
    for attempt in attempts {
        let entry = stats.entry(attempt.symbol.to_lowercase()).or_default();
        if attempt.correct {
            entry.correct += 1;
        } else {
            entry.incorrect += 1;
        }
    }
}

/// Classify symbols into "Sudah Lancar" (`mastered`) vs "Perlu Latihan" (`needs_practice`)
/// for the Parent Zone report and automatic 70/30 spiral review injection.
pub fn summarize_mastery(stats: &HashMap<String, SymbolStats>) -> MasterySummary {
    let mut mastered = Vec::new();
    let mut needs_practice = Vec::new();

    for (symbol, s) in stats {
        let total = s.correct + s.incorrect;
        if total == 0 {
            continue;
        }
        let accuracy = (s.correct as f32) / (total as f32);
        if accuracy >= 0.75 && s.correct >= 1 {
            mastered.push(symbol.clone());
        } else {
            needs_practice.push(symbol.clone());
        }
    }

    mastered.sort();
    needs_practice.sort();

    MasterySummary {
        mastered,
        needs_practice,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn always_awards_at_least_one_star() {
        assert_eq!(compute_stars(0), 3);
        assert_eq!(compute_stars(1), 3);
        assert_eq!(compute_stars(3), 2);
        assert_eq!(compute_stars(99), 1);
    }

    #[test]
    fn classifies_mastered_and_needs_practice() {
        let mut stats = HashMap::new();
        apply_attempts(
            &mut stats,
            &[
                SymbolAttempt { symbol: "su".into(), correct: true },
                SymbolAttempt { symbol: "su".into(), correct: true },
                SymbolAttempt { symbol: "b".into(), correct: false },
                SymbolAttempt { symbol: "b".into(), correct: false },
                SymbolAttempt { symbol: "b".into(), correct: true },
            ],
        );

        let summary = summarize_mastery(&stats);
        assert_eq!(summary.mastered, vec!["su"]);
        assert_eq!(summary.needs_practice, vec!["b"]);
    }
}
