//! Lives, shield and frost. Times are milliseconds since the round began.
use crate::spell::Spell;

pub const LIVES: u8 = 3;
const SHIELD_MS: u64 = 2500;
const SHIELD_COOLDOWN_MS: u64 = 6000;
const FROST_MS: u64 = 2000;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Outcome {
    Blocked,
    Frozen,
    Hurt,
    Out,
}

#[derive(Clone, Debug)]
pub struct Player {
    pub lives: u8,
    shield_until: u64,
    shield_ready: u64,
    frozen_until: u64,
}

impl Default for Player {
    fn default() -> Self {
        Player {
            lives: LIVES,
            shield_until: 0,
            shield_ready: 0,
            frozen_until: 0,
        }
    }
}

impl Player {
    pub fn frozen(&self, now: u64) -> bool {
        now < self.frozen_until
    }
    pub fn shielded(&self, now: u64) -> bool {
        now < self.shield_until
    }
    /// Returns false while cooling down, frozen or out.
    pub fn raise_shield(&mut self, now: u64) -> bool {
        if self.lives == 0 || self.frozen(now) || now < self.shield_ready {
            return false;
        }
        self.shield_until = now + SHIELD_MS;
        self.shield_ready = now + SHIELD_COOLDOWN_MS;
        true
    }
    pub fn take(&mut self, spell: Spell, now: u64) -> Outcome {
        if self.lives == 0 {
            return Outcome::Out;
        }
        if self.shielded(now) {
            return Outcome::Blocked;
        }
        if spell == Spell::Frost {
            self.frozen_until = now + FROST_MS;
            return Outcome::Frozen;
        }
        self.lives -= 1;
        if self.lives == 0 {
            Outcome::Out
        } else {
            Outcome::Hurt
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shield_blocks_then_cools_down() {
        let mut p = Player::default();
        assert!(p.raise_shield(0));
        assert_eq!(p.take(Spell::Bolt, 100), Outcome::Blocked);
        assert!(!p.raise_shield(3000));
        assert_eq!(p.take(Spell::Bolt, 3000), Outcome::Hurt);
        assert!(p.raise_shield(6000));
    }

    #[test]
    fn frost_locks_the_shield_and_three_hits_end_it() {
        let mut p = Player::default();
        assert_eq!(p.take(Spell::Frost, 0), Outcome::Frozen);
        assert!(!p.raise_shield(1000));
        p.take(Spell::Bolt, 1);
        p.take(Spell::Meteor, 2);
        assert_eq!(p.take(Spell::Seeker, 3), Outcome::Out);
        assert_eq!(p.lives, 0);
    }
}
