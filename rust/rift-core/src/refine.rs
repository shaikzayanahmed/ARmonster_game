//! Cleans up a scanned surface: drops floating specks, smooths the lumps and
//! presses nearly flat areas (walls, floor, table tops) truly flat.
use crate::math::{v3, Vec3};
use std::collections::HashMap;

pub struct Indexed {
    pub points: Vec<Vec3>,
    pub colors: Vec<[f32; 3]>,
    pub triangles: Vec<[usize; 3]>,
}

pub fn dot(a: Vec3, b: Vec3) -> f32 {
    a.x * b.x + a.y * b.y + a.z * b.z
}

pub fn cross(a: Vec3, b: Vec3) -> Vec3 {
    v3(
        a.y * b.z - a.z * b.y,
        a.z * b.x - a.x * b.z,
        a.x * b.y - a.y * b.x,
    )
}

fn root(parent: &mut [usize], mut i: usize) -> usize {
    while parent[i] != i {
        parent[i] = parent[parent[i]];
        i = parent[i];
    }
    i
}

/// Removes pieces with fewer than `smallest` triangles.
pub fn drop_specks(mesh: &mut Indexed, smallest: usize) {
    let mut parent: Vec<usize> = (0..mesh.points.len()).collect();
    for t in &mesh.triangles {
        for i in 1..3 {
            let (a, b) = (root(&mut parent, t[0]), root(&mut parent, t[i]));
            parent[a] = b;
        }
    }
    let mut size: HashMap<usize, usize> = HashMap::new();
    for t in &mesh.triangles {
        *size.entry(root(&mut parent, t[0])).or_default() += 1;
    }
    mesh.triangles
        .retain(|t| size[&root(&mut parent, t[0])] >= smallest);
}

/// Taubin smoothing: removes bumps without shrinking the model.
pub fn smooth(mesh: &mut Indexed, rounds: usize) {
    let mut near: Vec<Vec<usize>> = vec![Vec::new(); mesh.points.len()];
    for t in &mesh.triangles {
        for i in 0..3 {
            let (a, b) = (t[i], t[(i + 1) % 3]);
            near[a].push(b);
            near[b].push(a);
        }
    }
    for round in 0..rounds * 2 {
        let amount = if round % 2 == 0 { 0.6 } else { -0.62 };
        let old = mesh.points.clone();
        for (i, p) in mesh.points.iter_mut().enumerate() {
            if near[i].is_empty() {
                continue;
            }
            let sum = near[i].iter().fold(v3(0.0, 0.0, 0.0), |s, &j| s + old[j]);
            let middle = sum * (1.0 / near[i].len() as f32);
            *p = old[i] + (middle - old[i]) * amount;
        }
    }
}

fn normals(mesh: &Indexed) -> Vec<Vec3> {
    let mut out = vec![v3(0.0, 0.0, 0.0); mesh.points.len()];
    for t in &mesh.triangles {
        let [a, b, c] = t.map(|i| mesh.points[i]);
        let mut n = cross(b - a, c - a);
        for &i in t {
            // Winding is not guaranteed, so add on the side that agrees.
            if dot(n, out[i]) < 0.0 {
                n = n * -1.0;
            }
            out[i] = out[i] + n;
        }
    }
    out.iter()
        .map(|&n| n * (1.0 / n.len().max(1e-12)))
        .collect()
}

/// Finds large flat areas and moves their points exactly onto them.
/// Returns how many were found.
pub fn flatten(mesh: &mut Indexed, reach: f32, smallest: usize) -> usize {
    let normal = normals(mesh);
    let mut used = vec![false; mesh.points.len()];
    for t in &mesh.triangles {
        for &i in t {
            used[i] = true;
        }
    }
    let mut free: Vec<usize> = (0..mesh.points.len()).filter(|&i| used[i]).collect();
    let mut found = 0;
    let mut seed: u64 = 0x2545_f491_4f6c_dd1d;
    let fits = |p: usize, at: Vec3, n: Vec3, points: &[Vec3]| {
        dot(points[p] - at, n).abs() < reach && dot(normal[p], n).abs() > 0.85
    };
    while found < 12 && free.len() >= smallest {
        let mut best = (0, v3(0.0, 0.0, 0.0), v3(0.0, 1.0, 0.0));
        // Try the planes through many sample points; keep the best supported one.
        let stride = (free.len() / 2000).max(1);
        for _ in 0..150 {
            seed ^= seed << 13;
            seed ^= seed >> 7;
            seed ^= seed << 17;
            let i = free[(seed % free.len() as u64) as usize];
            let (at, n) = (mesh.points[i], normal[i]);
            let count = free
                .iter()
                .step_by(stride)
                .filter(|&&p| fits(p, at, n, &mesh.points))
                .count();
            if count > best.0 {
                best = (count, at, n);
            }
        }
        let (_, at, n) = best;
        let members: Vec<usize> = free
            .iter()
            .copied()
            .filter(|&p| fits(p, at, n, &mesh.points))
            .collect();
        if members.len() < smallest {
            break;
        }
        // Average the members for a steadier plane than the single sample gave.
        let scale = 1.0 / members.len() as f32;
        let middle = members
            .iter()
            .fold(v3(0.0, 0.0, 0.0), |s, &p| s + mesh.points[p] * scale);
        let facing = members.iter().fold(v3(0.0, 0.0, 0.0), |s, &p| {
            let m = normal[p];
            s + if dot(m, n) < 0.0 { m * -1.0 } else { m } * scale
        });
        let facing = facing * (1.0 / facing.len().max(1e-12));
        for &p in &members {
            mesh.points[p] = mesh.points[p] - facing * dot(mesh.points[p] - middle, facing);
            used[p] = false;
        }
        free.retain(|&p| used[p]);
        found += 1;
    }
    found
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A bumpy 2 x 2 m sheet of 4 cm squares, plus one stray triangle.
    fn bumpy() -> Indexed {
        let mut m = Indexed {
            points: Vec::new(),
            colors: Vec::new(),
            triangles: Vec::new(),
        };
        for y in 0..50 {
            for x in 0..50 {
                let bump = if (x * 7 + y * 13) % 5 < 2 {
                    0.012
                } else {
                    -0.008
                };
                m.points.push(v3(x as f32 * 0.04, y as f32 * 0.04, bump));
            }
        }
        for y in 0..49 {
            for x in 0..49 {
                let a = y * 50 + x;
                m.triangles.push([a, a + 1, a + 51]);
                m.triangles.push([a, a + 51, a + 50]);
            }
        }
        let n = m.points.len();
        m.points
            .extend([v3(5.0, 5.0, 5.0), v3(5.1, 5.0, 5.0), v3(5.0, 5.1, 5.0)]);
        m.triangles.push([n, n + 1, n + 2]);
        m
    }

    fn roughness(m: &Indexed) -> f32 {
        let z: Vec<f32> = m.points[..2500].iter().map(|p| p.z).collect();
        let mean = z.iter().sum::<f32>() / z.len() as f32;
        (z.iter().map(|v| (v - mean).powi(2)).sum::<f32>() / z.len() as f32).sqrt()
    }

    #[test]
    fn specks_go_and_the_wall_stays() {
        let mut m = bumpy();
        drop_specks(&mut m, 50);
        assert_eq!(m.triangles.len(), 49 * 49 * 2);
    }

    #[test]
    fn a_lumpy_wall_becomes_flat() {
        let mut m = bumpy();
        let before = roughness(&m);
        drop_specks(&mut m, 50);
        smooth(&mut m, 6);
        assert!(roughness(&m) < before * 0.6, "{}", roughness(&m));
        assert_eq!(flatten(&mut m, 0.04, 500), 1);
        assert!(roughness(&m) < 0.002, "{}", roughness(&m));
    }
}
