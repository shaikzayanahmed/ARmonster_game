extends SceneTree
# Headless check: godot --headless --path android/godot -s test.gd

const Room := preload("res://room.gd")
var failed := 0


func check(what: String, ok: bool) -> void:
	print(("  ok   " if ok else "  FAIL ") + what)
	if not ok:
		failed += 1


func _init() -> void:
	var w = RiftWorld.new()
	var materials: Array = []
	var sample: Node3D = Room.sample()
	var corners: PackedVector3Array = Room.prepare(sample, materials)
	check("sample room has triangles", w.set_room(corners) == corners.size() / 3 and corners.size() > 0)
	var size: Vector3 = w.room_bounds().size
	check("sample room is about 4 x 5 m", absf(size.x - 4.1) < 0.2 and absf(size.z - 5.1) < 0.2)

	# A scan arrives as a .glb file: export the sample, read it back.
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var source: Node3D = Room.sample()
	doc.append_from_scene(source, state)
	var bytes := doc.generate_buffer(state)
	var loaded: Node3D = Room.load_glb(bytes)
	check("a .glb scan loads", loaded != null)
	if loaded:
		var again: PackedVector3Array = Room.prepare(loaded, materials)
		check("the loaded scan has the same triangles", again.size() == corners.size())
		var textured := false
		for mat in materials:
			textured = textured or mat.get_shader_parameter("tex") != null
		check("the loaded scan keeps its textures", textured)
		loaded.free()
	check("a junk file is refused", Room.load_glb("hello, this is not a scan".to_utf8_buffer()) == null)

	var end: PackedFloat32Array = w.open_their_end(0.0, 1.3)
	check("their end opens", end.size() == 4)
	w.open_my_end(Vector3(0, 1.3, -2), 0.0, 0.6)
	var at := Vector3(end[0], end[1], end[2])
	var into := Vector3(sin(end[3]), 0, cos(end[3]))
	var seen: Transform3D = w.view_through(Transform3D(Basis(), Vector3(0, 1.3, 0)))
	check("the view stands behind their portal", (seen.origin - (at - into * 2.0)).length() < 0.01)
	check("and looks into their room", (-seen.basis.z).dot(into) > 0.999)
	w.set_target(at + into * 1.0)
	w.cast_bolt(Vector3(0, 1.3, 0), Vector3(0, 0, -1))
	for i in 200:
		w.update(1.0 / 60.0)
	check("a bolt through the portal hits", w.hits() == 1)
	sample.free()
	source.free()
	print("TEST ", "PASS" if failed == 0 else "FAIL")
	quit(0 if failed == 0 else 1)
