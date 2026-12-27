//! Builds a coloured model of a room from the phone's depth readings.
//!
//! Each reading is blended into a grid of small cubes around the surfaces it saw
//! (a truncated signed distance field). The surface is then pulled out of that grid.
use crate::math::{v3, Vec3};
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

pub struct Scanner {
    size: f32,
    grid: HashMap<Key, Voxel>,
    pub frames: u32,
}

pub struct Corner {
    pub at: Vec3,
    pub rgb: [f32; 3],
}

fn dot(a: Vec3, b: Vec3) -> f32 {
    a.x * b.x + a.y * b.y + a.z * b.z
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
        self.frames += 1;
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
