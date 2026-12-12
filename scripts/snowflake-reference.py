"""Generate fixtures from a read-only checkout. Usage: python -B scripts/snowflake-reference.py CHECKOUT
Requires the original project's NumPy/Pillow environment; writes only this port's fixtures.
"""
import sys, json, random, subprocess
from dataclasses import asdict
from pathlib import Path
sys.path.insert(0, sys.argv[1])
from snowflake.core.config import (MirrorConfig, ProceduralConfig, GrowthConfig, MIRROR_PARAMS, PROCEDURAL_PARAMS, GROWTH_PARAMS, MIRROR_PRESETS, PROCEDURAL_PRESETS, GROWTH_PRESETS, apply_preset)
from snowflake.rendering.colors import THEMES
from snowflake.modes.procedural import generate_snowflake
from snowflake.modes.cellular_automaton import ReiterGrowth
from snowflake.modes.mirror import MirrorDrawing
from snowflake.core.geometry import Vec2
out = Path(__file__).resolve().parents[1] / 'src/laboratory/snowflake/tests/reference.json'
source = subprocess.check_output(['git', '-C', sys.argv[1], 'rev-parse', 'HEAD'], text=True).strip()
def lines(g): return [{'points':[asdict(p) for p in l.points], 'width':l.width} for l in g]
rng=[]
for seed in [0,1,2026,48291,4294967295]:
 r=random.Random(seed);rng.append({'seed':seed,'values':[r.random() for _ in range(1000)]})
procedural=[]
for name in PROCEDURAL_PRESETS:
 c=apply_preset(ProceduralConfig(),PROCEDURAL_PRESETS,name);g=generate_snowflake(c)
 procedural.append({'name':name,'config':asdict(c),'baseArm':lines(g.base_arm),'segments':len(g.geometry),'truncated':g.truncated})
growth=[]
for c,steps in [(GrowthConfig(grid_radius=40),1),(GrowthConfig(grid_radius=40),300),(GrowthConfig(grid_radius=40,anisotropy=-.5,attachment=.01,supersaturation=.35),150),(GrowthConfig(grid_radius=40,supersaturation=.9,attachment=0),10000)]:
 g=ReiterGrowth(c);g.step(steps)
 growth.append({'config':asdict(c),'steps':g.step_count,'mass':g.s.ravel().tolist(),'frozen':g.frozen.ravel().astype(int).tolist(),'freezeStep':g.freeze_step.ravel().tolist(),'reachedBoundary':g.reached_boundary})
m=MirrorDrawing();m.begin_stroke(Vec2(.5,-.2));m.extend_stroke(Vec2(.6,-.3));m.end_stroke()
out.write_text(json.dumps({'sourceCommit':source,'rng':rng,'procedural':procedural,'growth':growth,'mirror':lines(m.strokes)},separators=(',',':'))+'\n')
print('Wrote pinned Python reference fixtures')

module=out.parents[1]
configs={}
for mode,cls,params,presets in [('draw',MirrorConfig,MIRROR_PARAMS,MIRROR_PRESETS),('procedural',ProceduralConfig,PROCEDURAL_PARAMS,PROCEDURAL_PRESETS),('growth',GrowthConfig,GROWTH_PARAMS,GROWTH_PRESETS)]:
 configs[mode]={'defaults':asdict(cls()),'params':[asdict(p) for p in params],'presets':presets}
(module/'engine/source-config.json').write_text(json.dumps(configs,indent=2)+'\n')
(module/'rendering/themes.json').write_text(json.dumps({k:asdict(v) for k,v in THEMES.items()},indent=2)+'\n')
