# Every Roof

Posters of whole neighbourhoods, drawn in the browser from the open data of their city. You pick a place, change the colours or the title, and download a file that is big enough for an 18 × 24 inch print.

**[Toronto: 158 neighbourhoods, 428,184 buildings](https://alexadams6ix.github.io/every-roof/toronto)**

![A wall of posters of Toronto neighbourhoods in six colour sets](wall-toronto.webp)

## How it works

1. **Cut.** A script reads the city's open data and writes one small file for each neighbourhood. For Toronto that takes 31 seconds on a MacBook with an M3 Pro. All 158 files together have 10.4 MB, the biggest one 194 KB. ([`prep/cut.py`](prep/cut.py), [`prep/toronto.py`](prep/toronto.py))
2. **Turn.** The script measures which way the streets run. If at least 36 percent of their length follows one grid, the map turns until that grid stands upright. 148 of Toronto's 158 neighbourhoods turn. The other ten have too many bends, so they keep north on top. An arrow on the poster shows where north went.
3. **Draw.** The page unpacks the file and paints it on a canvas, houses by height. ([`src/file.js`](src/file.js), [`src/poster.js`](src/poster.js))
4. **Place the title.** The page looks at 783,216 rectangles on the poster and takes the one that is big, quiet and has the right shape for the words. The letters get wider or narrower until they fill it. The search comes from [Room for Words](https://github.com/alexadams6ix/room-for-words), which does the same on a running film. ([`src/space.js`](src/space.js), [`src/title.js`](src/title.js))

There is nothing to install and nothing to build. The page loads nothing from other hosts and stores nothing.

```sh
npm start        # a small web server for this folder
npm test         # checks every poster file
```

## Cut your own city

You need the outlines of the neighbourhoods, building outlines (heights are nice to have), streets, green spaces and water, in any format that GeoPandas reads. Copy `prep/toronto.py`, change the file names, the column names and the coordinate system in metres, and run it:

```sh
uv run --with geopandas --with pyogrio --with shapely python3 prep/toronto.py <folder with the data> data/toronto
```

Then copy `toronto.html` and change the texts and the line `id="city"` near the end. `prep/wall.html?city=toronto` draws all posters of a city on one page, which is the fastest way to see what went wrong.

## The file format

A poster file is gzip over a length (uint32), a JSON head and a row of int16 numbers, all little-endian. The head names the layers and says how many shapes each of them has. A shape is its number of points, the first point, then the steps to the next points. A house has its height in decimetres in front. The poster is 6000 units wide and 8000 high.

## What to know about the Toronto data

- Most heights come from a laser scan of 2015. Newer ones come from building plans.
- The highest point of a building is missing in 18,481 rows, and a mast can make it far too high. The script uses it only when it fits the average height.
- Houses that stand wall to wall are often one outline.
- The names and borders are the city's 158 official neighbourhoods.

## Licences

The code is under the [MIT licence](LICENSE). The typeface is [Anybody](https://github.com/Etcetera-Type-Co/Anybody) by Etcetera Type Co, under the [Open Font License](fonts/OFL.txt).

The files in `data/toronto` contain information licensed under the [Open Government Licence – Toronto](https://open.toronto.ca/open-data-license/). They are made from [Neighbourhoods](https://open.toronto.ca/dataset/neighbourhoods/), [3D Massing](https://open.toronto.ca/dataset/3d-massing/), [Toronto Centreline](https://open.toronto.ca/dataset/toronto-centreline-tcl/), [Green Spaces](https://open.toronto.ca/dataset/green-spaces/) and [Waterbodies and Rivers](https://open.toronto.ca/dataset/topographic-mapping-waterbodies-and-rivers/), read on 27 December 2026. The city did not make or check the posters.

Made by the team of [Imagera](https://imagera.ai), an AI studio for pictures and films. The code was written with AI assistance (Claude Code) and checked against the city's files.
