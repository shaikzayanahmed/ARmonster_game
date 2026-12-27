//! Thin bridge: Godot draws and senses, rift-core decides.
use godot::prelude::Aabb as Aabb3;
use godot::prelude::*;
use rift_core::arena::Arena;
use rift_core::math::{v3, Vec3};
use rift_core::mesh::TriMesh;
use rift_core::portal::Portal;
use rift_core::room::Aabb;
use rift_core::spell::Spell;

struct RiftExtension;

#[gdextension]
unsafe impl ExtensionLibrary for RiftExtension {}

fn to_core(v: Vector3) -> Vec3 {
    v3(v.x, v.y, v.z)
}
fn to_godot(v: Vec3) -> Vector3 {
    Vector3::new(v.x, v.y, v.z)
}

#[derive(GodotClass)]
#[class(init, base=RefCounted)]
struct RiftWorld {
    arena: Arena,
    #[init(val = -100.0)]
    floor: f32,
}

#[godot_api]
impl RiftWorld {
    /// Forget everything in your own room. The scanned room stays.
    #[func]
    fn clear(&mut self) {
        self.arena.boxes.clear();
        self.arena.clear_shots();
        self.arena.mine = None;
        self.arena.hits = 0;
        self.arena.blocks = 0;
        self.floor = -100.0;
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
        self.arena.boxes.push(Aabb {
            min: c - h,
            max: c + h,
        });
    }

    /// `corners` holds three points per triangle. Returns how many triangles were kept.
    #[func]
    fn set_room(&mut self, corners: PackedVector3Array) -> i64 {
        let c = corners.as_slice();
        self.arena.room = TriMesh::new(
            c.chunks_exact(3)
                .map(|t| [to_core(t[0]), to_core(t[1]), to_core(t[2])]),
        );
        self.arena.clear_shots();
        self.arena.room.len() as i64
    }

    #[func]
    fn room_bounds(&self) -> Aabb3 {
        match self.arena.room.bounds() {
            Some(b) => Aabb3::new(to_godot(b.min), to_godot(b.max - b.min)),
            None => Aabb3::new(Vector3::ZERO, Vector3::ZERO),
        }
    }

    #[func]
    fn open_my_end(&mut self, center: Vector3, yaw: f32, radius: f32) {
        self.arena.mine = Some(Portal {
            center: to_core(center),
            yaw,
            radius,
        });
        self.arena.clear_shots();
    }

    /// A small correction of where your end is. Shots in flight carry on.
    #[func]
    fn move_my_end(&mut self, center: Vector3, yaw: f32, radius: f32) {
        self.arena.mine = Some(Portal {
            center: to_core(center),
            yaw,
            radius,
        });
    }

    /// Returns [x, y, z, yaw] of the end inside the scanned room, or nothing without a scan.
    #[func]
    fn open_their_end(&mut self, yaw: f32, height: f32) -> PackedFloat32Array {
        match self.arena.open_their_end(yaw, height) {
            Some(p) => PackedFloat32Array::from(&[p.center.x, p.center.y, p.center.z, p.yaw][..]),
            None => PackedFloat32Array::new(),
        }
    }

    /// Where the camera must stand in the scanned room to look through the portal.
    #[func]
    fn view_through(&self, camera: Transform3D) -> Transform3D {
        let (Some(m), Some(t)) = (self.arena.mine, self.arena.theirs) else {
            return camera;
        };
        let column = |c: Vector3| to_godot(m.map_dir(&t, to_core(c)));
        let b = camera.basis;
        Transform3D::new(
            Basis::from_cols(column(b.col_a()), column(b.col_b()), column(b.col_c())),
            to_godot(m.map_point(&t, to_core(camera.origin))),
        )
    }

    #[func]
    fn set_target(&mut self, position: Vector3) {
        self.arena.target = Some(to_core(position));
    }

    #[func]
    fn cast_bolt(&mut self, origin: Vector3, direction: Vector3) {
        self.arena
            .cast(Spell::Bolt, to_core(origin), to_core(direction));
    }

    #[func]
    fn update(&mut self, dt: f32) {
        self.arena.update(dt, self.floor);
    }

    #[func]
    fn shots(&self, through: bool) -> PackedVector3Array {
        self.arena.shots(through).map(to_godot).collect()
    }

    #[func]
    fn hits(&self) -> i64 {
        i64::from(self.arena.hits)
    }

    #[func]
    fn blocks(&self) -> i64 {
        i64::from(self.arena.blocks)
    }
}
