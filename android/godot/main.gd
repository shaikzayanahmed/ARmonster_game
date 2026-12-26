extends Node3D
# First test: find surfaces, tap to mark furniture or a target, throw bolts.
# Cover and hits are decided by the Rust core (RiftWorld).

const BOX := 0.4

var world = RiftWorld.new()
var camera: Camera3D
var status: Label
var panel: VBoxContainer
var mode_button: Button
var placing_target := false
var ar_on := false
var retry := 0.0
var missed := 0.0
var placed: Array[Node3D] = []
var target_node: Node3D
var bolts: Array[MeshInstance3D] = []


func _ready() -> void:
	var origin := Node3D.new()
	add_child(origin)
	camera = Camera3D.new()
	var env := Environment.new()
	if Engine.has_singleton("ARCorePlugin"):
		env.background_mode = Environment.BG_CAMERA_FEED
	camera.environment = env
	origin.add_child(camera)
	_build_ui()
	if Engine.has_singleton("ARCorePlugin"):
		Engine.get_singleton("ARCorePlugin").initializeEnvironment()
		_try_start()


func _build_ui() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	var aim := Label.new()
	aim.text = "+"
	aim.add_theme_font_size_override("font_size", 90)
	aim.add_theme_constant_override("outline_size", 12)
	aim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	aim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	aim.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	aim.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	layer.add_child(aim)
	panel = VBoxContainer.new()
	panel.position = Vector2(60, 40)
	layer.add_child(panel)
	status = Label.new()
	status.add_theme_font_size_override("font_size", 40)
	status.add_theme_constant_override("outline_size", 10)
	panel.add_child(status)
	mode_button = _button("Tap places: FURNITURE", _toggle_mode)
	_button("CAST BOLT", _cast)
	_button("Clear", _clear)


func _button(text: String, action: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(520, 130)
	b.add_theme_font_size_override("font_size", 40)
	b.pressed.connect(action)
	panel.add_child(b)
	return b


func _try_start() -> void:
	ar_on = ARCoreInterfaceInstance.start()
	if not ar_on:
		return
	var ar = ARCoreInterfaceInstance.get_interface()
	camera.environment.background_camera_feed_id = ar.get_camera_feed_id()
	ARCoreInterfaceInstance.enable_horizontal_plane_detection(true)
	ARCoreInterfaceInstance.enable_vertical_plane_detection(true)
	# The plugin draws detected surfaces as solid shapes for debugging; hide them.
	ar.set_planes_visible(false)


func _toggle_mode() -> void:
	placing_target = not placing_target
	mode_button.text = "Tap places: TARGET" if placing_target else "Tap places: FURNITURE"


func _unhandled_input(event: InputEvent) -> void:
	if not (ar_on and event is InputEventScreenTouch and event.pressed):
		return
	if panel.get_global_rect().has_point(event.position):
		return
	var hit: Dictionary = ARCoreInterfaceInstance.get_interface().hit_test_plane(event.position.x, event.position.y)
	if hit.hit:
		place(hit.transform.origin)
	else:
		missed = 1.5


func place(at: Vector3) -> void:
	world.see_surface(at.y)
	if placing_target:
		var center := at + Vector3(0, 0.5, 0)
		world.set_target(center)
		if target_node:
			target_node.queue_free()
		var sphere := SphereMesh.new()
		sphere.radius = 0.2
		sphere.height = 0.4
		target_node = _mesh(sphere, Color(1.0, 0.25, 0.2), center)
	else:
		var center := at + Vector3(0, BOX / 2.0, 0)
		world.add_box(center, Vector3.ONE * BOX)
		var cube := BoxMesh.new()
		cube.size = Vector3.ONE * BOX
		placed.append(_mesh(cube, Color(0.3, 0.7, 1.0, 0.45), center))


func _mesh(mesh: Mesh, color: Color, at: Vector3) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = mesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	if color.a < 1.0:
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	node.material_override = mat
	node.position = at
	add_child(node)
	return node


func _cast() -> void:
	var t := camera.global_transform
	var forward := -t.basis.z
	# Start just under the camera and meet the crosshair 3 m out.
	var from := t.origin + forward * 0.3 - t.basis.y * 0.1
	world.cast_bolt(from, (t.origin + forward * 3.0 - from).normalized())


func _clear() -> void:
	world.clear()
	for node in placed:
		node.queue_free()
	placed.clear()
	if target_node:
		target_node.queue_free()
		target_node = null


func _process(delta: float) -> void:
	if not ar_on and Engine.has_singleton("ARCorePlugin"):
		retry += delta
		if retry > 1.0:
			retry = 0.0
			_try_start()
	var positions: PackedVector3Array = world.update(delta)
	while bolts.size() < positions.size():
		var ball := SphereMesh.new()
		ball.radius = 0.05
		ball.height = 0.1
		bolts.append(_mesh(ball, Color(0.8, 0.5, 1.0), Vector3.ZERO))
	for i in bolts.size():
		bolts[i].visible = i < positions.size()
		if i < positions.size():
			bolts[i].position = positions[i]
	missed = maxf(0.0, missed - delta)
	_show_status()


func _show_status() -> void:
	var line := "AR: not available here"
	if Engine.has_singleton("ARCorePlugin"):
		if ar_on:
			var ar = ARCoreInterfaceInstance.get_interface()
			var tracking: bool = ARCoreInterfaceInstance.get_tracking_status() == XRInterface.XR_NORMAL_TRACKING
			line = "AR: %s | depth sensing: %s" % ["tracking" if tracking else "move the phone slowly", "yes" if ar.is_depth_supported() else "no"]
		else:
			line = "AR starting... " + ARCoreInterfaceInstance.get_last_error()
	status.text = "%s\nHits: %d   Blocked: %d   FPS: %d" % [line, world.hits(), world.blocks(), Engine.get_frames_per_second()]
	if missed > 0.0:
		status.text += "\nNo surface there yet - move the phone over it"
