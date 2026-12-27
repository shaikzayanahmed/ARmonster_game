//! Turns depth points into a few boxes, and tests what those boxes block.
use crate::math::{v3, Vec3};
use std::collections::{BTreeSet, HashMap};

/// Edge of one grid cell.
pub const CELL: f32 = 0.2;
/// A cell needs this many points, so that single noisy readings are ignored.
const MIN_HITS: u32 = 3;
/// Points this close to the floor are the floor itself.
const FLOOR_SKIN: f32 = 0.08;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Aabb {
    pub min: Vec3,
    pub max: Vec3,
}

impl Aabb {
    /// Where the segment a->b first enters the box, as a fraction 0..=1.
    pub fn hit(&self, a: Vec3, b: Vec3) -> Option<f32> {
        let d = b - a;
        let (mut t0, mut t1) = (0.0f32, 1.0f32);
        for (p, d, lo, hi) in [
            (a.x, d.x, self.min.x, self.max.x),
            (a.y, d.y, self.min.y, self.max.y),
            (a.z, d.z, self.min.z, self.max.z),
        ] {
            if d.abs() < 1e-8 {
                if p < lo || p > hi {
                    return None;
                }
            } else {
                let (mut u, mut w) = ((lo - p) / d, (hi - p) / d);
                if u > w {
                    std::mem::swap(&mut u, &mut w);
                }
                t0 = t0.max(u);
                t1 = t1.min(w);
                if t0 > t1 {
                    return None;
                }
            }
        }
        Some(t0)
    }
}

pub fn blocked(boxes: &[Aabb], a: Vec3, b: Vec3) -> bool {
    boxes.iter().any(|x| x.hit(a, b).is_some())
}

#[derive(Default)]
pub struct Scan {
    cells: HashMap<(i32, i32, i32), u32>,
}

impl Scan {
    /// Add one depth point. `floor` is the floor height in the same coordinates.
    pub fn add(&mut self, p: Vec3, floor: f32) {
        let h = p.y - floor;
        if !p.is_finite()
            || !(FLOOR_SKIN..=3.0).contains(&h)
            || p.x.abs() > 20.0
            || p.z.abs() > 20.0
        {
            return;
        }
        let k = |v: f32| (v / CELL).floor() as i32;
        let n = self.cells.entry((k(p.x), k(h), k(p.z))).or_insert(0);
        *n = n.saturating_add(1);
    }

    /// Greedily merge solid cells into boxes (grow along x, then z, then y).
    pub fn boxes(&self, floor: f32) -> Vec<Aabb> {
        let mut left: BTreeSet<(i32, i32, i32)> = self
            .cells
            .iter()
            .filter(|(_, n)| **n >= MIN_HITS)
            .map(|(k, _)| *k)
            .collect();
        let mut out = Vec::new();
        while let Some(&(x, y, z)) = left.iter().next() {
            let (mut x1, mut y1, mut z1) = (x, y, z);
            while left.contains(&(x1 + 1, y, z)) {
                x1 += 1;
            }
            while (x..=x1).all(|i| left.contains(&(i, y, z1 + 1))) {
                z1 += 1;
            }
            while (x..=x1).all(|i| (z..=z1).all(|k| left.contains(&(i, y1 + 1, k)))) {
                y1 += 1;
            }
            for i in x..=x1 {
                for j in y..=y1 {
                    for k in z..=z1 {
                        left.remove(&(i, j, k));
                    }
                }
            }
            let f = |i: i32| i as f32 * CELL;
            out.push(Aabb {
                min: v3(f(x), floor + f(y), f(z)),
                max: v3(f(x1 + 1), floor + f(y1 + 1), f(z1 + 1)),
            });
        }
        out
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn couch() -> Scan {
        let mut s = Scan::default();
        for i in 0..10 {
            for j in 1..4 {
                for _ in 0..3 {
                    s.add(v3(i as f32 * CELL + 0.1, j as f32 * CELL + 0.1, 2.1), 0.0);
                }
            }
        }
        s
    }

    #[test]
    fn a_flat_patch_becomes_one_box_that_blocks() {
        let b = couch().boxes(0.0);
        assert_eq!(b.len(), 1);
        assert!(blocked(&b, v3(1.0, 0.5, 0.0), v3(1.0, 0.5, 4.0)));
        assert!(!blocked(&b, v3(1.0, 1.5, 0.0), v3(1.0, 1.5, 4.0)));
    }

    #[test]
    fn noise_floor_and_bad_values_are_ignored() {
        let mut s = Scan::default();
        s.add(v3(0.0, 0.5, 0.0), 0.0);
        for _ in 0..5 {
            s.add(v3(0.0, 0.01, 0.0), 0.0);
            s.add(v3(f32::NAN, 1.0, 0.0), 0.0);
        }
        assert!(s.boxes(0.0).is_empty());
    }
}
