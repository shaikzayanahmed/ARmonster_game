//! The hole in the wall. Each player has one; what goes into yours comes out of theirs.
use crate::math::{v3, Vec3};
use std::f32::consts::PI;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Portal {
    pub center: Vec3,
    /// Direction the hole faces, into its own room.
    pub yaw: f32,
    pub radius: f32,
}

impl Portal {
    fn local(&self, p: Vec3) -> Vec3 {
        (p - self.center).rot_y(-self.yaw)
    }

    /// Where a point in this room appears in the friend's room.
    pub fn map_point(&self, other: &Portal, p: Vec3) -> Vec3 {
        let l = self.local(p);
        v3(-l.x, l.y, -l.z).rot_y(other.yaw) + other.center
    }

    pub fn map_dir(&self, other: &Portal, d: Vec3) -> Vec3 {
        d.rot_y(other.yaw - self.yaw + PI)
    }

    /// Point where a->b goes into the hole from the front, if it does.
    pub fn crossing(&self, a: Vec3, b: Vec3) -> Option<Vec3> {
        let (la, lb) = (self.local(a), self.local(b));
        if !(la.z > 0.0 && lb.z <= 0.0) {
            return None;
        }
        let t = la.z / (la.z - lb.z);
        let h = la + (lb - la) * t;
        (h.x * h.x + h.y * h.y <= self.radius * self.radius).then(|| a + (b - a) * t)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const MINE: Portal = Portal {
        center: v3(0.0, 1.5, 3.0),
        yaw: PI,
        radius: 0.6,
    };
    const THEIRS: Portal = Portal {
        center: v3(2.0, 1.2, 0.0),
        yaw: PI / 2.0,
        radius: 0.6,
    };

    #[test]
    fn behind_my_wall_is_inside_their_room() {
        let q = MINE.map_point(&THEIRS, v3(0.0, 1.5, 4.0));
        assert!((q - v3(3.0, 1.2, 0.0)).len() < 1e-4, "{q:?}");
        let d = MINE.map_dir(&THEIRS, v3(0.0, 0.0, 1.0));
        assert!((d - v3(1.0, 0.0, 0.0)).len() < 1e-4, "{d:?}");
    }

    #[test]
    fn mapping_back_returns_the_same_point() {
        let p = v3(0.3, 1.0, 2.0);
        let back = THEIRS.map_point(&MINE, MINE.map_point(&THEIRS, p));
        assert!((back - p).len() < 1e-4);
    }

    #[test]
    fn only_shots_through_the_hole_cross() {
        assert!(MINE
            .crossing(v3(0.0, 1.5, 0.0), v3(0.0, 1.5, 4.0))
            .is_some());
        assert!(MINE
            .crossing(v3(2.0, 1.5, 0.0), v3(2.0, 1.5, 4.0))
            .is_none());
        assert!(MINE
            .crossing(v3(0.0, 1.5, 4.0), v3(0.0, 1.5, 0.0))
            .is_none());
    }
}
