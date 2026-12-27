//! Builds a coloured model of a room from the phone's depth readings.
//!
//! Each reading is blended into a grid of small cubes around the surfaces it saw
//! (a truncated signed distance field). The surface is then pulled out of that grid.
use crate::math::{v3, Vec3};
use crate::mesh::TriMesh;
use crate::refine::{self, cross, dot, Indexed};
use std::collections::HashMap;

const NEAR: f32 = 0.25;
const FAR: f32 = 4.5;
const MAX_VOXELS: usize = 1_500_000;
/// How many times a cube must be seen before it counts. Removes one-off noise.
const SEEN: f32 = 2.0;

/// Where the camera was: its right, up and backward directions, and its position.
#[derive(Clone, Copy, Debug)]
pub struct Pose {
    pub x: Vec3,
    pub y: Vec3,
    pub z: Vec3,
    pub origin: Vec3,
}

/// Pinhole camera numbers in pixels.
#[derive(Clone, Copy, Debug)]
pub struct Lens {
    pub width: usize,
    pub height: usize,
    pub fx: f32,
    pub fy: f32,
    pub cx: f32,
    pub cy: f32,
}

#[derive(Clone, Copy, Default)]
struct Voxel {
    /// Distance to the surface in units of the band; positive is in front of it.
    d: f32,
    w: f32,
    rgb: [f32; 3],
    colored: f32,
}

type Key = (i32, i32, i32);

/// One photo kept for painting the finished model.
struct Shot {
    pose: Pose,
    lens: Lens,
    color: Vec<u8>,
}

/// Photos are tiled into one picture, this many across and down.
pub const COLUMNS: usize = 6;
pub const ROWS: usize = 8;

/// The finished room. `uv` points into `atlas`; a corner with a negative `u`
/// was in no photo and uses its own colour instead.
pub struct Model {
    pub corners: Vec<Corner>,
    pub uvs: Vec<[f32; 2]>,
    pub atlas: Vec<u8>,
    pub atlas_width: usize,
    pub atlas_height: usize,
}

pub struct Scanner {
    size: f32,
    grid: HashMap<Key, Voxel>,
    shots: Vec<Shot>,
    previous: Option<Pose>,
    pub frames: u32,
}

pub struct Corner {
    pub at: Vec3,
    pub rgb: [f32; 3],
}

impl Default for Scanner {
    fn default() -> Self {
        Scanner::new(0.04)
    }
}

impl Scanner {
    pub fn new(size: f32) -> Self {
        Scanner {
            size,
            grid: HashMap::new(),
            shots: Vec::new(),
            previous: None,
            frames: 0,
        }
    }

    pub fn voxels(&self) -> usize {
        self.grid.len()
    }

    fn center(&self, k: Key) -> Vec3 {
        v3(k.0 as f32, k.1 as f32, k.2 as f32) * self.size
    }

    /// `depth` is millimetres along the viewing axis, 0 where unknown.
    /// `color` is RGB bytes from a second lens at the same position.
    pub fn add(&mut self, pose: &Pose, depth: &[u16], dl: &Lens, color: &[u8], cl: &Lens) {
        if depth.len() < dl.width * dl.height
            || color.len() < cl.width * cl.height * 3
            || !pose.origin.is_finite()
            || dl.fx <= 0.0
            || dl.fy <= 0.0
        {
            return;
        }
        let band = self.size * 3.0;
        for row in 0..dl.height {
            for col in 0..dl.width {
                let z = f32::from(depth[row * dl.width + col]) / 1000.0;
                if !(NEAR..=FAR).contains(&z) {
                    continue;
                }
                // Camera space: x right, y up, looking along -z.
                let ray = v3(
                    (col as f32 + 0.5 - dl.cx) / dl.fx,
                    -(row as f32 + 0.5 - dl.cy) / dl.fy,
                    -1.0,
                );
                let world = pose.x * ray.x + pose.y * ray.y + pose.z * ray.z;
                let length = world.len();
                let unit = world * (1.0 / length);
                let hit = z * length;
                let mut last = None;
                let mut s = -band;
                while s <= band {
                    let p = pose.origin + unit * (hit + s);
                    s += self.size * 0.5;
                    let k = (
                        (p.x / self.size).round() as i32,
                        (p.y / self.size).round() as i32,
                        (p.z / self.size).round() as i32,
                    );
                    if last == Some(k) {
                        continue;
                    }
                    last = Some(k);
                    let at = self.center(k) - pose.origin;
                    let sdf = hit - dot(at, unit);
                    if sdf < -band || (self.grid.len() >= MAX_VOXELS && !self.grid.contains_key(&k))
                    {
                        continue;
                    }
                    let seen = color_at(at, pose, color, cl);
                    let v = self.grid.entry(k).or_default();
                    let w = v.w.min(30.0);
                    v.d = (v.d * w + (sdf / band).min(1.0)) / (w + 1.0);
                    v.w = w + 1.0;
                    if let Some(rgb) = seen.filter(|_| sdf.abs() < self.size * 2.0) {
                        let n = v.colored.min(12.0);
                        for (mean, new) in v.rgb.iter_mut().zip(rgb) {
                            *mean = (*mean * n + new) / (n + 1.0);
                        }
                        v.colored = n + 1.0;
                    }
                }
            }
        }
        self.keep(pose, color, cl);
        self.frames += 1;
    }

    pub fn photos(&self) -> usize {
        self.shots.len()
    }

    /// Keeps a photo when the view is new and the phone was not swinging (which blurs).
    fn keep(&mut self, pose: &Pose, color: &[u8], lens: &Lens) {
        let steady = self.previous.is_none_or(|p| dot(p.z, pose.z) > 0.995);
        self.previous = Some(*pose);
        let new = self
            .shots
            .iter()
            .all(|s| (s.pose.origin - pose.origin).len() > 0.6 || dot(s.pose.z, pose.z) < 0.9);
        let same_size = self
            .shots
            .first()
            .is_none_or(|s| s.lens.width == lens.width && s.lens.height == lens.height);
        if steady && new && same_size && self.shots.len() < COLUMNS * ROWS {
            self.shots.push(Shot {
                pose: *pose,
                lens: *lens,
                color: color[..lens.width * lens.height * 3].to_vec(),
            });
        }
    }

    /// The cleaned-up surface with the best photo chosen for every triangle.
    pub fn model(&self) -> Model {
        let mut mesh = index(self.mesh());
        refine::drop_specks(&mut mesh, 120);
        refine::smooth(&mut mesh, 5);
        refine::flatten(&mut mesh, 0.05, 700);
        paint(&mesh, &self.shots)
    }

    /// The surface as triangles, three corners each (surface nets).
    pub fn mesh(&self) -> Vec<Corner> {
        let solid = |k: Key| self.grid.get(&k).filter(|v| v.w >= SEEN);
        let mut points: HashMap<Key, (Vec3, [f32; 3])> = HashMap::new();
        // One point for every cube of eight samples that the surface passes through.
        let point = |base: Key, points: &mut HashMap<Key, (Vec3, [f32; 3])>| -> bool {
            if points.contains_key(&base) {
                return true;
            }
            let mut c = [(Key::default(), Voxel::default()); 8];
            for (i, slot) in c.iter_mut().enumerate() {
                let k = (
                    base.0 + (i & 1) as i32,
                    base.1 + ((i >> 1) & 1) as i32,
                    base.2 + ((i >> 2) & 1) as i32,
                );
                match solid(k) {
                    Some(v) => *slot = (k, *v),
                    None => return false,
                }
            }
            let (mut sum, mut rgb, mut n, mut colored) = (v3(0.0, 0.0, 0.0), [0.0; 3], 0.0, 0.0);
            for i in 0..8 {
                for axis in [1, 2, 4] {
                    let j = i | axis;
                    if i == j || (c[i].1.d < 0.0) == (c[j].1.d < 0.0) {
                        continue;
                    }
                    let t = c[i].1.d / (c[i].1.d - c[j].1.d);
                    let (a, b) = (self.center(c[i].0), self.center(c[j].0));
                    sum = sum + a + (b - a) * t;
                    n += 1.0;
                }
            }
            if n == 0.0 {
                return false;
            }
            for (_, v) in &c {
                if v.colored > 0.0 {
                    for (total, part) in rgb.iter_mut().zip(v.rgb) {
                        *total += part;
                    }
                    colored += 1.0;
                }
            }
            let rgb = if colored > 0.0 {
                rgb.map(|t| t / colored)
            } else {
                [0.5; 3]
            };
            points.insert(base, (sum * (1.0 / n), rgb));
            true
        };

        let mut out = Vec::new();
        let mut keys: Vec<&Key> = self.grid.keys().collect();
        keys.sort_unstable();
        for &k in keys {
            let Some(here) = solid(k) else { continue };
            for axis in 0..3 {
                let step = |k: Key, a: usize, by: i32| match a {
                    0 => (k.0 + by, k.1, k.2),
                    1 => (k.0, k.1 + by, k.2),
                    _ => (k.0, k.1, k.2 + by),
                };
                let Some(next) = solid(step(k, axis, 1)) else {
                    continue;
                };
                if (here.d < 0.0) == (next.d < 0.0) {
                    continue;
                }
                // The four cubes that share this edge give the four corners of a face.
                let (u, v) = ((axis + 1) % 3, (axis + 2) % 3);
                let quad = [
                    step(step(k, u, -1), v, -1),
                    step(k, v, -1),
                    k,
                    step(k, u, -1),
                ];
                if quad.iter().all(|&q| point(q, &mut points)) {
                    for i in [0, 1, 2, 0, 2, 3] {
                        let (at, rgb) = points[&quad[i]];
                        out.push(Corner { at, rgb });
                    }
                }
            }
        }
        out
    }
}

/// Joins corners that are the same point, so neighbours can be found.
fn index(corners: Vec<Corner>) -> Indexed {
    let mut mesh = Indexed {
        points: Vec::new(),
        colors: Vec::new(),
        triangles: Vec::new(),
    };
    let mut seen: HashMap<[u32; 3], usize> = HashMap::new();
    for t in corners.chunks_exact(3) {
        let mut ids = [0; 3];
        for (id, c) in ids.iter_mut().zip(t) {
            let key = [c.at.x.to_bits(), c.at.y.to_bits(), c.at.z.to_bits()];
            *id = *seen.entry(key).or_insert_with(|| {
                mesh.points.push(c.at);
                mesh.colors.push(c.rgb);
                mesh.points.len() - 1
            });
        }
        mesh.triangles.push(ids);
    }
    mesh
}

/// Where a point lands in a photo, in pixels, and how far in front of the camera.
fn project(p: Vec3, s: &Shot) -> Option<(f32, f32, f32)> {
    let at = p - s.pose.origin;
    let z = -dot(at, s.pose.z);
    if z < NEAR {
        return None;
    }
    let col = s.lens.cx + s.lens.fx * dot(at, s.pose.x) / z;
    let row = s.lens.cy - s.lens.fy * dot(at, s.pose.y) / z;
    let inside = |v: f32, size: usize| v >= 3.0 && v <= size as f32 - 3.0;
    (inside(col, s.lens.width) && inside(row, s.lens.height)).then_some((col, row, z))
}

fn paint(mesh: &Indexed, shots: &[Shot]) -> Model {
    let (w, h) = shots
        .first()
        .map_or((0, 0), |s| (s.lens.width, s.lens.height));
    let (width, height) = (w * COLUMNS, h * ROWS);
    let mut atlas = vec![0u8; width * height * 3];
    for (n, s) in shots.iter().enumerate() {
        let (x0, y0) = ((n % COLUMNS) * w, (n / COLUMNS) * h);
        for row in 0..h {
            let to = ((y0 + row) * width + x0) * 3;
            atlas[to..to + w * 3].copy_from_slice(&s.color[row * w * 3..(row + 1) * w * 3]);
        }
    }
    let solid = TriMesh::new(mesh.triangles.iter().map(|t| t.map(|i| mesh.points[i])));
    let mut corners = Vec::with_capacity(mesh.triangles.len() * 3);
    let mut uvs = Vec::with_capacity(mesh.triangles.len() * 3);
    let mut choices: Vec<(f32, usize)> = Vec::new();
    for t in &mesh.triangles {
        let p = t.map(|i| mesh.points[i]);
        let middle = (p[0] + p[1] + p[2]) * (1.0 / 3.0);
        let normal = cross(p[1] - p[0], p[2] - p[0]);
        let normal = normal * (1.0 / normal.len().max(1e-12));
        choices.clear();
        for (n, s) in shots.iter().enumerate() {
            if p.iter().any(|&c| project(c, s).is_none()) {
                continue;
            }
            let Some((col, row, _)) = project(middle, s) else {
                continue;
            };
            let toward = s.pose.origin - middle;
            let far = toward.len();
            let head_on = (dot(normal, toward) / far).abs();
            // Prefer photos that are close, face on and have it near the centre.
            let off = ((col / w as f32 - 0.5).powi(2) + (row / h as f32 - 0.5).powi(2)).sqrt();
            choices.push((head_on * (1.0 - off * 0.6) / (0.5 + far), n));
        }
        choices.sort_by(|a, b| b.0.total_cmp(&a.0));
        // The first one that nothing stands in front of.
        let chosen = choices.iter().take(5).map(|c| c.1).find(|&n| {
            let from = shots[n].pose.origin;
            let ray = middle - from;
            let short = ray * ((ray.len() - 0.1).max(0.0) / ray.len().max(1e-6));
            !solid.blocked(from, from + short)
        });
        for (k, &i) in t.iter().enumerate() {
            corners.push(Corner {
                at: p[k],
                rgb: mesh.colors[i],
            });
            uvs.push(
                match chosen.and_then(|n| project(p[k], &shots[n]).map(|q| (n, q))) {
                    Some((n, (col, row, _))) => [
                        ((n % COLUMNS) * w) as f32 / width as f32 + col / width as f32,
                        ((n / COLUMNS) * h) as f32 / height as f32 + row / height as f32,
                    ],
                    None => [-1.0, -1.0],
                },
            );
        }
    }
    Model {
        corners,
        uvs,
        atlas,
        atlas_width: width,
        atlas_height: height,
    }
}

/// The colour the camera saw at a point given relative to the camera.
fn color_at(at: Vec3, pose: &Pose, color: &[u8], l: &Lens) -> Option<[f32; 3]> {
    let (x, y, z) = (dot(at, pose.x), dot(at, pose.y), -dot(at, pose.z));
    if z < NEAR {
        return None;
    }
    let col = l.cx + l.fx * x / z;
    let row = l.cy - l.fy * y / z;
    if col < 0.0 || row < 0.0 || col >= l.width as f32 || row >= l.height as f32 {
        return None;
    }
    let i = (row as usize * l.width + col as usize) * 3;
    Some([0, 1, 2].map(|c| f32::from(color[i + c]) / 255.0))
}

#[cfg(test)]
mod tests {
    use super::*;

    const DEPTH: Lens = Lens {
        width: 80,
        height: 60,
        fx: 40.0,
        fy: 40.0,
        cx: 40.0,
        cy: 30.0,
    };
    const COLOR: Lens = Lens {
        width: 160,
        height: 120,
        fx: 80.0,
        fy: 80.0,
        cx: 80.0,
        cy: 60.0,
    };

    fn facing(yaw: f32) -> Pose {
        Pose {
            x: v3(1.0, 0.0, 0.0).rot_y(yaw),
            y: v3(0.0, 1.0, 0.0),
            z: v3(0.0, 0.0, 1.0).rot_y(yaw),
            origin: v3(0.0, 0.0, 0.0),
        }
    }

    /// A flat red wall 2 m in front of a camera looking along -z.
    fn wall() -> Scanner {
        let depth = vec![2000u16; DEPTH.width * DEPTH.height];
        let red: Vec<u8> = [200, 40, 40].repeat(COLOR.width * COLOR.height);
        let mut s = Scanner::default();
        for _ in 0..3 {
            s.add(&facing(0.0), &depth, &DEPTH, &red, &COLOR);
        }
        s
    }

    #[test]
    fn a_wall_comes_out_where_it_is_and_in_its_colour() {
        let m = wall().mesh();
        assert!(m.len() > 1000 && m.len().is_multiple_of(3), "{}", m.len());
        for c in &m {
            assert!((c.at.z + 2.0).abs() < 0.03, "{:?}", c.at);
            assert!(c.rgb[0] > 0.7 && c.rgb[1] < 0.25, "{:?}", c.rgb);
        }
    }

    #[test]
    fn it_covers_what_the_camera_saw() {
        let m = wall().mesh();
        let widest = m.iter().map(|c| c.at.x).fold(0.0, f32::max);
        let tallest = m.iter().map(|c| c.at.y).fold(0.0, f32::max);
        assert!(widest > 1.8 && widest < 2.2, "{widest}");
        assert!(tallest > 1.3 && tallest < 1.7, "{tallest}");
    }

    #[test]
    fn the_wall_is_painted_with_the_photo() {
        let depth = vec![2000u16; DEPTH.width * DEPTH.height];
        // Red on the left half of the picture, green on the right.
        let picture: Vec<u8> = (0..COLOR.width * COLOR.height)
            .flat_map(|i| {
                if i % COLOR.width < COLOR.width / 2 {
                    [200, 0, 0]
                } else {
                    [0, 200, 0]
                }
            })
            .collect();
        let mut s = Scanner::default();
        for _ in 0..3 {
            s.add(&facing(0.0), &depth, &DEPTH, &picture, &COLOR);
        }
        assert_eq!(s.photos(), 1);
        let m = s.model();
        assert_eq!(m.uvs.len(), m.corners.len());
        assert_eq!(m.atlas.len(), m.atlas_width * m.atlas_height * 3);
        let mut painted = 0;
        for (c, uv) in m.corners.iter().zip(&m.uvs) {
            assert!((c.at.z + 2.0).abs() < 0.03);
            if uv[0] < 0.0 || c.at.x.abs() < 0.1 {
                continue;
            }
            let x = (uv[0] * m.atlas_width as f32) as usize;
            let y = (uv[1] * m.atlas_height as f32) as usize;
            let i = (y * m.atlas_width + x) * 3;
            let red = m.atlas[i] > 100;
            assert_eq!(red, c.at.x < 0.0, "{:?} {uv:?}", c.at);
            painted += 1;
        }
        assert!(painted > m.corners.len() / 2, "{painted}");
    }

    #[test]
    fn one_glance_is_treated_as_noise() {
        let mut s = Scanner::default();
        let depth = vec![2000u16; DEPTH.width * DEPTH.height];
        let grey = vec![128u8; COLOR.width * COLOR.height * 3];
        s.add(&facing(0.0), &depth, &DEPTH, &grey, &COLOR);
        assert!(s.mesh().len() < wall().mesh().len() / 2);
    }

    #[test]
    fn unknown_and_bad_readings_are_ignored() {
        let mut s = Scanner::default();
        let grey = vec![128u8; COLOR.width * COLOR.height * 3];
        s.add(&facing(0.0), &[0; 4800], &DEPTH, &grey, &COLOR);
        s.add(&facing(0.0), &[9000; 4800], &DEPTH, &grey, &COLOR);
        s.add(&facing(0.0), &[1000; 3], &DEPTH, &grey, &COLOR);
        assert_eq!(s.voxels(), 0);
    }
}
