//! Thin bridge: Godot draws and senses, rift-core decides.
use godot::prelude::*;
use rift_core::math::{v3, Vec3};
use rift_core::room::Aabb;
use rift_core::spell::{Flight, Shot, Spell};

struct RiftExtension;

#[gdextension]
unsafe impl ExtensionLibrary for RiftExtension {}

fn to_core(v: Vector3) -> Vec3 {
    v3(v.x, v.y, v.z)
}

#[derive(GodotClass)]
#[class(init, base=RefCounted)]
struct RiftWorld {
    boxes: Vec<Aabb>,
    shots: Vec<Shot>,
    target: Option<Vec3>,
    #[init(val = -100.0)]
    floor: f32,
    hits: i64,
    blocks: i64,
}

#[godot_api]
impl RiftWorld {
    #[func]
    fn clear(&mut self) {
        self.boxes.clear();
        self.shots.clear();
        self.target = None;
        self.floor = -100.0;
        self.hits = 0;
        self.blocks = 0;
    }

    /// The floor is the lowest surface seen so far.
    #[func]
    fn see_surface(&mut self, y: f32) {
        if self.floor <= -100.0 || y < self.floor {
            self.floor = y;
        }
    }

    #[func]
    fn add_box(&mut self, center: Vector3, size: Vector3) {
        let (c, h) = (to_core(center), to_core(size) * 0.5);
        self.boxes.push(Aabb { min: c - h, max: c + h });
    }

    #[func]
    fn set_target(&mut self, position: Vector3) {
        self.target = Some(to_core(position));
    }

    #[func]
    fn cast_bolt(&mut self, origin: Vector3, direction: Vector3) {
        if self.shots.len() < 32 {
            self.shots.push(Shot::new(Spell::Bolt, to_core(origin), to_core(direction)));
        }
    }

    /// Moves every shot and returns where the live ones are.
    #[func]
    fn update(&mut self, dt: f32) -> PackedVector3Array {
        // With no target placed, aim at a spot nothing can reach.
        let target = self.target.unwrap_or(v3(0.0, 1.0e6, 0.0));
        let (boxes, floor) = (&self.boxes, self.floor);
        let (mut hits, mut blocks) = (0, 0);
        self.shots.retain_mut(|s| match s.step(dt, target, boxes, floor) {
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
        });
        self.hits += hits;
        self.blocks += blocks;
        self.shots.iter().map(|s| Vector3::new(s.pos.x, s.pos.y, s.pos.z)).collect()
    }

    #[func]
    fn hits(&self) -> i64 {
        self.hits
    }

    #[func]
    fn blocks(&self) -> i64 {
        self.blocks
    }
}
