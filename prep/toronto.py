"""Toronto: City of Toronto Open Data, Open Government Licence - Toronto.   python toronto.py <folder with the files> <out> [name ...]"""
import json, re, sys, time
from pathlib import Path

import geopandas as gpd
import numpy as np
import shapely
from shapely import affinity

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cut import Sheet, outline, slug, turn_of

SRC, OUT, ONLY = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:]
FLAT = 32617                                     # UTM 17N: metres
WAYS = {'motor': ['Expressway', 'Expressway Ramp'], 'big': ['Major Arterial', 'Major Arterial Ramp'],
        'mid': ['Minor Arterial', 'Minor Arterial Ramp', 'Collector', 'Collector Ramp'],
        'small': ['Local', 'Access Road', 'Other', 'Other Ramp', 'Busway', 'Pending'], 'lane': ['Laneway'],
        'path': ['Trail', 'Walkway'], 'rail': ['Major Railway', 'Minor Railway'], 'creek': ['Creek/Tributary', 'River']}
GRID = sum((WAYS[k] for k in ('big', 'mid', 'small', 'lane')), [])
STEPS = [8, 14, 25, 50, 100]                      # the same as in src/file.js
NOT_GREEN = ['Building Grounds', 'Traffic Island', 'Boulevard', 'Cul de Sac', 'OTHER_ROAD']

t = time.time()
hoods = gpd.read_file(SRC / 'hoods/hoods.geojson').to_crs(FLAT)
streets = gpd.read_file(SRC / 'streets/streets.gpkg', columns=['FEATURE_CODE_DESC']).to_crs(FLAT)
green = gpd.read_file(SRC / 'green/green.gpkg', columns=['AREA_CLASS']).to_crs(FLAT)
water = gpd.read_file(SRC / 'water/water.gpkg', columns=['SUBTYPE_DESC']).to_crs(FLAT)
houses = gpd.read_file(f'zip://{SRC}/mass/mass25.zip', columns=['MAX_HEIGHT', 'AVG_HEIGHT']).to_crs(FLAT)
for d in (hoods, streets, green, water, houses):
    d['geometry'] = shapely.force_2d(d.geometry.values)
for d in (hoods, green, water, houses):
    d['geometry'] = shapely.make_valid(d.geometry.values)
# The highest point is missing for most new buildings, and a mast or a crane can make it far too high. Then the average counts.
top, mean = houses.MAX_HEIGHT.fillna(0), houses.AVG_HEIGHT.fillna(0)
houses['high'] = top.where((top > 0) & (top <= 1.6 * mean + 8), mean).clip(lower=0)
print('read', round(time.time() - t), 's', len(houses), 'buildings')
city_turn, share = turn_of(streets[streets.FEATURE_CODE_DESC.isin(GRID)].geometry.values)
print('the city turns by', city_turn, 'and', share, 'of its streets follow')
OUT.mkdir(parents=True, exist_ok=True)
whole = affinity.rotate(shapely.unary_union(hoods.geometry.values), city_turn, origin=(0, 0)).bounds
middle = hoods.geometry.representative_point().to_crs(4326)
sums, places = [0, 0], []
for i, h in hoods.iterrows():
    name = re.sub(r'\bSt\.(?=[A-Z])', 'St. ', h.AREA_NAME)
    if ONLY and name not in ONLY:
        continue
    area = h.geometry
    near = lambda d, shape: d.iloc[d.sindex.query(shape, predicate='intersects')]
    own = near(streets, area)
    turn, follow = turn_of(own[own.FEATURE_CODE_DESC.isin(GRID)].geometry.values)
    s = Sheet(area, turn)
    s.areas('edge', [area], loose=2)
    s.areas('water', near(water, s.frame).geometry.values, loose=1.5)
    g = near(green, s.frame)
    s.areas('green', g[~g.AREA_CLASS.isin(NOT_GREEN)].geometry.values, loose=1.5)
    w = near(streets, s.frame)
    for k, codes in WAYS.items():
        s.lines(k, w[w.FEATURE_CODE_DESC.isin(codes)].geometry.values)
    b = near(houses, area)
    b = b[b.geometry.centroid.within(area)]
    s.houses('house', b.geometry.values, b.high.values)
    facts = {'name': name, 'at': [round(middle[i].y, 4), round(middle[i].x, 4)], 'houses': int(len(b)),
             'steps': np.histogram(b.high, [-1, *STEPS, 9999])[0].tolist(), 'km2': round(area.area / 1e6, 2)}
    raw, packed = s.save(OUT / f'{slug(name)}.bin', facts)
    sums[0] += raw; sums[1] += packed
    places.append({'file': slug(name), **facts, 'turn': turn, 'line': outline(area, city_turn, whole, 25)})
    if ONLY: print(name, facts, 'turn', turn, 'follow', follow, packed // 1024, 'KB', dict(s.layers))
places.sort(key=lambda p: p['name'])
(OUT / 'places.json').write_text(json.dumps({'high': round(1000 * (whole[3] - whole[1]) / (whole[2] - whole[0])), 'turn': city_turn, 'places': places}, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
size = [p.stat().st_size // 1024 for p in OUT.glob('*.bin')]
print(len(places), 'places', sums[0] // 1024, 'KB', sums[1] // 1024, 'KB packed, biggest', max(size), 'KB, places.json', (OUT / 'places.json').stat().st_size // 1024, 'KB', round(time.time() - t), 's')
print('not turned:', [p['name'] for p in places if not p['turn']])
print('fewest houses', sorted((p['houses'], p['name']) for p in places)[:3], 'most', sorted((-p['houses'], p['name']) for p in places)[:3])
