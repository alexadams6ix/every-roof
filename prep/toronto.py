"""Toronto: City of Toronto Open Data, Open Government Licence - Toronto.   python toronto.py <folder with the files> <out> [name ...]"""
import re, sys
from pathlib import Path

import geopandas as gpd
import shapely

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cut import city, same

SRC, OUT, ONLY = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:]
FLAT = 32617                                     # UTM 17N: metres
WAYS = {'motor': ['Expressway', 'Expressway Ramp'], 'big': ['Major Arterial', 'Major Arterial Ramp'],
        'mid': ['Minor Arterial', 'Minor Arterial Ramp', 'Collector', 'Collector Ramp'],
        'small': ['Local', 'Access Road', 'Other', 'Other Ramp', 'Busway', 'Pending'], 'lane': ['Laneway'],
        'path': ['Trail', 'Walkway'], 'rail': ['Major Railway', 'Minor Railway'], 'creek': ['Creek/Tributary', 'River']}
NOT_GREEN = ['Building Grounds', 'Traffic Island', 'Boulevard', 'Cul de Sac', 'OTHER_ROAD']


def read(file, *columns):
    table = gpd.read_file(file, columns=list(columns)).to_crs(FLAT)
    table['geometry'] = shapely.make_valid(shapely.force_2d(table.geometry.values))
    return table


hoods = read(SRC / 'hoods/hoods.geojson', 'AREA_NAME')
hoods['name'] = [re.sub(r'\bSt\.(?=[A-Z])', 'St. ', name) for name in hoods.AREA_NAME]
streets = read(SRC / 'streets/streets.gpkg', 'FEATURE_CODE_DESC')
streets['kind'] = streets.FEATURE_CODE_DESC.map({code: kind for kind, codes in WAYS.items() for code in codes})
green = read(SRC / 'green/green.gpkg', 'AREA_CLASS')
water = read(SRC / 'water/water.gpkg', 'SUBTYPE_DESC')
houses = read(f'zip://{SRC}/mass/mass25.zip', 'MAX_HEIGHT', 'AVG_HEIGHT')
# The highest point is missing for most new buildings, and a mast or a crane can make it far too high. Then the average counts.
top, mean = houses.MAX_HEIGHT.fillna(0), houses.AVG_HEIGHT.fillna(0)
houses['high'] = top.where((top > 0) & (top <= 1.6 * mean + 8), mean).clip(lower=0)
houses['building'] = same(houses)                # the city draws a tower on a wide base as several outlines
print(len(houses), 'outlines,', houses.building.nunique(), 'buildings,', houses[houses.high >= 100].building.nunique(), 'of them 100 m or higher')
city(OUT, hoods, streets.dropna(subset='kind'), ['big', 'mid', 'small', 'lane'], green[~green.AREA_CLASS.isin(NOT_GREEN)], water, houses,
     {'high': [8, 14, 25, 50, 100]}, ONLY)
