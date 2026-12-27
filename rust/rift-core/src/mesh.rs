//! Collision with a scanned room: a tree of boxes over its triangles.
use crate::math::{v3, Vec3};
use crate::room::Aabb;

type Tri = [Vec3; 3];
const LEAF: usize = 6;

struct Node {
    bounds: Aabb,
    /// Leaf: first triangle and count. Branch: count is 0 and `start` is the right child.
    start: usize,
    count: usize,
}

#[derive(Default)]
pub struct TriMesh {
    tris: Vec<Tri>,
    nodes: Vec<Node>,
}

fn min(a: Vec3, b: Vec3) -> Vec3 {
    v3(a.x.min(b.x), a.y.min(b.y), a.z.min(b.z))
}
fn max(a: Vec3, b: Vec3) -> Vec3 {
    v3(a.x.max(b.x), a.y.max(b.y), a.z.max(b.z))
}
fn cross(a: Vec3, b: Vec3) -> Vec3 {
    v3(
        a.y * b.z - a.z * b.y,
        a.z * b.x - a.x * b.z,
        a.x * b.y - a.y * b.x,
    )
}

/// Fraction along a->b where it passes through the triangle (either side).
fn hit_tri(t: &Tri, a: Vec3, b: Vec3) -> Option<f32> {
    let d = b - a;
    let (e1, e2) = (t[1] - t[0], t[2] - t[0]);
    let p = cross(d, e2);
    let det = e1.dot(p);
    if det.abs() < 1e-9 {
        return None;
    }
    let inv = 1.0 / det;
    let s = a - t[0];
    let u = s.dot(p) * inv;
    let q = cross(s, e1);
    let v = d.dot(q) * inv;
    let f = e2.dot(q) * inv;
    // A hair of slack so shots cannot slip through the seam between two triangles.
    (u >= -1e-4 && v >= -1e-4 && u + v <= 1.0001 && (0.0..=1.0).contains(&f)).then_some(f)
}

impl TriMesh {
    /// Triangles with bad coordinates are dropped.
    pub fn new(tris: impl IntoIterator<Item = Tri>) -> TriMesh {
        let mut m = TriMesh {
            tris: tris
                .into_iter()
                .filter(|t| t.iter().all(|p| p.is_finite()))
                .collect(),
            nodes: Vec::new(),
        };
        if !m.tris.is_empty() {
            m.build(0, m.tris.len());
        }
        m
    }

    pub fn len(&self) -> usize {
        self.tris.len()
    }
    pub fn is_empty(&self) -> bool {
        self.tris.is_empty()
    }
    pub fn bounds(&self) -> Option<Aabb> {
        self.nodes.first().map(|n| n.bounds)
    }

    fn build(&mut self, start: usize, count: usize) {
        let slice = &mut self.tris[start..start + count];
        let first = slice[0][0];
        let bounds = slice.iter().flatten().fold(
            Aabb {
                min: first,
                max: first,
            },
            |b, &p| Aabb {
                min: min(b.min, p),
                max: max(b.max, p),
            },
        );
        let here = self.nodes.len();
        self.nodes.push(Node {
            bounds,
            start,
            count,
        });
        if count <= LEAF {
            return;
        }
        // Split at the middle triangle along the longest side.
        let size = bounds.max - bounds.min;
        let key = |t: &Tri| {
            let c = t[0] + t[1] + t[2];
            if size.x >= size.y && size.x >= size.z {
                c.x
            } else if size.y >= size.z {
                c.y
            } else {
                c.z
            }
        };
        let half = count / 2;
        slice.select_nth_unstable_by(half, |a, b| key(a).total_cmp(&key(b)));
        self.build(start, half);
        let right = self.nodes.len();
        self.build(start + half, count - half);
        self.nodes[here].count = 0;
        self.nodes[here].start = right;
    }

    /// The first place a->b hits the scan, as a fraction 0..=1.
    pub fn first_hit(&self, a: Vec3, b: Vec3) -> Option<f32> {
        if self.nodes.is_empty() {
            return None;
        }
        let mut best: Option<f32> = None;
        let mut stack = vec![0];
        while let Some(i) = stack.pop() {
            let n = &self.nodes[i];
            // Pad flat boxes (a wall has no thickness).
            let pad = v3(1e-3, 1e-3, 1e-3);
            let wide = Aabb {
                min: n.bounds.min - pad,
                max: n.bounds.max + pad,
            };
            match wide.hit(a, b) {
                Some(t) if best.is_none_or(|x| t <= x) => {}
                _ => continue,
            }
            if n.count > 0 {
                for t in &self.tris[n.start..n.start + n.count] {
                    if let Some(f) = hit_tri(t, a, b) {
                        best = Some(best.map_or(f, |x| x.min(f)));
                    }
                }
            } else {
                stack.push(i + 1);
                stack.push(n.start);
            }
        }
        best
    }

    pub fn blocked(&self, a: Vec3, b: Vec3) -> bool {
        self.first_hit(a, b).is_some()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A wall of many small squares in the plane z = 2, with a doorway for x in 1..2.
    fn wall_with_door() -> TriMesh {
        let mut t = Vec::new();
        for i in -20..20 {
            for j in 0..25 {
                let (x, y) = (i as f32 * 0.1, j as f32 * 0.1);
                if (1.0..1.95).contains(&x) && y < 2.0 {
                    continue;
                }
                let p = |dx: f32, dy: f32| v3(x + dx, y + dy, 2.0);
                t.push([p(0.0, 0.0), p(0.1, 0.0), p(0.1, 0.1)]);
                t.push([p(0.0, 0.0), p(0.1, 0.1), p(0.0, 0.1)]);
            }
        }
        TriMesh::new(t)
    }

    #[test]
    fn a_wall_blocks_but_its_doorway_does_not() {
        let m = wall_with_door();
        assert!(m.blocked(v3(0.0, 1.0, 0.0), v3(0.0, 1.0, 4.0)));
        assert!(!m.blocked(v3(1.5, 1.0, 0.0), v3(1.5, 1.0, 4.0)));
        let f = m.first_hit(v3(-1.0, 1.0, 0.0), v3(-1.0, 1.0, 4.0)).unwrap();
        assert!((f - 0.5).abs() < 1e-4);
    }

    #[test]
    fn the_tree_agrees_with_checking_every_triangle() {
        let m = wall_with_door();
        for i in 0..400 {
            let k = i as f32;
            let a = v3((k * 0.37).sin() * 3.0, (k * 0.71).cos() + 1.0, 0.0);
            let b = v3((k * 0.53).cos() * 3.0, (k * 0.19).sin() * 2.0 + 1.0, 4.0);
            let slow = m.tris.iter().any(|t| hit_tri(t, a, b).is_some());
            assert_eq!(m.blocked(a, b), slow, "ray {i}");
        }
    }

    #[test]
    fn empty_and_broken_input_is_harmless() {
        let m = TriMesh::new([[v3(f32::NAN, 0.0, 0.0); 3]]);
        assert!(m.is_empty() && m.bounds().is_none());
        assert!(!m.blocked(v3(0.0, 0.0, 0.0), v3(1.0, 1.0, 1.0)));
    }
}
