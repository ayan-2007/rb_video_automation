"""
Blender 5.3 Headless Sculpted Blocky Character Generator & GLB Exporter.
Run via: D:\blender.exe -b -P blender/generate_characters.py -- --spec cache/characters.json --out public/models

Sculpts studio-quality toy characters matching the smooth rounded aesthetic of
the reference frames:
  - Smooth vertical-cylinder rounded toy head (32-segment beveled cylinder!)
  - Curved cylindrical-wrap front face surface (faceQuad) with exact 0..1 UVs
    so runtime phoneme lip-sync swaps all 12 crisp expressions with zero seams!
  - Smoothly beveled torso, sleeves, hands, trousers, sculpted sneakers + soles
  - Sculpted headwear (ribbed beanie + pom, top hat + ribbon, curved cap,
    hair bun, bob, spikes, chef toque, glowing Architect hood) & accessories
  - Exact named pivot hierarchy:
      root -> torso -> [head, leftArm, rightArm], leftLeg, rightLeg
"""

import json
import math
import os
import sys

try:
    import bpy
    import bmesh
except ImportError:
    bpy = None


def hex_to_rgba(hex_str: str):
    h = hex_str.lstrip("#")
    r = int(h[0:2], 16) / 255.0
    g = int(h[2:4], 16) / 255.0
    b = int(h[4:6], 16) / 255.0
    def to_lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (to_lin(r), to_lin(g), to_lin(b), 1.0)


def set_smooth_shading(mesh):
    for poly in mesh.polygons:
        poly.use_smooth = True


def set_crisp_bevel_shading(mesh, area_threshold: float = 0.045):
    """
    Studio toy shading: keeps large flat box faces razor-crisp (no pillowy normal
    bleeding!) while smoothly shading rounded bevel edges and curved surfaces.
    """
    for poly in mesh.polygons:
        poly.use_smooth = poly.area < area_threshold


def make_pbr_material(name: str, color_hex: str, roughness: float = 0.58, metallic: float = 0.04, emission_hex: str = None, emission_strength: float = 0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_to_rgba(color_hex)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission_hex and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = hex_to_rgba(emission_hex)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def create_beveled_box(name: str, dims, center_offset, parent, material, bevel_width=0.045, segments=3):
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent

    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x = v.co.x * dims[0] + center_offset[0]
        v.co.y = v.co.y * dims[1] + center_offset[1]
        v.co.z = v.co.z * dims[2] + center_offset[2]
    bmesh.ops.bevel(
        bm,
        geom=list(bm.edges),
        offset=bevel_width,
        segments=segments,
        affect="EDGES",
        clamp_overlap=True,
    )
    bm.to_mesh(mesh)
    bm.free()
    set_crisp_bevel_shading(mesh, area_threshold=max(0.015, min(dims[0], dims[1], dims[2]) * 0.14))
    obj.data.materials.append(material)
    return obj


def create_rounded_toy_head(name: str, radius: float, height: float, center_z: float, parent, material):
    """Sculpts a classic smooth vertical-cylinder rounded toy head (matches ref-10 / ref-13!)."""
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent

    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=32,
        radius1=radius,
        radius2=radius,
        depth=height,
    )
    # Bevel top and bottom rim edges generously for classic toy head silhouette
    rim_edges = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 0.001]
    bmesh.ops.bevel(
        bm,
        geom=rim_edges,
        offset=0.105,
        segments=5,
        affect="EDGES",
        clamp_overlap=True,
    )
    for v in bm.verts:
        v.co.z += center_z
    bm.to_mesh(mesh)
    bm.free()
    # Keep cylinder wall & bevels silky smooth; flat top/bottom caps crisp!
    for poly in mesh.polygons:
        poly.use_smooth = abs(poly.normal.z) < 0.96
    obj.data.materials.append(material)
    return obj


def create_curved_face_wrap(name: str, radius: float, height: float, center_z: float, arc_rad: float, parent, material):
    """
    Creates a smooth curved cylindrical patch hugging the front (-Y in Blender -> +Z in glTF)
    of the rounded toy head with clean 0..1 UVs for live phoneme sprite-atlas lip-sync!
    """
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent

    segs_u = 16
    verts = []
    faces = []
    uvs_per_vert = []

    z_bot = center_z - height * 0.5
    z_top = center_z + height * 0.5

    for i in range(segs_u + 1):
        u = i / segs_u
        # Angle sweeps from left (-X) to right (+X) across the front (-Y)
        ang = -arc_rad * 0.5 + u * arc_rad
        x = math.sin(ang) * radius
        y = -math.cos(ang) * radius
        verts.append((x, y, z_bot))
        verts.append((x, y, z_top))
        uvs_per_vert.append((u, 0.0))
        uvs_per_vert.append((u, 1.0))

    for i in range(segs_u):
        v0 = i * 2
        v1 = (i + 1) * 2
        v2 = (i + 1) * 2 + 1
        v3 = i * 2 + 1
        faces.append((v0, v1, v2, v3))

    mesh.from_pydata(verts, [], faces)
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            v_idx = mesh.loops[loop_idx].vertex_index
            uv_layer.data[loop_idx].uv = uvs_per_vert[v_idx]

    set_smooth_shading(mesh)
    mesh.update()
    obj.data.materials.append(material)
    return obj


def create_uv_quad(name: str, width: float, height: float, center_pos, parent, material):
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent

    hw, hh = width * 0.5, height * 0.5
    cx, cy, cz = center_pos
    verts = [
        (cx - hw, cy, cz - hh),
        (cx + hw, cy, cz - hh),
        (cx + hw, cy, cz + hh),
        (cx - hw, cy, cz + hh),
    ]
    mesh.from_pydata(verts, [], [(0, 1, 2, 3)])
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for idx, uv in enumerate([(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]):
        uv_layer.data[idx].uv = uv
    mesh.update()
    obj.data.materials.append(material)
    return obj


def create_cylinder(name: str, radius_top, radius_bot, depth, location, parent, material, segs=22, rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = location
    obj.rotation_euler = rot

    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=radius_bot,
        radius2=radius_top,
        depth=depth,
    )
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = abs(poly.normal.z) < 0.96
    obj.data.materials.append(material)
    return obj


def create_sphere(name: str, radius, location, parent, material, scale=(1, 1, 1)):
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = location
    obj.scale = scale

    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=radius)
    bm.to_mesh(mesh)
    bm.free()
    set_smooth_shading(mesh)
    obj.data.materials.append(material)
    return obj


def create_pivot(name: str, location, parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    if parent:
        obj.parent = parent
    return obj


def build_character_glb(char_spec: dict, out_dir: str):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    app = char_spec["appearance"]
    char_id = char_spec["id"]

    mat_skin = make_pbr_material("Skin", "#141722" if app["accessory"] == "gold_visor" else app["skinColor"], 0.56)
    mat_face = make_pbr_material("FaceMat", app["skinColor"], 0.52)
    mat_shirt = make_pbr_material("Shirt", app["shirtColor"], 0.66)
    mat_shirt_front = make_pbr_material("ShirtFrontMat", app["shirtColor"], 0.64)
    sleeve_hex = app["accentColor"] if app["outfitPattern"] == "varsity" else app["shirtColor"]
    mat_sleeve = make_pbr_material("Sleeve", sleeve_hex, 0.66)
    mat_accent = make_pbr_material("Accent", app["accentColor"], 0.58)
    mat_pants = make_pbr_material("Pants", app["pantsColor"], 0.70)
    mat_shoe = make_pbr_material("Shoe", app["shoeColor"], 0.50)
    mat_sole = make_pbr_material("Sole", "#F0F3F8", 0.68)
    mat_hair = make_pbr_material("Hair", app["hairColor"], 0.58)
    mat_dark = make_pbr_material("DarkMetal", "#1A1E28", 0.30, 0.35)
    mat_must = make_pbr_material("Mustache", "#5C4435", 0.72)
    mat_gold = make_pbr_material("Gold", app["accentColor"], 0.32, 0.45, app["accentColor"], 0.7)

    root = create_pivot(f"{char_id}_root", (0, 0, 0))

    # TORSO PIVOT (y=1.22 in glTF)
    torso = create_pivot("torso", (0, 0, 1.22), root)
    create_beveled_box("torsoMesh", (0.84, 0.44, 0.84), (0, 0, 0), torso, mat_shirt, 0.055, 3)
    create_uv_quad("torsoFront", 0.69, 0.69, (0, -0.222, 0), torso, mat_shirt_front)

    # Torso Accessories
    if app["accessory"] == "backpack":
        mat_bp = make_pbr_material("Backpack", "#D95D39", 0.65)
        create_beveled_box("backpackMain", (0.58, 0.24, 0.60), (0, 0.32, 0.02), torso, mat_bp, 0.05, 3)
        create_beveled_box("backpackPocket", (0.42, 0.09, 0.24), (0, 0.44, -0.14), torso, mat_accent, 0.03, 2)
    elif app["accessory"] == "bowtie":
        create_beveled_box("bowL", (0.14, 0.06, 0.09), (-0.08, -0.25, 0.34), torso, mat_accent, 0.015, 2)
        create_beveled_box("bowR", (0.14, 0.06, 0.09), (0.08, -0.25, 0.34), torso, mat_accent, 0.015, 2)
        create_beveled_box("bowC", (0.07, 0.08, 0.07), (0, -0.26, 0.34), torso, mat_dark, 0.015, 2)

    # HEAD PIVOT — SMOOTH CYLINDRICAL ROUNDED TOY HEAD!
    head = create_pivot("head", (0, 0, 0.43), torso)
    create_cylinder("neck", 0.135, 0.145, 0.10, (0, 0, 0.02), head, mat_skin, 18)
    create_rounded_toy_head("headMesh", 0.29, 0.54, 0.29, head, mat_skin)
    # Curved cylindrical face wrap hugging the front of the rounded head!
    create_curved_face_wrap("faceQuad", 0.294, 0.43, 0.30, 1.62, head, mat_face)

    # Sculpted Headwear / Hair
    hs = app["hairStyle"]
    if hs == "beanie":
        create_cylinder("beanieBrim", 0.315, 0.315, 0.15, (0, 0, 0.54), head, mat_hair, 28)
        create_sphere("beanieCrown", 0.30, (0, 0, 0.61), head, mat_hair, (1.0, 1.0, 0.82))
        create_sphere("beaniePom", 0.095, (0, 0, 0.87), head, mat_accent)
    elif hs == "tophat":
        create_cylinder("hatBrim", 0.45, 0.45, 0.055, (0, 0, 0.59), head, mat_hair, 28)
        create_cylinder("hatBody", 0.29, 0.255, 0.48, (0, 0, 0.85), head, mat_hair, 28)
        create_cylinder("hatBand", 0.268, 0.268, 0.09, (0, 0, 0.67), head, mat_accent, 28)
    elif hs in ("cap", "backward_cap"):
        create_sphere("capDome", 0.31, (0, 0, 0.54), head, mat_hair, (1.0, 1.0, 0.78))
        visor_y = -0.27 if hs == "cap" else 0.27
        create_beveled_box("capVisor", (0.48, 0.26, 0.055), (0, visor_y, 0.53), head, mat_hair, 0.022, 3)
    elif hs == "bun":
        create_sphere("hairCap", 0.305, (0, 0.01, 0.55), head, mat_hair, (1.0, 1.0, 0.65))
        create_sphere("hairBun", 0.18, (0, 0.26, 0.66), head, mat_hair)
    elif hs == "bob":
        create_sphere("bobTop", 0.315, (0, 0.02, 0.54), head, mat_hair, (1.0, 1.0, 0.72))
        create_beveled_box("bobL", (0.11, 0.44, 0.42), (-0.28, 0.04, 0.32), head, mat_hair, 0.04, 3)
        create_beveled_box("bobR", (0.11, 0.44, 0.42), (0.28, 0.04, 0.32), head, mat_hair, 0.04, 3)
        create_beveled_box("bobBack", (0.56, 0.14, 0.42), (0, 0.27, 0.32), head, mat_hair, 0.04, 3)
    elif hs == "spiky":
        create_sphere("spikeBase", 0.305, (0, 0, 0.55), head, mat_hair, (1.0, 1.0, 0.62))
        for sx in (-0.17, 0.0, 0.17):
            create_cylinder(f"spike_{sx}", 0.015, 0.115, 0.28, (sx, -0.04, 0.73), head, mat_hair, 8)
    elif hs == "chef_hat":
        create_cylinder("chefBand", 0.295, 0.275, 0.20, (0, 0, 0.61), head, mat_hair, 24)
        create_sphere("chefPuffC", 0.32, (0, 0, 0.83), head, mat_hair)
        create_sphere("chefPuffL", 0.21, (-0.16, -0.08, 0.81), head, mat_hair)
        create_sphere("chefPuffR", 0.21, (0.16, -0.08, 0.81), head, mat_hair)
    elif hs == "hood":
        create_beveled_box("hoodTop", (0.70, 0.68, 0.16), (0, 0.02, 0.60), head, mat_hair, 0.05, 3)
        create_beveled_box("hoodL", (0.11, 0.66, 0.58), (-0.32, 0.02, 0.34), head, mat_hair, 0.04, 3)
        create_beveled_box("hoodR", (0.11, 0.66, 0.58), (0.32, 0.02, 0.34), head, mat_hair, 0.04, 3)
        create_beveled_box("hoodBack", (0.68, 0.13, 0.58), (0, 0.31, 0.34), head, mat_hair, 0.04, 3)
        create_beveled_box("hoodTrim", (0.66, 0.05, 0.05), (0, -0.32, 0.58), head, mat_gold, 0.015, 2)

    # Face Accessories (-Y is front!)
    acc = app["accessory"]
    if acc == "glasses":
        # Open hollow wireframe rims so expressive eyes stay 100% visible!
        for side_idx, gx in enumerate((-0.115, 0.115)):
            create_beveled_box(f"glT_{side_idx}", (0.17, 0.025, 0.022), (gx, -0.305, 0.395), head, mat_dark, 0.005, 1)
            create_beveled_box(f"glB_{side_idx}", (0.17, 0.025, 0.022), (gx, -0.305, 0.275), head, mat_dark, 0.005, 1)
            create_beveled_box(f"glL_{side_idx}", (0.022, 0.025, 0.14), (gx - 0.075, -0.305, 0.335), head, mat_dark, 0.005, 1)
            create_beveled_box(f"glR_{side_idx}", (0.022, 0.025, 0.14), (gx + 0.075, -0.305, 0.335), head, mat_dark, 0.005, 1)
        create_beveled_box("glBridge", (0.08, 0.025, 0.022), (0, -0.305, 0.35), head, mat_dark, 0.005, 1)
    if acc in ("shades", "shades_mustache"):
        create_beveled_box("shL", (0.20, 0.05, 0.14), (-0.115, -0.305, 0.355), head, mat_dark, 0.022, 3)
        create_beveled_box("shR", (0.20, 0.05, 0.14), (0.115, -0.305, 0.355), head, mat_dark, 0.022, 3)
        create_beveled_box("shB", (0.09, 0.04, 0.035), (0, -0.305, 0.385), head, mat_dark, 0.01, 2)
    if acc in ("mustache", "shades_mustache"):
        create_beveled_box("muL", (0.16, 0.06, 0.075), (-0.08, -0.31, 0.24), head, mat_must, 0.025, 3)
        create_beveled_box("muR", (0.16, 0.06, 0.075), (0.08, -0.31, 0.24), head, mat_must, 0.025, 3)
    if acc == "headphones":
        mat_hp = make_pbr_material("HeadphonesRed", "#E63946", 0.42)
        create_beveled_box("hpL", (0.11, 0.22, 0.22), (-0.33, 0, 0.34), head, mat_hp, 0.035, 3)
        create_beveled_box("hpR", (0.11, 0.22, 0.22), (0.33, 0, 0.34), head, mat_hp, 0.035, 3)
        create_beveled_box("hpBand", (0.68, 0.09, 0.07), (0, 0, 0.62), head, mat_dark, 0.025, 2)

    # ARMS (pivoted at shoulder z = 0.34 relative to torso)
    left_arm = create_pivot("leftArm", (-0.60, 0, 0.34), torso)
    create_beveled_box("leftSleeve", (0.32, 0.32, 0.56), (0, 0, -0.24), left_arm, mat_sleeve, 0.045, 3)
    create_beveled_box("leftHand", (0.29, 0.29, 0.24), (0, 0, -0.62), left_arm, mat_skin, 0.055, 3)

    right_arm = create_pivot("rightArm", (0.60, 0, 0.34), torso)
    create_beveled_box("rightSleeve", (0.32, 0.32, 0.56), (0, 0, -0.24), right_arm, mat_sleeve, 0.045, 3)
    create_beveled_box("rightHand", (0.29, 0.29, 0.24), (0, 0, -0.62), right_arm, mat_skin, 0.055, 3)

    # LEGS (pivoted at hip z = 0.80 -> soles rest cleanly at z = 0.0!)
    left_leg = create_pivot("leftLeg", (-0.21, 0, 0.80), root)
    create_beveled_box("leftPant", (0.37, 0.39, 0.62), (0, 0, -0.31), left_leg, mat_pants, 0.04, 3)
    create_beveled_box("leftShoe", (0.38, 0.46, 0.14), (0, -0.03, -0.69), left_leg, mat_shoe, 0.04, 3)
    create_beveled_box("leftSole", (0.39, 0.47, 0.04), (0, -0.03, -0.78), left_leg, mat_sole, 0.012, 2)

    right_leg = create_pivot("rightLeg", (0.21, 0, 0.80), root)
    create_beveled_box("rightPant", (0.37, 0.39, 0.62), (0, 0, -0.31), right_leg, mat_pants, 0.04, 3)
    create_beveled_box("rightShoe", (0.38, 0.46, 0.14), (0, -0.03, -0.69), right_leg, mat_shoe, 0.04, 3)
    create_beveled_box("rightSole", (0.39, 0.47, 0.04), (0, -0.03, -0.78), right_leg, mat_sole, 0.012, 2)

    os.makedirs(out_dir, exist_ok=True)
    glb_path = os.path.join(out_dir, f"{char_id}.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_materials="EXPORT",
        export_yup=True,
    )
    print(f"[blender-5.3] Exported sculpted GLB -> {glb_path}")


def main():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = argv[1:]

    spec_path = "cache/characters.json"
    out_dir = "public/models"

    for i, a in enumerate(argv):
        if a == "--spec" and i + 1 < len(argv):
            spec_path = argv[i + 1]
        elif a == "--out" and i + 1 < len(argv):
            out_dir = argv[i + 1]

    with open(spec_path, "r", encoding="utf-8") as f:
        chars = json.load(f)

    if bpy is None:
        print("[blender] bpy unavailable.")
        return

    for c in chars:
        if c.get("appearance"):
            build_character_glb(c, out_dir)


if __name__ == "__main__":
    main()
