//! Spell flight. The phone being attacked runs this, so it judges its own cover.
use crate::math::{v3, Vec3};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Spell {
    Bolt,
    Meteor,
    Seeker,
    Frost,
}

impl Spell {
    pub fn speed(self) -> f32 {
        match self {
            Spell::Bolt => 6.0,
            Spell::Meteor => 5.0,
            Spell::Seeker => 2.5,
            Spell::Frost => 4.0,
        }
    }
}

/// Distance from the phone that counts as a hit.
const BODY: f32 = 0.3;
const LIFE: f32 = 6.0;

#[derive(Clone, Copy, Debug)]
pub struct Shot {
    pub spell: Spell,
    pub pos: Vec3,
    pub vel: Vec3,
    pub age: f32,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Flight {
    Flying,
    Reached,
    Blocked,
    Gone,
}

fn distance_to_segment(p: Vec3, a: Vec3, b: Vec3) -> f32 {
    let d = b - a;
    let t = if d.dot(d) > 0.0 {
        ((p - a).dot(d) / d.dot(d)).clamp(0.0, 1.0)
    } else {
        0.0
    };
    (a + d * t - p).len()
}

impl Shot {
    pub fn new(spell: Spell, pos: Vec3, dir: Vec3) -> Shot {
        Shot {
            spell,
            pos,
            vel: dir.norm() * spell.speed(),
            age: 0.0,
        }
    }

    pub fn step(
        &mut self,
        dt: f32,
        target: Vec3,
        blocked: &dyn Fn(Vec3, Vec3) -> bool,
        floor: f32,
    ) -> Flight {
        // Clamped so a stalled frame cannot teleport a shot.
        let dt = dt.clamp(0.0, 0.05);
        self.age += dt;
        match self.spell {
            Spell::Meteor => self.vel = self.vel + v3(0.0, -4.0 * dt, 0.0),
            Spell::Seeker => {
                let want = (target - self.pos).norm() * self.spell.speed();
                let turned = self.vel + (want - self.vel) * (2.0 * dt);
                self.vel = turned.norm() * self.spell.speed();
            }
            Spell::Bolt | Spell::Frost => {}
        }
        let next = self.pos + self.vel * dt;
        // Whichever comes first along this step wins: the player or a box.
        if distance_to_segment(target, self.pos, next) <= BODY && !blocked(self.pos, target) {
            self.pos = next;
            return Flight::Reached;
        }
        if blocked(self.pos, next) {
            return Flight::Blocked;
        }
        if next.y < floor || self.age > LIFE || !next.is_finite() {
            return Flight::Gone;
        }
        self.pos = next;
        Flight::Flying
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::room::{blocked, Aabb};

    fn fly(mut s: Shot, target: Vec3, boxes: &[Aabb]) -> Flight {
        loop {
            let f = s.step(1.0 / 60.0, target, &|a, b| blocked(boxes, a, b), 0.0);
            if f != Flight::Flying {
                return f;
            }
        }
    }

    #[test]
    fn a_couch_stops_a_bolt() {
        let target = v3(0.0, 0.6, 3.0);
        let shot = Shot::new(Spell::Bolt, v3(0.0, 0.6, 0.0), v3(0.0, 0.0, 1.0));
        assert_eq!(fly(shot, target, &[]), Flight::Reached);
        let couch = Aabb {
            min: v3(-1.0, 0.0, 2.0),
            max: v3(1.0, 0.9, 2.4),
        };
        assert_eq!(fly(shot, target, &[couch]), Flight::Blocked);
    }

    #[test]
    fn a_seeker_turns_toward_you() {
        let shot = Shot::new(Spell::Seeker, v3(0.0, 1.0, 0.0), v3(0.3, 0.0, 1.0));
        assert_eq!(fly(shot, v3(-0.5, 1.0, 3.0), &[]), Flight::Reached);
    }
}
