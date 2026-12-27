//! Your room, the friend's scanned room, and the portal that joins them.
use crate::math::{v3, Vec3};
use crate::mesh::TriMesh;
use crate::portal::Portal;
use crate::room::{blocked, Aabb};
use crate::spell::{Flight, Shot, Spell};

const MAX_SHOTS: usize = 32;
const RADIUS: f32 = 0.6;

struct Flying {
    shot: Shot,
    /// True once it has gone through the portal into the friend's room.
    through: bool,
}

#[derive(Default)]
pub struct Arena {
    /// Cover you marked in your own room.
    pub boxes: Vec<Aabb>,
    pub room: TriMesh,
    pub mine: Option<Portal>,
    pub theirs: Option<Portal>,
    /// The friend's position, in their room.
    pub target: Option<Vec3>,
    shots: Vec<Flying>,
    pub hits: u32,
    pub blocks: u32,
}

impl Arena {
    pub fn floor_of_room(&self) -> f32 {
        self.room.bounds().map_or(0.0, |b| b.min.y)
    }

    /// Open the other end inside the scanned room, against whatever is first in the way
    /// when looking from the middle of the room towards `yaw`. `height` is above its floor.
    pub fn open_their_end(&mut self, yaw: f32, height: f32) -> Option<Portal> {
        let b = self.room.bounds()?;
        let mid = v3(
            (b.min.x + b.max.x) / 2.0,
            b.min.y + height,
            (b.min.z + b.max.z) / 2.0,
        );
        let out = v3(0.0, 0.0, 1.0).rot_y(yaw);
        let size = b.max - b.min;
        let edge = 0.5 * (size.x * out.x.abs() + size.z * out.z.abs());
        let reach = self
            .room
            .first_hit(mid, mid + out * 20.0)
            .map_or(edge, |f| f * 20.0);
        // If furniture stands right at the middle, use the edge of the scan instead.
        let reach = if reach < 1.0 { edge } else { reach };
        let p = Portal {
            center: mid + out * (reach - 0.1).max(0.3),
            yaw: yaw + std::f32::consts::PI,
            radius: RADIUS,
        };
        self.theirs = Some(p);
        Some(p)
    }

    pub fn cast(&mut self, spell: Spell, pos: Vec3, dir: Vec3) {
        if self.shots.len() < MAX_SHOTS && pos.is_finite() && dir.is_finite() && dir.len() > 0.0 {
            self.shots.push(Flying {
                shot: Shot::new(spell, pos, dir),
                through: false,
            });
        }
    }

    pub fn clear_shots(&mut self) {
        self.shots.clear();
    }

    pub fn update(&mut self, dt: f32, floor: f32) {
        let nowhere = v3(0.0, 1.0e6, 0.0);
        let their_floor = self.floor_of_room() - 0.3;
        let (boxes, room, mine, theirs) = (&self.boxes, &self.room, self.mine, self.theirs);
        let target = self.target.unwrap_or(nowhere);
        let (mut hits, mut blocks) = (0, 0);
        self.shots.retain_mut(|f| {
            let result = if f.through {
                f.shot
                    .step(dt, target, &|a, b| room.blocked(a, b), their_floor)
            } else {
                let before = f.shot.pos;
                let r = f
                    .shot
                    .step(dt, nowhere, &|a, b| blocked(boxes, a, b), floor);
                if let (Flight::Flying, Some(m), Some(t)) = (r, mine, theirs) {
                    if m.crossing(before, f.shot.pos).is_some() {
                        f.shot.pos = m.map_point(&t, f.shot.pos);
                        f.shot.vel = m.map_dir(&t, f.shot.vel);
                        f.through = true;
                    }
                }
                r
            };
            match result {
                Flight::Flying => true,
                Flight::Reached => {
                    hits += 1;
                    false
                }
                Flight::Blocked => {
                    blocks += 1;
                    false
                }
                Flight::Gone => false,
            }
        });
        self.hits += hits;
        self.blocks += blocks;
    }

    /// Positions of live shots: those in your room, or those in the friend's room.
    pub fn shots(&self, through: bool) -> impl Iterator<Item = Vec3> + '_ {
        self.shots
            .iter()
            .filter(move |f| f.through == through)
            .map(|f| f.shot.pos)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3) -> [[Vec3; 3]; 2] {
        [[a, b, c], [a, c, d]]
    }

    /// A 4 x 4 m room, floor at y = -1, with a 1.4 m screen across part of it if asked.
    fn room(screen: bool) -> TriMesh {
        let mut t = Vec::new();
        let c = |x: f32, y: f32, z: f32| v3(x, y, z);
        for z in [-2.0, 2.0] {
            t.extend(quad(
                c(-2.0, -1.0, z),
                c(2.0, -1.0, z),
                c(2.0, 1.6, z),
                c(-2.0, 1.6, z),
            ));
        }
        for x in [-2.0, 2.0] {
            t.extend(quad(
                c(x, -1.0, -2.0),
                c(x, -1.0, 2.0),
                c(x, 1.6, 2.0),
                c(x, 1.6, -2.0),
            ));
        }
        if screen {
            t.extend(quad(
                c(-0.5, -1.0, 0.5),
                c(0.5, -1.0, 0.5),
                c(0.5, 0.8, 0.5),
                c(-0.5, 0.8, 0.5),
            ));
        }
        TriMesh::new(t)
    }

    fn duel(screen: bool) -> Arena {
        let mut a = Arena {
            room: room(screen),
            ..Arena::default()
        };
        a.mine = Some(Portal {
            center: v3(0.0, 1.3, -2.0),
            yaw: 0.0,
            radius: RADIUS,
        });
        a.open_their_end(0.0, 1.3).unwrap();
        a.target = Some(v3(0.0, 0.3, 0.0));
        a.cast(Spell::Bolt, v3(0.0, 1.3, 0.0), v3(0.0, 0.0, -1.0));
        a
    }

    fn run(a: &mut Arena) {
        for _ in 0..200 {
            a.update(1.0 / 60.0, 0.0);
        }
    }

    #[test]
    fn their_end_sits_just_inside_the_wall() {
        let mut a = Arena {
            room: room(false),
            ..Arena::default()
        };
        let p = a.open_their_end(0.0, 1.3).unwrap();
        assert!(
            (p.center - v3(0.0, 0.3, 1.9)).len() < 1e-3,
            "{:?}",
            p.center
        );
    }

    #[test]
    fn a_bolt_goes_through_the_portal_and_hits() {
        let mut a = duel(false);
        let mut went_through = false;
        for _ in 0..200 {
            a.update(1.0 / 60.0, 0.0);
            went_through |= a.shots(true).next().is_some();
        }
        assert!(went_through);
        assert_eq!((a.hits, a.blocks), (1, 0));
    }

    #[test]
    fn scanned_furniture_is_real_cover() {
        let mut a = duel(true);
        a.target = Some(v3(0.0, 0.3, -0.5));
        // Aim down so the bolt meets the screen instead of passing over it.
        a.clear_shots();
        a.cast(Spell::Bolt, v3(0.0, 1.3, -1.0), v3(0.0, 0.0, -1.0));
        run(&mut a);
        assert_eq!((a.hits, a.blocks), (0, 1));
    }

    #[test]
    fn a_shot_past_the_portal_stays_in_your_room() {
        let mut a = duel(false);
        a.clear_shots();
        a.cast(Spell::Bolt, v3(1.5, 1.3, 0.0), v3(0.0, 0.0, -1.0));
        for _ in 0..200 {
            a.update(1.0 / 60.0, 0.0);
            assert!(a.shots(true).next().is_none());
        }
        assert_eq!((a.hits, a.blocks), (0, 0));
    }
}
