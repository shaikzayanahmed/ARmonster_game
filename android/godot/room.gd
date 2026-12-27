extends RefCounted
# A scanned room as seen through the portal: loading it, drawing it and
# handing its triangles to the Rust core. Also builds the sample room.

const CLIP := """
shader_type spatial;
render_mode unshaded, cull_disabled;
uniform sampler2D tex : source_color, hint_default_white, filter_linear_mipmap, repeat_enable;
uniform vec4 tint : source_color = vec4(1.0);
uniform vec2 uv_scale = vec2(1.0);
uniform vec2 uv_offset = vec2(0.0);
uniform float vertex_colors = 0.0;
uniform vec3 plane_point = vec3(0.0, -10000.0, 0.0);
uniform vec3 plane_normal = vec3(0.0, 1.0, 0.0);
varying vec3 world;
void vertex() {
	world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}
void fragment() {
	// Hide whatever is behind the portal, or the wall behind it would cover the view.
	if (dot(world - plane_point, plane_normal) < 0.0) discard;
	vec4 c = texture(tex, UV * uv_scale + uv_offset) * tint;
	ALBEDO = c.rgb * mix(vec3(1.0), COLOR.rgb, vertex_colors);
}
"""


# Reads a .glb file's bytes. Returns null if Godot cannot understand it.
static func load_glb(bytes: PackedByteArray) -> Node3D:
	if bytes.size() < 20 or bytes.slice(0, 4).get_string_from_ascii() != "glTF":
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_buffer(bytes, "", state) != OK:
		return null
	return doc.generate_scene(state) as Node3D


# The model built by our own scanner. Triangles that appear in a photo are painted
# with it; the rest keep a plain colour at each corner.
static func from_scan(points: PackedVector3Array, colors: PackedColorArray, uvs: PackedVector2Array, photos: Image) -> Node3D:
	var painted := [PackedVector3Array(), PackedVector2Array()]
	var plain := [PackedVector3Array(), PackedColorArray()]
	for i in range(0, points.size(), 3):
		for k in range(i, i + 3):
			if photos != null and uvs[i].x >= 0.0:
				painted[0].append(points[k])
				painted[1].append(uvs[k])
			else:
				plain[0].append(points[k])
				plain[1].append(colors[k])
	var mesh := ArrayMesh.new()
	for surface in [[painted, Mesh.ARRAY_TEX_UV], [plain, Mesh.ARRAY_COLOR]]:
		var data: Array = surface[0]
		if data[0].is_empty():
			continue
		var arrays := []
		arrays.resize(Mesh.ARRAY_MAX)
		arrays[Mesh.ARRAY_VERTEX] = data[0]
		arrays[surface[1]] = data[1]
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
		var mat := StandardMaterial3D.new()
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mat.cull_mode = BaseMaterial3D.CULL_DISABLED
		if surface[1] == Mesh.ARRAY_TEX_UV:
			mat.albedo_texture = ImageTexture.create_from_image(photos)
		else:
			mat.vertex_color_use_as_albedo = true
		mesh.surface_set_material(mesh.get_surface_count() - 1, mat)
	var node := MeshInstance3D.new()
	node.mesh = mesh
	var root := Node3D.new()
	root.add_child(node)
	return root


# Our scans are kept as numbers plus a JPEG, which is much quicker than .glb.
static func save_scan(path: String, points: PackedVector3Array, colors: PackedColorArray, uvs: PackedVector2Array, photos: Image) -> void:
	var f := FileAccess.open(path, FileAccess.WRITE)
	if f:
		var jpg := photos.save_jpg_to_buffer(0.9) if photos != null else PackedByteArray()
		f.store_var([points, colors, uvs, jpg])


static func load_saved(path: String) -> Node3D:
	var f := FileAccess.open(path, FileAccess.READ)
	if f == null:
		return null
	var data = f.get_var()
	if not (data is Array and data.size() == 4):
		return null
	var photos: Image = null
	if not data[3].is_empty():
		photos = Image.new()
		if photos.load_jpg_from_buffer(data[3]) != OK:
			return null
		photos.generate_mipmaps()
	return from_scan(data[0], data[1], data[2], photos)


static func _meshes(node: Node, at: Transform3D, out: Array) -> void:
	if node is Node3D:
		at = at * node.transform
	if node is MeshInstance3D and node.mesh:
		out.append([node, at])
	for child in node.get_children():
		_meshes(child, at, out)


# Gives every surface the clipping material and returns three corners per triangle.
static func prepare(room: Node3D, materials: Array) -> PackedVector3Array:
	var corners := PackedVector3Array()
	var shader := Shader.new()
	shader.code = CLIP
	var found: Array = []
	_meshes(room, Transform3D(), found)
	for entry in found:
		var node: MeshInstance3D = entry[0]
		var at: Transform3D = entry[1]
		for s in node.mesh.get_surface_count():
			var arrays: Array = node.mesh.surface_get_arrays(s)
			var points: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
			var index = arrays[Mesh.ARRAY_INDEX]
			if index == null or index.is_empty():
				for i in range(0, points.size() - points.size() % 3):
					corners.append(at * points[i])
			else:
				for i in index:
					corners.append(at * points[i])
			var mat := ShaderMaterial.new()
			mat.shader = shader
			var old: Material = node.get_active_material(s)
			if old is BaseMaterial3D:
				if old.albedo_texture:
					mat.set_shader_parameter("tex", old.albedo_texture)
				mat.set_shader_parameter("tint", old.albedo_color)
				mat.set_shader_parameter("uv_scale", Vector2(old.uv1_scale.x, old.uv1_scale.y))
				mat.set_shader_parameter("uv_offset", Vector2(old.uv1_offset.x, old.uv1_offset.y))
			mat.set_shader_parameter("vertex_colors", 1.0 if arrays[Mesh.ARRAY_COLOR] != null else 0.0)
			node.set_surface_override_material(s, mat)
			materials.append(mat)
	return corners


static func _texture(a: Color, b: Color, cells: int, stripes: bool) -> ImageTexture:
	var img := Image.create(256, 256, false, Image.FORMAT_RGB8)
	var rng := RandomNumberGenerator.new()
	rng.seed = cells * 31 + int(a.r * 255)
	for y in 256:
		for x in 256:
			var i: int = x * cells / 256
			var j: int = 0 if stripes else y * cells / 256
			var c: Color = a if (i + j) % 2 == 0 else b
			img.set_pixel(x, y, c.darkened(rng.randf() * 0.08))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


static func _box(root: Node3D, center: Vector3, size: Vector3, tex: Texture2D, shade: float) -> void:
	var node := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	var arrays := mesh.get_mesh_arrays()
	var array_mesh := ArrayMesh.new()
	array_mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	var mat := StandardMaterial3D.new()
	mat.albedo_texture = tex
	mat.albedo_color = Color(shade, shade, shade)
	mat.uv1_scale = Vector3(3, 2, 1)
	array_mesh.surface_set_material(0, mat)
	node.mesh = array_mesh
	node.position = center
	root.add_child(node)


# A made-up 4 x 5 m bedroom, used until a real scan is loaded.
static func sample() -> Node3D:
	var root := Node3D.new()
	var floor_tex := _texture(Color(0.62, 0.55, 0.45), Color(0.5, 0.43, 0.34), 8, false)
	var wall_tex := _texture(Color(0.86, 0.78, 0.76), Color(0.82, 0.74, 0.73), 16, true)
	var wood := _texture(Color(0.55, 0.36, 0.18), Color(0.45, 0.29, 0.14), 12, true)
	var cloth := _texture(Color(0.25, 0.35, 0.65), Color(0.85, 0.85, 0.9), 10, false)
	_box(root, Vector3(0, -0.05, 0), Vector3(4, 0.1, 5), floor_tex, 1.0)
	_box(root, Vector3(0, 1.35, -2.5), Vector3(4, 2.7, 0.1), wall_tex, 0.85)
	_box(root, Vector3(0, 1.35, 2.5), Vector3(4, 2.7, 0.1), wall_tex, 0.85)
	_box(root, Vector3(-2, 1.35, 0), Vector3(0.1, 2.7, 5), wall_tex, 1.0)
	_box(root, Vector3(2, 1.35, 0), Vector3(0.1, 2.7, 5), wall_tex, 0.92)
	_box(root, Vector3(0, 2.75, 0), Vector3(4, 0.1, 5), wall_tex, 1.0)
	# A part wall with a doorway, to hide behind.
	_box(root, Vector3(-1.25, 1.1, -0.4), Vector3(1.5, 2.2, 0.15), wall_tex, 0.75)
	_box(root, Vector3(1.2, 0.3, 0.3), Vector3(1.5, 0.6, 1.9), cloth, 1.0)
	_box(root, Vector3(1.55, 1.0, -1.9), Vector3(0.8, 2.0, 0.6), wood, 1.0)
	return root
