extends SceneTree
# Headless check: godot --headless --path android/godot -s test.gd

func _init() -> void:
	var w = RiftWorld.new()
	w.set_target(Vector3(0, 0.5, -3))
	w.cast_bolt(Vector3(0, 0.5, 0), Vector3(0, 0, -1))
	for i in 120:
		w.update(1.0 / 60.0)
	w.add_box(Vector3(0, 0.3, -1.5), Vector3(0.6, 0.6, 0.6))
	w.cast_bolt(Vector3(0, 0.5, 0), Vector3(0, 0, -1))
	for i in 120:
		w.update(1.0 / 60.0)
	var ok: bool = w.hits() == 1 and w.blocks() == 1
	print("TEST ", "PASS" if ok else "FAIL", " hits=", w.hits(), " blocked=", w.blocks())
	quit(0 if ok else 1)
