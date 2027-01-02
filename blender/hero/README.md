# Hero character (Blender, fully procedural)

```bash
uv venv --python 3.13 venv && uv pip install --python venv/bin/python bpy scikit-image scipy
venv/bin/python blender/hero/build.py hero.blend                          # build the model (~40 s)
venv/bin/python blender/hero/render.py hero.blend out.png front 720 1440 80 --expr=smile
```

- `shapes.py`: body, face, clothes and shoes as distance fields (centimetres)
- `build.py`: meshes, materials, hair and beard strands
- `face.py`: expressions `neutral`, `smile`, `shock`, `think`
- `render.py`: studio renders. Views: front side back q face faceq faces expr bust shirt hand eye shoe. `--turn=0,72,72` renders a turntable.

Not rigged yet: there is no skeleton, and expressions are applied at render time.

## Motorcycle short

`ride.py` poses the hero on a procedural motorcycle and renders three 5 s shots: side tracking, front close-up, stop and side stand.
`ride_audio.py` synthesises the engine, effects and music.

```bash
python blender/hero/ride.py hero.blend frames 1 0 120 1 720 1280 10   # shot, first, last, step, width, height, samples
python blender/hero/ride_audio.py ride.wav
```
