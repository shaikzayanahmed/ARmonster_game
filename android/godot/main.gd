extends Node3D
# Rift Duel test: a portal on your wall into a scanned room.
# Cover, hits and the view through the portal are computed by the Rust core.

const Room := preload("res://room.gd")
const BOX := 0.4
const RADIUS := 0.6
const SAVED := "user://room.glb"
const SCANNED := "user://scan.bin"

const PORTAL_SHADER := """
shader_type spatial;
render_mode unshaded, cull_disabled;
uniform sampler2D view : source_color, filter_linear;
void fragment() {
	float r = length(UV * 2.0 - 1.0);
	if (r > 1.0) discard;
	float a = atan(UV.y - 0.5, UV.x - 0.5);
	vec3 rim = mix(vec3(0.45, 0.2, 1.0), vec3(0.3, 0.9, 1.0), 0.5 + 0.5 * sin(a * 5.0 + TIME * 4.0));
	ALBEDO = r > 0.92 ? rim : texture(view, SCREEN_UV).rgb;
}
"""

var world = RiftWorld.new()
var camera: XRCamera3D
var status: Label
var panel: VBoxContainer
var cast_button: Button
var mode_button: Button
var furniture_mode := false
var ar_on := false
var retry := 0.0
var clock := 0.0
var note := ""
var note_time := 0.0

var placed: Array[Node3D] = []
var bolts: Array[MeshInstance3D] = []
var far_bolts: Array[MeshInstance3D] = []

var other: SubViewport
var other_camera: Camera3D
var room: Node3D
var room_name := "sample room"
var materials: Array = []
var portal_node: MeshInstance3D
var friend: Node3D
var friend_flash := 0.0
var last_hits := 0
var their_yaw := 0.0
var their_end := PackedFloat32Array()
var floor_y := INF
var portal_height := 1.3
# The ARCore anchor that holds the portal to a real surface, or -1 while it floats.
var anchor := -1
# Everything drawn in your own room. Hidden while the phone does not know where it is,
# because it would otherwise stay put on the screen and travel with the phone.
var virtual := Node3D.new()
var lost_time := 0.0
var scanning := false
var scan_button: Button
var scan_wait := 0.0
var readings := 0
var anchor_local := Transform3D()


func _ready() -> void:
	add_child(virtual)
	var origin := XROrigin3D.new()
	add_child(origin)
	camera = XRCamera3D.new()
	camera.near = 0.05
	camera.far = 100.0
	var env := Environment.new()
	if Engine.has_singleton("ARCorePlugin"):
		env.background_mode = Environment.BG_CAMERA_FEED
	camera.environment = env
	origin.add_child(camera)
	camera.current = true
	_build_other_room()
	_build_ui()
	# Read the phone's newest position just before drawing, or the room inside the portal lags behind.
	RenderingServer.frame_pre_draw.connect(_before_draw)
	if FileAccess.file_exists(SCANNED):
		var mine: Node3D = Room.load_saved(SCANNED)
		if mine:
			use_room(mine, "your scan")
	if room == null and FileAccess.file_exists(SAVED):
		load_scan(FileAccess.get_file_as_bytes(SAVED), "your scan", false)
	if room == null:
		use_room(Room.sample(), "sample room")
	if Engine.has_singleton("ARCorePlugin"):
		Engine.get_singleton("ARCorePlugin").initializeEnvironment()
		_try_start()


func _build_other_room() -> void:
	other = SubViewport.new()
	other.own_world_3d = true
	other.render_target_update_mode = SubViewport.UPDATE_DISABLED
	add_child(other)
	other_camera = Camera3D.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.03, 0.02, 0.08)
	other_camera.environment = env
	other.add_child(other_camera)
	other_camera.current = true

	# The friend's character.
	friend = Node3D.new()
	other.add_child(friend)
	var body := CapsuleMesh.new()
	body.radius = 0.2
	body.height = 1.0
	_mesh(body, Color(0.35, 0.12, 0.6), Vector3(0, -0.5, 0), friend)
	var head := SphereMesh.new()
	head.radius = 0.17
	head.height = 0.34
	_mesh(head, Color(0.95, 0.75, 0.55), Vector3(0, 0.17, 0), friend)
	var hat := CylinderMesh.new()
	hat.top_radius = 0.0
	hat.bottom_radius = 0.22
	hat.height = 0.35
	_mesh(hat, Color(0.2, 0.55, 1.0), Vector3(0, 0.45, 0), friend)

	var quad := QuadMesh.new()
	quad.size = Vector2.ONE * RADIUS * 2.0
	portal_node = MeshInstance3D.new()
	portal_node.mesh = quad
	var shader := Shader.new()
	shader.code = PORTAL_SHADER
	var mat := ShaderMaterial.new()
	mat.shader = shader
	mat.set_shader_parameter("view", other.get_texture())
	portal_node.material_override = mat
	portal_node.visible = false
	virtual.add_child(portal_node)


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
	status.mouse_filter = Control.MOUSE_FILTER_IGNORE
	status.add_theme_font_size_override("font_size", 36)
	status.add_theme_constant_override("outline_size", 10)
	layer.add_child(status)
	status.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	status.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	status.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	status.offset_left = -60
	status.offset_right = -60
	status.offset_top = 30
	_button("OPEN PORTAL", open_here)
	mode_button = _button("Tap places: PORTAL", _toggle_mode)
	scan_button = _button("SCAN MY ROOM", toggle_scan)
	_button("Load room scan", _pick_scan)
	_button("Turn their room", turn_their_room)
	_button("Clear", _clear)
	cast_button = Button.new()
	cast_button.text = "CAST"
	cast_button.add_theme_font_size_override("font_size", 56)
	layer.add_child(cast_button)
	cast_button.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	cast_button.offset_left = -400
	cast_button.offset_top = -300
	cast_button.offset_right = -80
	cast_button.offset_bottom = -80
	cast_button.button_down.connect(cast)


func _button(text: String, action: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(440, 104)
	b.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	b.add_theme_font_size_override("font_size", 36)
	b.pressed.connect(action)
	panel.add_child(b)
	return b


func say(text: String) -> void:
	note = text
	note_time = 4.0


func use_room(node: Node3D, title: String) -> bool:
	materials.clear()
	var corners: PackedVector3Array = Room.prepare(node, materials)
	if corners.is_empty() or world.set_room(corners) == 0:
		node.free()
		return false
	if room:
		room.queue_free()
	room = node
	room_name = title
	other.add_child(room)
	their_yaw = 0.0
	_update_their_end()
	return true


func load_scan(bytes: PackedByteArray, title: String, keep: bool) -> void:
	var node: Node3D = Room.load_glb(bytes)
	var old_materials := materials.duplicate()
	if node == null or not use_room(node, title):
		materials = old_materials
		say("Could not read that file. Export the scan as a mesh in GLB format.")
		return
	var size: Vector3 = world.room_bounds().size
	say("Loaded scan: %.1f x %.1f m, %.1f m high" % [size.x, size.z, size.y])
	if keep:
		var f := FileAccess.open(SAVED, FileAccess.WRITE)
		if f:
			f.store_buffer(bytes)
			DirAccess.remove_absolute(SCANNED)


func _pick_scan() -> void:
	if not DisplayServer.has_feature(DisplayServer.FEATURE_NATIVE_DIALOG_FILE):
		say("This phone did not offer a file picker.")
		return
	DisplayServer.file_dialog_show("Choose a GLB room scan", "", "", false,
		DisplayServer.FILE_DIALOG_MODE_OPEN_FILE,
		PackedStringArray(["*.glb;3D scan;model/gltf-binary,application/octet-stream"]), _picked)


func _picked(ok: bool, paths: PackedStringArray, _filter: int) -> void:
	if ok and not paths.is_empty():
		load_scan(FileAccess.get_file_as_bytes(paths[0]), "your scan", true)


func _update_their_end() -> void:
	their_end = world.open_their_end(their_yaw, portal_height)
	if their_end.is_empty():
		return
	var center := Vector3(their_end[0], their_end[1], their_end[2])
	var normal := Vector3(sin(their_end[3]), 0, cos(their_end[3]))
	for mat in materials:
		mat.set_shader_parameter("plane_point", center)
		mat.set_shader_parameter("plane_normal", normal)


func toggle_scan() -> void:
	if scanning:
		finish_scan()
		return
	if not ar_on or not ARCoreInterfaceInstance.get_interface().has_method("get_scan_frame"):
		say("Scanning needs the camera and AR")
		return
	if not ARCoreInterfaceInstance.get_interface().is_depth_supported():
		say("This phone does not report depth, so it cannot scan")
		return
	_clear()
	world.scan_start()
	readings = 0
	scanning = true
	scan_button.text = "FINISH SCAN"


func finish_scan() -> void:
	scanning = false
	scan_button.text = "SCAN MY ROOM"
	scan_button.disabled = true
	say("Building your room, hold on...")
	# Let the message appear before the heavy work starts.
	await get_tree().process_frame
	await get_tree().process_frame
	_build_scan()
	scan_button.disabled = false


func _build_scan() -> void:
	var points: PackedVector3Array = world.scan_finish()
	if points.size() < 900:
		say("Too little was seen. Scan again, moving slowly for longer")
		return
	var colors: PackedColorArray = world.scan_colors()
	var uvs: PackedVector2Array = world.scan_uvs()
	var size: Vector2i = world.scan_atlas_size()
	var photos: Image = null
	if size.x > 0 and size.y > 0:
		photos = Image.create_from_data(size.x, size.y, false, Image.FORMAT_RGB8, world.scan_atlas())
	Room.save_scan(SCANNED, points, colors, uvs, photos)
	if photos != null:
		photos.generate_mipmaps()
	if use_room(Room.from_scan(points, colors, uvs, photos), "your scan"):
		say("Room ready. Open the portal to look")


func turn_their_room() -> void:
	their_yaw += PI / 2.0
	_update_their_end()
	say("Looking into their room from another side")


# Opens your end. `yaw` is the way the portal faces.
func open_portal(center: Vector3, yaw: float) -> void:
	_release(anchor)
	anchor = -1
	var base: float = floor_y if floor_y < INF else camera.global_position.y - 1.4
	portal_height = clampf(center.y - base, 0.6, 2.2)
	_update_their_end()
	world.open_my_end(center, yaw, RADIUS)
	portal_node.position = center
	portal_node.rotation = Vector3(0, yaw, 0)
	portal_node.visible = true
	other.render_target_update_mode = SubViewport.UPDATE_ALWAYS


# Puts the portal on whatever real surface is under the +, so that it stays there.
func open_here() -> void:
	if ar_on:
		var middle := get_viewport().get_visible_rect().size / 2.0
		var hit: Dictionary = ARCoreInterfaceInstance.get_interface().hit_test_plane(middle.x, middle.y)
		if hit.hit:
			_portal_on(hit.transform, hit.get("anchor_id", -1))
			return
	open_portal_ahead()
	say("Floating, so it may seem to slide. Move the phone over the surface, then press again")


func _release(id: int) -> void:
	if id >= 0 and ar_on:
		ARCoreInterfaceInstance.get_interface().remove_anchor(id)


# ARCore keeps correcting where real things are, so the portal's position follows its
# anchor. The way it faces is fixed when you place it and never changes.
func follow(surface: Transform3D) -> void:
	var at: Vector3 = (surface * anchor_local).origin
	if at.distance_to(portal_node.position) < 0.002:
		return
	portal_node.position = at
	world.move_my_end(at, portal_node.rotation.y, RADIUS)


# Works without any detected wall: two metres in front of you, facing you.
func open_portal_ahead() -> void:
	var t := camera.global_transform
	var forward := -t.basis.z
	forward.y = 0.0
	forward = forward.normalized() if forward.length() > 0.1 else Vector3.FORWARD
	open_portal(t.origin + forward * 2.0 - Vector3(0, 0.1, 0), atan2(-forward.x, -forward.z))


func _try_start() -> void:
	ar_on = ARCoreInterfaceInstance.start()
	if not ar_on:
		return
	var ar = ARCoreInterfaceInstance.get_interface()
	camera.environment.background_camera_feed_id = ar.get_camera_feed_id()
	ARCoreInterfaceInstance.enable_horizontal_plane_detection(true)
	ARCoreInterfaceInstance.enable_vertical_plane_detection(true)
	if ar.is_depth_supported():
		ARCoreInterfaceInstance.enable_depth_estimation(true)
	# The plugin draws detected surfaces as solid shapes for debugging; hide them.
	ar.set_planes_visible(false)


func _toggle_mode() -> void:
	furniture_mode = not furniture_mode
	mode_button.text = "Tap places: FURNITURE" if furniture_mode else "Tap places: PORTAL"


func _unhandled_input(event: InputEvent) -> void:
	if not (ar_on and event is InputEventScreenTouch and event.pressed):
		return
	if panel.get_global_rect().has_point(event.position) or cast_button.get_global_rect().has_point(event.position):
		return
	var hit: Dictionary = ARCoreInterfaceInstance.get_interface().hit_test_plane(event.position.x, event.position.y)
	if hit.hit:
		tap_surface(hit.transform, hit.get("anchor_id", -1))
	else:
		say("No surface there yet - move the phone over it, or use OPEN PORTAL")


func tap_surface(surface: Transform3D, id := -1) -> void:
	if not furniture_mode:
		_portal_on(surface, id)
		return
	_release(id)
	var at := surface.origin
	if absf(surface.basis.y.normalized().y) > 0.5:
		floor_y = minf(floor_y, at.y)
		world.see_surface(at.y)
	var center := at + Vector3(0, BOX / 2.0, 0)
	world.add_box(center, Vector3.ONE * BOX)
	var cube := BoxMesh.new()
	cube.size = Vector3.ONE * BOX
	placed.append(_mesh(cube, Color(0.3, 0.7, 1.0, 0.45), center, virtual))


func _portal_on(surface: Transform3D, id: int) -> void:
	var at := surface.origin
	var normal := surface.basis.y.normalized()
	var toward := camera.global_position - at
	if absf(normal.y) > 0.5:
		floor_y = minf(floor_y, at.y)
		world.see_surface(at.y)
		# A portal standing on the floor, facing you.
		open_portal(at + Vector3(0, 0.9, 0), atan2(toward.x, toward.z))
	else:
		if normal.dot(toward) < 0.0:
			normal = -normal
		var center := at + normal * 0.03
		if floor_y < INF:
			center.y = maxf(center.y, floor_y + RADIUS + 0.05)
		open_portal(center, atan2(normal.x, normal.z))
	anchor = id
	anchor_local = surface.affine_inverse() * portal_node.transform


func _mesh(mesh: Mesh, color: Color, at: Vector3, parent: Node) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = mesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	if color.a < 1.0:
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	node.material_override = mat
	node.position = at
	parent.add_child(node)
	return node


func cast() -> void:
	if not virtual.visible:
		return
	var t := camera.global_transform
	var forward := -t.basis.z
	# Start just under the camera and meet the crosshair 4 m out.
	var from := t.origin + forward * 0.3 - t.basis.y * 0.1
	world.cast_bolt(from, (t.origin + forward * 4.0 - from).normalized())


func _clear() -> void:
	_release(anchor)
	anchor = -1
	world.clear()
	last_hits = 0
	floor_y = INF
	portal_node.visible = false
	other.render_target_update_mode = SubViewport.UPDATE_DISABLED
	for node in placed:
		node.queue_free()
	placed.clear()


# A short hiccup is ignored; anything longer hides your side until tracking returns.
func watch_tracking(delta: float, ok: bool) -> void:
	lost_time = 0.0 if ok else lost_time + delta
	virtual.visible = lost_time < 0.25


# The friend paces about two steps inside their room.
func _move_friend() -> void:
	if their_end.is_empty():
		return
	var center := Vector3(their_end[0], their_end[1], their_end[2])
	var normal := Vector3(sin(their_end[3]), 0, cos(their_end[3]))
	var side := Vector3(normal.z, 0, -normal.x)
	var bounds: AABB = world.room_bounds()
	var at := center + normal * 1.8 + side * sin(clock * 0.8)
	at.x = clampf(at.x, bounds.position.x + 0.3, bounds.end.x - 0.3)
	at.z = clampf(at.z, bounds.position.z + 0.3, bounds.end.z - 0.3)
	at.y = bounds.position.y + 1.1
	friend.position = at
	friend.look_at_from_position(at, Vector3(center.x, at.y, center.z), Vector3.UP, true)
	world.set_target(at)


func _show_bolts(list: Array[MeshInstance3D], positions: PackedVector3Array, parent: Node) -> void:
	while list.size() < positions.size():
		var ball := SphereMesh.new()
		ball.radius = 0.06
		ball.height = 0.12
		list.append(_mesh(ball, Color(0.8, 0.5, 1.0), Vector3.ZERO, parent))
	for i in list.size():
		list[i].visible = i < positions.size()
		if i < positions.size():
			list[i].position = positions[i]


func _match_cameras() -> void:
	var size := Vector2(get_viewport().get_visible_rect().size)
	var p: Projection
	if ar_on:
		p = ARCoreInterfaceInstance.get_interface().get_projection_for_view(0, size.x / size.y, camera.near, camera.far)
	else:
		p = camera.get_camera_projection()
	if absf(p.x.x) > 0.01 and absf(p.y.y) > 0.01:
		var height := int(size.y * 0.75)
		var wanted := Vector2i(int(height * absf(p.y.y / p.x.x)), height)
		if other.size != wanted and wanted.x > 0 and wanted.y > 0:
			other.size = wanted
		var near := camera.near
		other_camera.set_frustum(2.0 * near / p.y.y, Vector2(p.z.x * near / p.x.x, p.z.y * near / p.y.y), near, camera.far)
	other_camera.global_transform = world.view_through(camera.global_transform)
	other_camera.force_update_transform()


func _before_draw() -> void:
	if portal_node.visible:
		_match_cameras()


func _process(delta: float) -> void:
	clock += delta
	note_time = maxf(0.0, note_time - delta)
	if not ar_on and Engine.has_singleton("ARCorePlugin"):
		retry += delta
		if retry > 1.0:
			retry = 0.0
			_try_start()
	if anchor >= 0 and ar_on and ARCoreInterfaceInstance.get_interface().is_anchor_tracking(anchor):
		follow(ARCoreInterfaceInstance.get_interface().get_anchor_transform(anchor))
	if ar_on:
		watch_tracking(delta, ARCoreInterfaceInstance.get_tracking_status() == XRInterface.XR_NORMAL_TRACKING)
	if scanning and ar_on:
		scan_wait += delta
		if scan_wait >= 0.2:
			scan_wait = 0.0
			readings = world.scan_add(ARCoreInterfaceInstance.get_interface().get_scan_frame())
	_move_friend()
	world.update(delta)
	_show_bolts(bolts, world.shots(false), virtual)
	_show_bolts(far_bolts, world.shots(true), other)
	if world.hits() > last_hits:
		friend_flash = 0.3
		Input.vibrate_handheld(80)
	last_hits = world.hits()
	friend_flash = maxf(0.0, friend_flash - delta)
	friend.scale = Vector3.ONE * (1.0 + friend_flash * 1.5)
	_show_status()


func _show_status() -> void:
	var line := "AR: not available here"
	if Engine.has_singleton("ARCorePlugin"):
		if ar_on:
			var tracking: bool = ARCoreInterfaceInstance.get_tracking_status() == XRInterface.XR_NORMAL_TRACKING
			line = "AR: %s" % ("tracking" if tracking else "move the phone slowly")
		else:
			line = "AR starting... " + ARCoreInterfaceInstance.get_last_error()
	var text := "%s | %s\nHits: %d   Blocked: %d   FPS: %d" % [line, room_name, world.hits(), world.blocks(), Engine.get_frames_per_second()]
	if scanning:
		text += "\nScanning: %d readings. Walk slowly and point at walls, floor and furniture" % readings
	elif not virtual.visible:
		text += "\nLost my place: step back and point at something with detail"
	elif note_time > 0.0:
		text += "\n" + note
	elif not portal_node.visible:
		text += "\nPut the + where you want it and press OPEN PORTAL"
	else:
		text += "\nPortal: " + ("pinned" if anchor >= 0 else "floating")
	status.text = text
