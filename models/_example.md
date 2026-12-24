# Model authoring contract (read src/engine.js too)
One file per enemy: /tmp/rift/models/<id>.js, plain script, no imports, wrapped in its own block `{ ... }` so consts never collide.
```js
{ R.define('my_enemy', {
  height: 1.8,            // metres, top of model in rest pose
  radius: 0.5,            // hit radius around the body centre
  core: [0, 1.1, 0.2],    // weak point / body centre in model space
  color: '#ff6622',       // elemental accent (used for effects)
  build(K, root) {        // K = {V,sphere(r,seg),box(w,h,d),rock(r,jitter,seed,detail),tube(points,radii,seg),cylinder(rt,rb,h,seg),cone(r,h,seg),lathe([[r,y]...],seg),torus(r,t,seg,arc),membrane(points),rng(seed)}
    const torso = root.part('torso', [0, 1.0, 0]);          // part(name, pivot relative to parent, rot). names unique within model
    torso.add(K.sphere(0.3), {scale:[1,1.3,0.7], color:'#222222', rough:0.8, crack:'#ff5500', crackAmt:0.6});
    const armL = torso.part('armL', [0.35, 0.25, 0]);       // +X is the model's left, +Z is its front
    armL.add(K.tube([[0,0,0],[0.1,-0.35,0],[0.12,-0.7,0.08]], [0.11,0.09,0.07]), {color:'#333333'});
    torso.glow([0,0,0.25], 0.25, '#ff6600', 0.8);           // additive halo: (pos, radius, colour, alpha). Use sparingly.
  },
  animate(P, s) {         // P = parts by name. pos/rot/scale are reset to rest every frame; ADD offsets.
    // s.t = seconds (with random offset), s.move = 0..1 how fast it is moving, s.walk = accumulated gait phase (radians),
    // s.attack = 0 or 0..1 progress through an attack (wind-up 0..0.6, strike 0.6..1), s.hit = 1..0 recoil after being hit
    P.armL.rot[0] += Math.sin(s.walk) * 0.5 * s.move;
    // rotations are radians [x,y,z], applied Y then X then Z. Negative rot.x swings a hanging limb forward (+Z).
  }
}); }
```
Material options for add(): pos, rot, scale (number or [x,y,z]), color, emissive (0..1.5; 1 = fully self-lit), rough 0..1, metal 0..1, crack (vein glow colour), crackAmt 0..1. The shader already adds noise colour variation and bump.
Budget: under 14,000 triangles per model (void_spawn under 2,500), at most ~24 parts (each part is one draw call). No textures.
Quality bar: this should look like a detailed game creature, not a pile of primitives. Use tubes with varying radii for muscles/limbs, layered armour plates, claws, horns, spikes, teeth, eyes that glow, asymmetry. Strong silhouette readable on a phone.
Preview: `node /tmp/rift/preview.js <id>` writes /tmp/rift/shots/<id>.png with front, 3/4, side, back and an attack pose; it prints triangle count and errors. Read the PNG, critique, and iterate at least 2-3 times.
