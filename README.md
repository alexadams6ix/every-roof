# Every Roof

Posters of whole neighbourhoods, drawn in the browser from the open data of their city. You pick a place, change the colours or the title, and download a file that is big enough for an 18 × 24 inch print.

**[New York: 197 neighbourhoods, 1,079,430 buildings by height or by year](https://alexadams6ix.github.io/every-roof/new-york)**

![A wall of posters of New York City neighbourhoods in six colour sets](wall-new-york.webp)

New York's file knows when most of its buildings went up. Press "Watch it grow" and the houses come back in that order.

**[Toronto: 158 neighbourhoods, 409,262 buildings by height](https://alexadams6ix.github.io/every-roof/toronto)**

![A wall of posters of Toronto neighbourhoods in six colour sets](wall-toronto.webp)

## How it works

1. **Cut.** A script reads the city's open data and writes one small file for each neighbourhood. On a MacBook with an M3 Pro that takes 27 seconds for Toronto (158 files, 10.7 MB) and 43 seconds for New York (197 files, 17.4 MB). The biggest file has 273 KB. ([`prep/cut.py`](prep/cut.py), [`prep/toronto.py`](prep/toronto.py), [`prep/new_york.py`](prep/new_york.py))
2. **Turn.** The script measures which way the streets run. If at least 36 percent of their length follows one grid, the map turns until that grid stands upright. 148 of Toronto's 158 neighbourhoods turn, and 144 of New York's 197. The others have too many bends or point north already. An arrow on the poster shows where north went.
3. **Draw.** The page unpacks the file and paints it on a canvas, houses by height or by year. ([`src/file.js`](src/file.js), [`src/poster.js`](src/poster.js))
4. **Place the title.** The page looks at 783,216 rectangles on the poster and takes the one that is big, quiet and has the right shape for the words. The letters get wider or narrower until they fill it. The search comes from [Room for Words](https://github.com/alexadams6ix/room-for-words), which does the same on a running film. ([`src/space.js`](src/space.js), [`src/title.js`](src/title.js))

There is nothing to install and nothing to build. The page loads nothing from other hosts and stores nothing.

```sh
npm start        # a small web server for this folder
npm test         # checks every poster file
```

## Cut your own city

You need the outlines of the neighbourhoods, building outlines with heights, streets, green spaces and water, in any format that GeoPandas reads. Years are nice to have. Copy `prep/toronto.py` (or `prep/new_york.py` for a city with years), change the file names, the column names and the coordinate system in metres, and run it:

```sh
uv run --with geopandas --with pyogrio --with shapely python3 prep/toronto.py <folder with the data> data/toronto
```

Then copy the page of that city and change the texts and the line `id="city"` near the end, which also holds the words beside the colours. `prep/wall.html?city=toronto` draws all posters of a city on one page, which is the fastest way to see what went wrong.

## The file format

A poster file is gzip over a length (uint32), a JSON head and a row of int16 numbers, all little-endian. The head names the layers and says how many shapes each of them has. A shape is its number of points, the first point, then the steps to the next points. A house has its height in decimetres in front, and after it the year if the city knows it (0 when it doesn't). The poster is 6000 units wide and 8000 high.

## What to know about the Toronto data

- Most heights come from a laser scan of 2015. Newer ones come from building plans.
- The highest point of a building is missing in 18,481 rows, and a mast can make it far too high. The script uses it only when it fits the average height.
- The file has 428,184 outlines, and a tower on a wide base is two or more of them. The script counts parts that lie inside each other once, and also parts that touch and reach 25 metres. That leaves 409,262 buildings. Houses that stand wall to wall are often one outline.
- The names and borders are the city's 158 official neighbourhoods.

## What to know about the New York data

- For buildings from before 2002 the city calls its years right "within a decade, at best". Three out of four end in 0 or 5, and 1899, 1901 and 1931 are far too common. `prep/years.py` draws the chart of this on the New York page.
- 9,414 buildings have no year. The page shows them in a quiet colour and lets them arrive last.
- About one in five outlines is a garage.
- "Watch it grow" can't show what was torn down. It starts with the streets of today.
- The areas are the 197 residential Neighborhood Tabulation Areas of 2020. Parks, cemeteries and airports that are areas of their own have no poster.

## Licences

The code is under the [MIT licence](LICENSE). The typeface is [Anybody](https://github.com/Etcetera-Type-Co/Anybody) by Etcetera Type Co, under the [Open Font License](fonts/OFL.txt).

The files in `data/new-york` are made from [NYC Open Data](https://opendata.cityofnewyork.us/), which the city offers without restrictions on its use: [Building Footprints](https://data.cityofnewyork.us/d/5zhs-2jue), [2020 Neighborhood Tabulation Areas](https://data.cityofnewyork.us/d/9nt8-h7nd), [Centerline](https://data.cityofnewyork.us/d/inkn-q76z), [Parks Properties](https://data.cityofnewyork.us/d/enfh-gkve) and [Planimetric Database: Hydrography](https://data.cityofnewyork.us/d/pjs3-c3z5), read on 27 December 2026.

The files in `data/toronto` contain information licensed under the [Open Government Licence – Toronto](https://open.toronto.ca/open-data-licence/). They are made from [Neighbourhoods](https://open.toronto.ca/dataset/neighbourhoods/), [3D Massing](https://open.toronto.ca/dataset/3d-massing/), [Toronto Centreline](https://open.toronto.ca/dataset/toronto-centreline-tcl/), [Green Spaces](https://open.toronto.ca/dataset/green-spaces/) and [Waterbodies and Rivers](https://open.toronto.ca/dataset/topographic-mapping-waterbodies-and-rivers/), read on 27 December 2026.

We simplified the outlines, dropped everything under 9 square metres and turned the maps. Neither city made or checked the posters.

Made by the team of [Imagera](https://imagera.ai), an AI studio for pictures and films. The code was written with AI assistance (Claude Code) and checked against the city's files.
