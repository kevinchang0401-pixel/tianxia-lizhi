"""把臉部位置（face.json）與去背圖清單寫成 data/v7_face.json。用法：face_data.py <face.json>"""
import json, os, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'art2')
faces = json.load(open(sys.argv[1]))
out = {}
for k, v in faces.items():
    w, h = Image.open(os.path.join(ROOT, k)).size
    out[k] = v + [round(w / h, 3)]
cut = []
base = os.path.join(ROOT, 'cut')
for d, _, fs in os.walk(base):
    cut += [os.path.relpath(os.path.join(d, f), base) for f in fs]
json.dump({'f': out, 'c': sorted(cut)}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'v7_face.json'), 'w'), separators=(',', ':'))
print(len(out), len(cut))
