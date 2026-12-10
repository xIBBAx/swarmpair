"""Build the terminal pair mesh and render its transparent studio poster in Blender."""

import sys
import math
import bpy
from mathutils import Vector
from pathlib import Path
from math import sin, cos, pi

args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if len(args) not in (1, 2) or (len(args) == 2 and args[1] != "--portraits"):
    raise ValueError("Pass an output directory and optionally --portraits after --")
dest = Path(args[0]).resolve()
portraits_only = len(args) == 2
dest.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)


def linear(v):
    return ((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92


def mat(name, h, metal=0, rough=0.4, glow=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*[linear(int(h[i : i + 2], 16) / 255) for i in (0, 2, 4)], 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = m.diffuse_color
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if glow:
        p.inputs["Emission Color"].default_value = m.diffuse_color
        p.inputs["Emission Strength"].default_value = glow
    return m


ivory = mat("Porcelain ABS", "e4e1cd", 0, 0.36)
edge = mat("Warm grey moulding", "a6aa95")
bone = mat("Cream switches", "efebd9")
dark = mat("Charcoal rubber", "242c28", 0.04, 0.45)
seam = mat("Oiled graphite", "424941", 0.2, 0.3)
glass = mat("Dark display glass", "112520", 0.32, 0.20)
pixel = mat("Unlit phosphor", "233e34", 0.2, 0.32)
lit = mat("Green phosphor", "bdffa5", 0, 0.30, 1.0)
amber = mat("Amber enamel", "f5a143", 0.08, 0.30)
fern = mat("Juniper enamel", "45916c", 0.14, 0.31)
forest = mat("Forest trim", "214e3c", 0.1, 0.42)
mint = mat("Pistachio enamel", "b7ce9c", 0.1, 0.34)
chrome = mat("Machined aluminium", "b3bbb7", 0.85, 0.25)
wire = mat("Graphite signal cable", "324d40", 0.12, 0.35)
font = bpy.data.fonts.load("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf")


def finish(o, name, material, parent):
    o.name = name
    o.data.materials.append(material)
    if parent:
        o.parent = parent
    return o


def bevel(o, width, segments=4):
    if width:
        b = o.modifiers.new("Machined roundovers", "BEVEL")
        b.width = width
        b.segments = segments
        b.harden_normals = True
        n = o.modifiers.new("Surface normals", "WEIGHTED_NORMAL")
        n.keep_sharp = True


def box(name, loc, size, m, r=0.03, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    for v in o.data.vertices:
        for i in range(3):
            v.co[i] *= size[i]
    bevel(o, r, 5)
    return finish(o, name, m, parent)


def cyl(name, loc, r, depth, m, parent=None, axis="Z"):
    rot = {"Z": (0, 0, 0), "X": (0, pi / 2, 0), "Y": (pi / 2, 0, 0)}[axis]
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=32, radius=r, depth=depth, location=loc, rotation=rot
    )
    o = bpy.context.object
    for p in o.data.polygons:
        p.use_smooth = True
    bevel(o, min(0.014, depth * 0.18))
    return finish(o, name, m, parent)


def label(text, pos, size, m, parent, rotation=(pi / 2, 0, 0)):
    cv = bpy.data.curves.new(text, "FONT")
    cv.body = text
    cv.font = font
    cv.size = size
    cv.resolution_u = 3
    o = bpy.data.objects.new(text, cv)
    bpy.context.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = rotation
    return finish(o, text, m, parent)


def parent(name, loc, angle):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler.z = math.radians(angle)
    return o


def plate(name, center, w, h, d, r, m, group):
    # A rounded rectangle in the XZ plane retains full corner radii on shallow trim.
    x, y, z = center
    outline = []
    for a, (cx, cz) in enumerate(
        [
            (w / 2 - r, h / 2 - r),
            (-w / 2 + r, h / 2 - r),
            (-w / 2 + r, -h / 2 + r),
            (w / 2 - r, -h / 2 + r),
        ]
    ):
        for k in range(7):
            ang = (a + k / 6) * pi / 2
            outline.append((cx + r * cos(ang), cz + r * sin(ang)))
    n = len(outline)
    verts = [(x + dx, y + dy, z + dz) for dy in [-d / 2, d / 2] for dx, dz in outline]
    faces = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [
        (i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)
    ]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    bevel(o, min(0.014, d / 4))
    return finish(o, name, m, group)


def matrix(group, z, y, w, h, cols, rows, lights):
    for on, m in [(False, pixel), (True, lit)]:
        verts = []
        faces = []
        dx = w / cols
        dz = h / rows
        for j in range(rows):
            for i in range(cols):
                if bool(lights(i, j)) != on:
                    continue
                x = (i - (cols - 1) / 2) * dx
                zz = z + ((rows - 1) / 2 - j) * dz
                off = len(verts)
                for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
                    verts.append((x + a * dx * 0.37, y, zz + b * dz * 0.37))
                faces.append(tuple(range(off, off + 4)))
        me = bpy.data.meshes.new("Diodes")
        me.from_pydata(verts, [], faces)
        me.update()
        o = bpy.data.objects.new("Diodes", me)
        bpy.context.collection.objects.link(o)
        finish(o, "Phosphor matrix", m, group)


def tube(name, pts, r, m, parent=None, poly=False):
    cv = bpy.data.curves.new(name, "CURVE")
    cv.dimensions = "3D"
    cv.resolution_u = 16
    cv.bevel_depth = r
    cv.bevel_resolution = 3
    s = cv.splines.new("POLY" if poly else "BEZIER")
    if poly:
        s.points.add(len(pts) - 1)
        for bp, p in zip(s.points, pts):
            bp.co = (*p, 1)
    else:
        s.bezier_points.add(len(pts) - 1)
        for bp, p in zip(s.bezier_points, pts):
            bp.co = p
            bp.handle_left_type = bp.handle_right_type = "AUTO"
    o = bpy.data.objects.new(name, cv)
    bpy.context.collection.objects.link(o)
    return finish(o, name, m, parent)


big = parent("Main terminal", (-1.05, 0.38, 0), -10)
# Foot, riser, plinth and recessed keybed.
box("Isolation foot", (0, -0.01, 0.095), (1.91, 1.50, 0.16), dark, 0.07, big)
box("Flared console", (0, -0.12, 0.285), (2.35, 1.86, 0.37), ivory, 0.14, big)
box("Console seam", (0, -0.13, 0.43), (2.17, 1.72, 0.07), edge, 0.03, big)
box("Monitor riser", (0, 0.12, 0.56), (1.60, 1.20, 0.31), seam, 0.10, big)
box("Display housing", (0, 0.07, 1.46), (2.51, 1.62, 1.70), ivory, 0.22, big)
plate("Bezel gasket", (0, -0.731, 1.53), 2.25, 1.37, 0.1, 0.23, edge, big)
plate("Inner bevel", (0, -0.778, 1.56), 2.05, 1.16, 0.085, 0.17, dark, big)
plate("Smoked CRT", (0, -0.823, 1.56), 1.87, 0.99, 0.04, 0.14, glass, big)
matrix(
    big,
    1.56,
    -0.846,
    1.60,
    0.75,
    31,
    15,
    lambda i, j: (
        (i in (8, 9, 10, 20, 21, 22) and 3 <= j <= 7)
        or ((10 <= i <= 12 or 18 <= i <= 20) and j == 10)
        or (13 <= i <= 17 and j == 11)
    ),
)
label("SP / MAIN", (-0.90, -0.759, 0.745), 0.088, seam, big)
cyl("Power indicator", (0.92, -0.755, 0.77), 0.035, 0.023, lit, big, "Y")
for i in range(9):
    box(
        "Side cooling louvre",
        (1.25, 0.55 - i * 0.104, 1.72),
        (0.025, 0.038, 0.60),
        seam,
        0.015,
        big,
    )
for i in range(4):
    box("Top exhaust", (0.25 + i * 0.152, 0.42, 2.313), (0.058, 0.45, 0.015), edge, 0.006, big)
for i in range(6):
    box(
        "Tactile console key",
        (-0.74 + i * 0.235, -0.868, 0.475),
        (0.185, 0.203, 0.084),
        bone if i < 5 else amber,
        0.025,
        big,
    )
box("Power rocker", (0.81, -0.88, 0.473), (0.25, 0.16, 0.065), fern, 0.02, big)
for yy in (-0.51, 0.66):
    cyl("Side fastener", (1.249, yy, 1.01), 0.052, 0.022, chrome, big, "X")
    box("Screw slot", (1.262, yy, 1.01), (0.008, 0.062, 0.008), seam, 0.002, big)
cyl("Aerial socket", (-0.82, 0.42, 2.33), 0.149, 0.102, dark, big)
cyl("Aerial stem", (-0.82, 0.42, 2.63), 0.041, 0.55, chrome, big)
cyl("Aerial ferrule", (-0.82, 0.42, 2.90), 0.064, 0.10, fern, big)
small = parent("Helper terminal", (1.57, -0.45, 0), 12)
for x in (-0.46, 0.46):
    box("Helper skid", (x, 0.0, 0.102), (0.31, 0.95, 0.18), dark, 0.075, small)
box("Helper lower pan", (0, 0, 0.26), (1.56, 1.14, 0.28), forest, 0.105, small)
box("Housing seam", (0, 0, 0.367), (1.55, 1.14, 0.072), dark, 0.032, small)
box("Helper case", (0, 0, 0.88), (1.59, 1.18, 1.06), fern, 0.145, small)
plate("Helper screen seal", (0, -0.576, 0.94), 1.36, 0.73, 0.075, 0.13, forest, small)
plate("Helper display", (0, -0.619, 0.94), 1.23, 0.60, 0.043, 0.105, glass, small)
matrix(
    small,
    0.94,
    -0.643,
    1.06,
    0.415,
    21,
    9,
    lambda i, j: (
        (i in (4, 5) and j in (2, 6))
        or (i in (6, 7) and j in (3, 5))
        or (i in (8, 9) and j == 4)
        or (12 <= i <= 16 and j == 6)
    ),
)
label("SP / HELPER", (-0.58, -0.598, 0.51), 0.075, bone, small)
for i in range(3):
    cyl(
        "Helper status LED",
        (0.37 + i * 0.09, -0.588, 0.526),
        0.021,
        0.025,
        lit if i == 0 else mint,
        small,
        "Y",
    )
cyl("Selector socket", (0.47, 0.12, 1.42), 0.16, 0.04, forest, small)
cyl("Amber selector", (0.47, 0.12, 1.49), 0.134, 0.13, amber, small)
box("Selector indicator", (0.47, 0.07, 1.56), (0.025, 0.11, 0.008), dark, 0.003, small)
for i in range(5):
    box(
        "Helper grille",
        (-0.48 + i * 0.103, 0.12, 1.410),
        (0.043, 0.43, 0.012),
        forest,
        0.005,
        small,
    )
for i in range(6):
    box("Rear vents", (-0.49 + i * 0.18, 0.585, 0.82), (0.066, 0.033, 0.30), forest, 0.015, small)
# A physical patch cord runs out of the main port, coils in front and returns to the helper.
cyl("Patch jack", (-0.92, -1.047, 0.28), 0.092, 0.115, dark, big, "Y")
bpy.context.view_layer.update()
a = big.matrix_world @ Vector((-0.92, -1.12, 0.28))
b = small.matrix_world @ Vector((-0.77, -0.19, 0.35))
p = (-1.18, -1.89, 0.192)
q = (0.35, -1.89, 0.192)
tube(
    "Main patch lead",
    [a, (-1.96, -0.98, 0.16), (-2.03, -1.62, 0.073), (-1.65, -1.89, 0.088), p],
    0.046,
    wire,
)
coil = [
    (
        p[0] + (q[0] - p[0]) * t / 240,
        -1.89 - 0.114 * sin(16 * pi * t / 240),
        0.192 + 0.114 * (cos(16 * pi * t / 240) - 1),
    )
    for t in range(241)
]
# Keep the underside just above the floor.
coil = [(x, y, z + 0.09) for x, y, z in coil]
tube("Signal coil", coil, 0.045, wire, poly=True)
tube("Coil strain relief", [p, (-1.16, -1.89, 0.24), coil[0]], 0.045, wire)
tube(
    "Return lead",
    [coil[-1], (0.56, -1.80, 0.11), (0.65, -1.37, 0.078), (0.56, -0.90, 0.14), b],
    0.045,
    wire,
)
cyl("Helper patch jack", (-0.8, -0.19, 0.35), 0.079, 0.11, dark, small, "X")
if not portraits_only:
    # Consolidate by material to keep draw calls and asset size low on mobile.
    bpy.ops.object.select_all(action="DESELECT")
    objects = [o for o in bpy.context.scene.objects if o.type in ("MESH", "CURVE", "FONT")]
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.convert(target="MESH")
    objects = list(bpy.context.selected_objects)
    for m in list(bpy.data.materials):
        batch = [
            o
            for o in objects
            if bpy.data.objects.get(o.name) and o.data.materials and o.data.materials[0] == m
        ]
        if not batch:
            continue
        for o in batch:
            mw = o.matrix_world.copy()
            o.parent = None
            o.matrix_world = mw
        bpy.ops.object.select_all(action="DESELECT")
        for o in batch:
            o.select_set(True)
        bpy.context.view_layer.objects.active = batch[0]
        # Reset the per-material list after joining because Blender invalidates joined object handles.
        bpy.ops.object.join()
        batch[0].name = m.name
        objects = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    bpy.ops.export_scene.gltf(
        filepath=str(dest / "terminals.glb"),
        export_format="GLB",
        export_animations=False,
        export_texcoords=False,
        export_cameras=False,
        export_lights=False,
    )
sc = bpy.context.scene
world = bpy.data.worlds.new("Softbox studio")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.68, 0.74, 0.68, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.52


def aim(o, t):
    o.rotation_euler = (Vector(t) - o.location).to_track_quat("-Z", "Y").to_euler()


def light(n, p, energy, size, color):
    bpy.ops.object.light_add(type="AREA", location=p)
    o = bpy.context.object
    o.name = n
    o.data.energy = energy
    o.data.shape = "DISK"
    o.data.size = size
    o.data.color = color
    aim(o, (0, 0, 1))


light("Daylight softbox", (-4, -5, 7), 610, 5.0, (1, 0.94, 0.83))
light("Front bounce", (3.6, -3.5, 5), 295, 4, (0.82, 0.92, 1))
light("Rim", (2, 4, 6), 610, 3, (1, 1, 0.88))
bpy.ops.mesh.primitive_plane_add(size=200)
ground = bpy.context.object
ground.is_shadow_catcher = True
bpy.ops.object.camera_add(location=(5.1, -12, 6.6))
cam = bpy.context.object
aim(cam, (-0.03, -0.10, 1.37))
cam.data.type = "ORTHO"
cam.data.ortho_scale = 6.80
sc.camera = cam
sc.render.engine = "CYCLES"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.cycles.samples = 44
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
sc.render.film_transparent = True
sc.render.resolution_x = 1250
sc.render.resolution_y = 810
sc.render.resolution_percentage = 100
sc.render.image_settings.color_mode = "RGBA"
sc.render.filepath = str(dest / "terminals.webp")
sc.render.image_settings.file_format = "WEBP"
sc.render.image_settings.quality = 88
if portraits_only:
    ground.hide_render = True
    sc.render.resolution_x = sc.render.resolution_y = 896
    sc.cycles.samples = 48
    for name, group, height, scale in [("main", big, 1.42, 3.53), ("helper", small, 0.69, 2.14)]:
        for obj in sc.objects:
            if obj.type in ("MESH", "CURVE", "FONT") and obj != ground:
                obj.hide_render = obj.parent != group
        target = group.location + Vector((0, 0, height))
        cam.location = target + Vector((2.4, -11, 3.8))
        aim(cam, target)
        cam.data.ortho_scale = scale
        sc.render.filepath = str(dest / f"{name}.webp")
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(write_still=True)
