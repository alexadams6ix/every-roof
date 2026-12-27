"""New York: NYC Open Data.   python new_york.py <folder with the files> <out> [name ...]

The files, all from https://data.cityofnewyork.us/resource/:
hoods.geojson   9nt8-h7nd.geojson?$limit=500
parks.geojson   enfh-gkve.geojson?$select=multipolygon,typecategory&$limit=5000
water.geojson   pjs3-c3z5.geojson?$select=the_geom,feat_code&$limit=50000
streets.csv     inkn-q76z.csv?$select=the_geom,rw_type,carto_display_level,streetwidth,status&$limit=400000
houses.csv      5zhs-2jue.csv?$select=the_geom,height_roof,construction_year,feature_code&$limit=2000000
"""
import re, sys
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import shapely

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cut import city

SRC, OUT, ONLY = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:]
FLAT = 32618                                     # UTM 18N: metres
FOOT = 0.3048


def table(frame, shapes):
    out = gpd.GeoDataFrame(frame, geometry=shapes, crs=4326).to_crs(FLAT)
    out['geometry'] = shapely.make_valid(out.geometry.values)
    return out


def read(name):
    frame = gpd.read_file(SRC / name)
    return table(frame.drop(columns='geometry'), frame.geometry.values)


def rows(name):
    frame = pd.read_csv(SRC / name, low_memory=False)
    return table(frame.drop(columns='the_geom'), shapely.from_wkt(frame.the_geom.values, on_invalid='ignore'))


hoods = read('hoods.geojson')
hoods = hoods[hoods.ntatype.astype(str) == '0'].reset_index(drop=True)       # without parks, cemeteries and airports
hoods['name'] = hoods.ntaname
hoods['title'] = [re.sub(r'[()]', '', name) for name in hoods.ntaname]
streets = rows('streets.csv')
streets = streets[streets.status == 2]
wide, level, kind = streets.streetwidth.fillna(0), streets.carto_display_level.fillna(99), streets.rw_type
streets['kind'] = np.select(
    [kind.isin([2, 9]), kind == 10, kind.isin([5, 6, 7]), ~kind.isin([1, 3, 4, 8, 13]), (level <= 10) | (wide >= 60), (level <= 30) | (wide >= 44)],
    ['motor', 'lane', 'path', '', 'big', 'mid'], 'small')
parks = read('parks.geojson')
parks = parks[~parks.typecategory.isin(['Triangle/Plaza', 'Lot', 'Strip', 'Mall', 'Parkway', 'Operations', 'Buildings/Institutions', 'Undeveloped'])]
water = read('water.geojson')                      # also has the marshes (2640) and the beaches (2650)
kinds = water.feat_code.astype(str)
parks = pd.concat([parks, water[kinds == '2640']])
sand, water = water[kinds == '2650'], water[~kinds.isin(['2640', '2650'])]
houses = rows('houses.csv')
houses = houses[~houses.geometry.is_empty & houses.geometry.notna()]
houses['high'] = (houses.height_roof.fillna(0) * FOOT).clip(lower=0)
houses['built'] = houses.construction_year.fillna(0).astype(int)
houses.loc[(houses.built < 1600) | (houses.built > 2026), 'built'] = 0
city(OUT, hoods, streets[streets.kind != ''], ['big', 'mid', 'small'], parks, water, houses,
     {'high': [round(feet * FOOT, 2) for feet in (25, 45, 80, 165, 330)], 'built': [1900, 1920, 1940, 1960, 1990]}, ONLY, sand)
