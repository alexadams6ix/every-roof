"""Cuts a city into poster files, one for each neighbourhood.

A poster file is gzip over: uint32 length of the JSON head, the head (padded to 4 bytes), int16 numbers.
The head names the layers and how many shapes each has. In the numbers every shape is: count of points, x, y, then steps.
Buildings carry their height in decimetres in front and, where the city knows it, the year they were built.
One unit is 1/6000 of the poster's width; y points down.
"""
import gzip, json, math, re, struct, time, unicodedata
from array import array

import numpy as np
import shapely
from shapely import affinity
from shapely.geometry import box
from shapely.geometry.polygon import orient
from shapely.ops import linemerge

WIDE, HIGH = 6000, 8000
FILL_W, FILL_H = 0.86, 0.7           # the part of the poster that the neighbourhood may fill


def slug(name):
    plain = unicodedata.normalize('NFKD', name).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', plain.lower()).strip('-')


def turn_of(lines, least=0.36):
    """How many degrees to turn a map so that its streets stand upright, and how much of them follow one grid (0 to 1).
    A place without a grid stays as it is, north up."""
    if not len(lines):
        return 0.0, 0.0
    points, which = shapely.get_coordinates(lines, return_index=True)
    step = np.diff(points, axis=0)[np.diff(which) == 0]
    long = np.hypot(step[:, 0], step[:, 1])
    way = np.degrees(np.arctan2(step[:, 1], step[:, 0])) % 90
    count, _ = np.histogram(way, bins=180, range=(0, 90), weights=long)
    near = sum(np.roll(count, k) for k in range(-5, 6))        # everything within 2.5 degrees
    best = int(near.argmax())
    share = float(near[best] / max(count.sum(), 1e-9))
    close = np.abs((way - (best + 0.5) / 2 + 45) % 90 - 45) < 3
    middle = (best + 0.5) / 2 + float(np.average((way[close] - (best + 0.5) / 2 + 45) % 90 - 45, weights=long[close]))
    turn = -(middle if middle <= 45 else middle - 90)
    return (round(turn, 2) if share >= least else 0.0), round(share, 3)


def frame_of(area, turn=0.0):
    """The poster's frame around an area: 3 wide, 4 high, in metres of the turned map. Returns the frame's corner, its width,
    and the frame as a shape on the map that was not turned."""
    x0, y0, x1, y1 = affinity.rotate(area, turn, origin=(0, 0)).bounds
    scale = max((x1 - x0) / (FILL_W * 3), (y1 - y0) / (FILL_H * 4))
    wide, high = 3 * scale, 4 * scale
    left, low = (x0 + x1 - wide) / 2, (y0 + y1 - high) / 2
    return left, low + high, wide, affinity.rotate(box(left, low, left + wide, low + high), -turn, origin=(0, 0))


def pieces(shape, kinds):
    if shape.is_empty:
        return []
    if shape.geom_type in kinds:
        return [shape]
    return [p for g in getattr(shape, 'geoms', []) for p in pieces(g, kinds)]


class Sheet:
    def __init__(self, area, turn=0.0):
        left, top, wide, self.frame = frame_of(area, turn)
        self.k = k = WIDE / wide
        self.turn = turn
        c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        self.move = (k * c, -k * s, -k * s, -k * c, -left * k, top * k)
        self.numbers = array('h')
        self.layers = []

    def line(self, points):
        """One ring or line: whole numbers, no repeated points."""
        out = []
        for x, y in points:
            p = (round(x), round(y))
            if not out or out[-1] != p:
                out.append(p)
        return out

    def put(self, points):
        self.numbers.append(len(points))
        x, y = points[0]
        self.numbers.extend((x, y))
        for a, b in points[1:]:
            self.numbers.extend((a - x, b - y))
            x, y = a, b

    def lines(self, name, shapes, loose=0.6):
        merged = shapely.unary_union(shapes) if len(shapes) else None
        n = 0
        if merged is not None and not merged.is_empty:
            merged = linemerge(merged) if merged.geom_type == 'MultiLineString' else merged
            flat = affinity.affine_transform(merged.intersection(self.frame).simplify(loose), self.move)
            for g in pieces(flat, ('LineString',)):
                p = self.line(g.coords)
                if len(p) > 1:
                    self.put(p); n += 1
        self.layers.append([name, n])

    def rings(self, polygon):
        polygon = orient(polygon)
        for ring in (polygon.exterior, *polygon.interiors):
            p = self.line(ring.coords[:-1])
            if len(p) > 2:
                yield p

    def areas(self, name, shapes, loose=1.0, least=60):
        merged = shapely.unary_union(shapes) if len(shapes) else None
        n = 0
        if merged is not None and not merged.is_empty:
            flat = merged.intersection(self.frame).simplify(loose)
            for g in pieces(flat, ('Polygon',)):
                if g.area < least:
                    continue
                for p in self.rings(affinity.affine_transform(g, self.move)):
                    self.put(p); n += 1
        self.layers.append([name, n])

    def houses(self, name, shapes, *facts, loose=0.35, least=9):
        n = 0
        for shape, *front in zip(shapes, *facts):
            if shape.is_empty or shape.area < least:
                continue
            for g in pieces(shape.simplify(loose), ('Polygon',)):
                for p in self.rings(affinity.affine_transform(g, self.move)):
                    self.numbers.extend(front)
                    self.put(p); n += 1
        self.layers.append([name, n])

    def save(self, path, head):
        text = json.dumps({**head, 'metre': round(self.k, 5), 'turn': self.turn, 'layers': self.layers}, ensure_ascii=False, separators=(',', ':')).encode()
        text += b' ' * (-len(text) % 4)
        raw = struct.pack('<I', len(text)) + text + np.array(self.numbers, dtype='<i2').tobytes()
        packed = gzip.compress(raw, 9, mtime=0)
        path.write_bytes(packed)
        return len(raw), len(packed)


def outline(shape, turn, box_, loose):
    """An outline for the small map of the whole city, as an SVG path on a sheet 1000 wide."""
    x0, y0, x1, y1 = box_
    k = 1000 / (x1 - x0)
    out = []
    for g in pieces(affinity.rotate(shape, turn, origin=(0, 0)).simplify(loose), ('Polygon',)):
        points = [(round((x - x0) * k), round((y1 - y) * k)) for x, y in g.exterior.coords[:-1]]
        if len(points) > 2:
            steps = ''.join(f'{b[0] - a[0]} {b[1] - a[1]} ' for a, b in zip(points, points[1:]))
            out.append(f'M{points[0][0]} {points[0][1]}l{steps.strip().replace(" -", "-")}z')
    return ''.join(out)


def same(houses, tall=25, gap=0.25, inside=0.8):
    """Which outlines belong to one building: a part that lies inside another one, and tall parts that touch."""
    shapes, high = houses.geometry.values, houses.high.values
    a, b = houses.sindex.query(shapely.buffer(shapes, 2 * gap), predicate='intersects')
    a, b = a[a < b], b[a < b]
    size = shapely.area(shapes)
    part = shapely.area(shapely.intersection(shapes[a], shapes[b])) > inside * np.minimum(size[a], size[b])
    join = part | ((high[a] >= tall) & (high[b] >= tall))
    first = list(range(len(shapes)))

    def root(i):
        while first[i] != i:
            first[i] = i = first[first[i]]
        return i
    for i, j in zip(a[join], b[join]):
        first[root(j)] = root(i)
    return [root(i) for i in range(len(shapes))]


def city(out, areas, ways, grid, green, water, houses, limits, only=(), sand=None):
    """Cuts a whole city. All tables are GeoDataFrames in the same metres.

    areas: name, and title when the poster should say something else. ways: kind.
    houses: high in metres; built, a year or 0; building, when the city draws one building as several outlines. Those count once.
    grid: the kinds of ways that can stand upright. limits: the heights and the years where a building gets the next colour."""
    start = time.time()
    out.mkdir(parents=True, exist_ok=True)
    for old in (*out.glob('*.bin'), *out.glob('places.json')):
        old.unlink()
    aged = 'built' in houses
    straight = ways[ways.kind.isin(grid)]
    city_turn, share = turn_of(straight.geometry.values)
    print(f'the city turns by {city_turn}, {share:.0%} of its streets follow')
    whole = affinity.rotate(shapely.unary_union(areas.geometry.values), city_turn, origin=(0, 0)).bounds
    middle = areas.geometry.representative_point().to_crs(4326)
    near = lambda table, shape: table.iloc[table.sindex.query(shape, predicate='intersects')]
    places, sizes = [], []
    for i, one in areas.iterrows():
        if only and one['name'] not in only:
            continue
        area = one.geometry
        turn, _ = turn_of(near(straight, area).geometry.values)
        s = Sheet(area, turn)
        s.areas('edge', [area], loose=2)
        s.areas('water', near(water, s.frame).geometry.values, loose=1.5)
        s.areas('green', near(green, s.frame).geometry.values, loose=1.5)
        if sand is not None:
            s.areas('sand', near(sand, s.frame).geometry.values, loose=1.5)
        w = near(ways, s.frame)
        for kind in ('motor', 'big', 'mid', 'small', 'lane', 'path', 'rail', 'creek'):
            s.lines(kind, w[w.kind == kind].geometry.values)
        b = near(houses, area)
        b = b[b.geometry.centroid.within(area)]
        high = (b.high * 10).round().clip(0, 32000).astype(int)
        each = b.groupby('building')[['high', 'built'] if aged else ['high']].max() if 'building' in b else b
        s.houses('house', b.geometry.values, high.values, *([b.built.values] if aged else []))
        steps = lambda values, marks: np.histogram(values, [-1e9, *[m - 1e-6 for m in marks], 1e9])[0].tolist()
        facts = {'name': one['name'], **({'title': one.title} if one.get('title', one['name']) != one['name'] else {}),
                 'at': [round(middle[i].y, 4), round(middle[i].x, 4)], 'houses': len(each), 'km2': round(area.area / 1e6, 2),
                 'high': steps(each.high.round(1), limits['high'])}
        if aged:
            facts['built'] = steps(each.built[each.built > 0], limits['built'])
        _, packed = s.save(out / f"{slug(one['name'])}.bin", {**facts, 'limits': limits})
        sizes.append(packed)
        places.append({'file': slug(one['name']), **facts, 'line': outline(area, city_turn, whole, 25)})
    places.sort(key=lambda p: p['name'])
    text = json.dumps({'sheet': round(1000 * (whole[3] - whole[1]) / (whole[2] - whole[0])), 'places': places}, ensure_ascii=False, separators=(',', ':'))
    (out / 'places.json').write_text(text, encoding='utf8')
    print(f"{len(places)} places, {sum(p['houses'] for p in places)} buildings, {sum(sizes) / 1e6:.1f} MB, biggest {max(sizes) // 1024} KB, "
          f"list {len(text) // 1024} KB, {time.time() - start:.0f} s")
