"""Convert the uploaded KeyShot OBJ to a compact, material-preserving GLB.

Usage: python3 scripts/convert_r8.py /path/to/r8.obj /path/to/r8.mtl
Only uses Python's standard library. OBJ uses negative, relative face indices;
resolve them against the number of vertices read at each individual face.
"""
import array
import json
import struct
import sys
from collections import OrderedDict
from pathlib import Path

obj_path, mtl_path = map(Path, sys.argv[1:3])
output = Path(sys.argv[3]) if len(sys.argv) > 3 else Path('public/models/r8/r8.glb')

colors = {}
name = None
for line in mtl_path.open(encoding='utf-8-sig'):
    if line.startswith('newmtl '):
        name = line[7:].strip()
    elif line.startswith('Kd ') and name:
        colors[name] = [float(n) for n in line.split()[1:4]]

positions = array.array('f')
normals = array.array('f')
uvs = array.array('f')
indices = OrderedDict()
vertex_count = 0
material = None
bounds_min = [float('inf')] * 3
bounds_max = [float('-inf')] * 3
for line in obj_path.open(encoding='utf-8-sig'):
    if line.startswith('v '):
        values = [float(n) * .001 for n in line.split()[1:4]]  # mm -> meters
        positions.extend(values)
        vertex_count += 1
        for i, value in enumerate(values):
            bounds_min[i] = min(bounds_min[i], value)
            bounds_max[i] = max(bounds_max[i], value)
    elif line.startswith('vn '):
        normals.extend(float(n) for n in line.split()[1:4])
    elif line.startswith('vt '):
        uvs.extend(float(n) for n in line.split()[1:3])
    elif line.startswith('usemtl '):
        material = line[7:].strip()
        indices.setdefault(material, array.array('I'))
    elif line.startswith('f '):
        face = line.split()[1:]
        if len(face) != 3:
            raise ValueError('Only triangulated faces are supported')
        for v in face:
            vi, ti, ni = (int(n) for n in v.split('/'))
            if vi != ti or vi != ni:
                raise ValueError('Vertex, UV and normal indexing differ; must split vertices')
            index = vi - 1 if vi > 0 else vertex_count + vi
            if not 0 <= index < vertex_count:
                raise ValueError(f'Invalid vertex index: {vi}')
            indices[material].append(index)

assert len(positions) == len(normals) and len(uvs) * 3 == len(positions) * 2
assert sum(len(v) for v in indices.values()) > 0

# Colors are taken from r8.mtl. KeyShot's export has no map_Kd entries; its
# separate texture archive does not describe mappings to the OBJ materials.
def material_config(name):
    base = colors.get(name, [.65, .65, .65])[:]
    lower = name.lower()
    metal, rough = .06, .75
    extra = {}
    if 'glass' in lower:
        base = [.53, .68, .79, .26]
        metal, rough = .06, .11
        extra['alphaMode'] = 'BLEND'
    elif 'tire' in lower or 'cloth' in lower or 'soft rough' in lower:
        metal, rough = 0, .95
        if 'tire' in lower: base = [.025, .026, .029]
    elif 'paint metallic' in lower or 'rims' in lower:
        metal, rough = .68, .27
    elif 'steel' in lower or 'alum' in lower or 'chrome' in lower:
        metal, rough = .82, .22
    elif 'paint gloss' in lower:
        metal, rough = .42, .19
    elif 'carbon' in lower:
        base = [.025, .027, .03]
        metal, rough = .18, .38
    elif 'matte black' in lower:
        base = [.035, .036, .039]
        metal, rough = .06, .86
    if 'emissive cool' in lower:
        extra['emissiveFactor'] = [.9, .94, 1]
    elif 'emissive warm' in lower:
        extra['emissiveFactor'] = [.75, .04, .025]
    return {'name': name, 'pbrMetallicRoughness': {
        'baseColorFactor': (base + [1])[:4], 'metallicFactor': metal,
        'roughnessFactor': rough}, 'doubleSided': True, **extra}

if sys.byteorder != 'little':
    positions.byteswap(); normals.byteswap(); uvs.byteswap()
    for i in indices.values(): i.byteswap()

buffer = bytearray()
views = []
def add_view(data, target):
    while len(buffer) % 4: buffer.append(0)
    offset = len(buffer)
    buffer.extend(data)
    views.append({'buffer': 0, 'byteOffset': offset, 'byteLength': len(data), 'target': target})
    return len(views) - 1

p_view = add_view(positions.tobytes(), 34962)
n_view = add_view(normals.tobytes(), 34962)
t_view = add_view(uvs.tobytes(), 34962)
accessors = [
    {'bufferView': p_view, 'componentType': 5126, 'count': vertex_count, 'type': 'VEC3', 'min': bounds_min, 'max': bounds_max},
    {'bufferView': n_view, 'componentType': 5126, 'count': vertex_count, 'type': 'VEC3'},
    {'bufferView': t_view, 'componentType': 5126, 'count': vertex_count, 'type': 'VEC2'},
]
primitives = []
for mat_index, (name, triangles) in enumerate(indices.items()):
    view = add_view(triangles.tobytes(), 34963)
    accessor = len(accessors)
    accessors.append({'bufferView': view, 'componentType': 5125, 'count': len(triangles), 'type': 'SCALAR',
                      'min': [min(triangles)], 'max': [max(triangles)]})
    primitives.append({'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2},
                       'indices': accessor, 'material': mat_index, 'mode': 4})

while len(buffer) % 4: buffer.append(0)
gltf = {
    'asset': {'version': '2.0', 'generator': 'PRIDE DRIVE OBJ to GLB converter'},
    'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': 'Audi R8', 'mesh': 0}],
    'meshes': [{'name': 'R8 / Original KeyShot geometry', 'primitives': primitives}],
    'materials': [material_config(n) for n in indices],
    'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(buffer)}]
}
json_data = json.dumps(gltf, separators=(',', ':')).encode('utf-8')
json_data += b' ' * ((-len(json_data)) % 4)
total = 12 + 8 + len(json_data) + 8 + len(buffer)
output.parent.mkdir(parents=True, exist_ok=True)
with output.open('wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, total))
    f.write(struct.pack('<I4s', len(json_data), b'JSON'))
    f.write(json_data)
    f.write(struct.pack('<I4s', len(buffer), b'BIN\x00'))
    f.write(buffer)
print(f'Created {output}: {vertex_count:,} original vertices, '
      f'{sum(len(i)//3 for i in indices.values()):,} triangles, '
      f'{len(primitives)} material groups, {total/1048576:.2f} MiB')
print('Bounds (meters):', list(zip(bounds_min, bounds_max)))
