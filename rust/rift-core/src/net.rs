//! Messages between the two phones: one version byte, one kind byte, little-endian data.
//! Only shapes and positions travel, never camera images.
use crate::math::{v3, Vec3};
use crate::room::Aabb;
use crate::spell::Spell;

pub const VERSION: u8 = 1;
pub const MAX_BOXES: usize = 512;

#[derive(Clone, Debug, PartialEq)]
pub enum Msg {
    Room(Vec<Aabb>),
    Pose { pos: Vec3, yaw: f32 },
    Cast { spell: Spell, pos: Vec3, dir: Vec3 },
    Lives(u8),
}

pub fn encode(m: &Msg) -> Vec<u8> {
    let mut o = vec![VERSION];
    let put = |o: &mut Vec<u8>, v: Vec3| {
        for f in [v.x, v.y, v.z] {
            o.extend_from_slice(&f.to_le_bytes());
        }
    };
    match m {
        Msg::Room(boxes) => {
            let n = boxes.len().min(MAX_BOXES);
            o.push(0);
            o.extend_from_slice(&(n as u16).to_le_bytes());
            for b in &boxes[..n] {
                put(&mut o, b.min);
                put(&mut o, b.max);
            }
        }
        Msg::Pose { pos, yaw } => {
            o.push(1);
            put(&mut o, *pos);
            o.extend_from_slice(&yaw.to_le_bytes());
        }
        Msg::Cast { spell, pos, dir } => {
            o.push(2);
            o.push(*spell as u8);
            put(&mut o, *pos);
            put(&mut o, *dir);
        }
        Msg::Lives(n) => o.extend_from_slice(&[3, *n]),
    }
    o
}

struct Reader<'a>(&'a [u8]);

impl Reader<'_> {
    fn take<const N: usize>(&mut self) -> Option<[u8; N]> {
        let (head, rest) = self.0.split_first_chunk::<N>()?;
        self.0 = rest;
        Some(*head)
    }
    fn byte(&mut self) -> Option<u8> {
        self.take::<1>().map(|b| b[0])
    }
    fn f32(&mut self) -> Option<f32> {
        self.take()
            .map(f32::from_le_bytes)
            .filter(|f| f.is_finite())
    }
    fn vec(&mut self) -> Option<Vec3> {
        Some(v3(self.f32()?, self.f32()?, self.f32()?))
    }
}

/// Returns None for anything malformed; the other phone is never trusted.
pub fn decode(data: &[u8]) -> Option<Msg> {
    let mut r = Reader(data);
    if r.byte()? != VERSION {
        return None;
    }
    let m = match r.byte()? {
        0 => {
            let n = usize::from(u16::from_le_bytes(r.take()?));
            if n > MAX_BOXES {
                return None;
            }
            let mut boxes = Vec::with_capacity(n);
            for _ in 0..n {
                boxes.push(Aabb {
                    min: r.vec()?,
                    max: r.vec()?,
                });
            }
            Msg::Room(boxes)
        }
        1 => Msg::Pose {
            pos: r.vec()?,
            yaw: r.f32()?,
        },
        2 => {
            let spell = match r.byte()? {
                0 => Spell::Bolt,
                1 => Spell::Meteor,
                2 => Spell::Seeker,
                3 => Spell::Frost,
                _ => return None,
            };
            Msg::Cast {
                spell,
                pos: r.vec()?,
                dir: r.vec()?,
            }
        }
        3 => Msg::Lives(r.byte()?),
        _ => return None,
    };
    r.0.is_empty().then_some(m)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn messages_survive_the_trip_and_junk_is_rejected() {
        let all = [
            Msg::Room(vec![Aabb {
                min: v3(0.0, 0.0, 0.0),
                max: v3(1.0, 1.0, 1.0),
            }]),
            Msg::Pose {
                pos: v3(1.0, 2.0, 3.0),
                yaw: 0.5,
            },
            Msg::Cast {
                spell: Spell::Frost,
                pos: v3(1.0, 1.0, 1.0),
                dir: v3(0.0, 0.0, 1.0),
            },
            Msg::Lives(2),
        ];
        for m in all {
            let e = encode(&m);
            assert_eq!(decode(&e), Some(m));
            assert_eq!(decode(&e[..e.len() - 1]), None);
        }
        assert_eq!(decode(&[VERSION, 0, 0xff, 0xff]), None);
        assert_eq!(decode(&[9, 3, 1]), None);
    }
}
