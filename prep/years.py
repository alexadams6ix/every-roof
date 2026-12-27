"""The chart of building years on the New York page.   python years.py <folder with houses.csv> <new-york.html>

It writes the chart between <!-- years --> and <!-- /years -->. The file is the one new_york.py reads."""
import re, sys
from pathlib import Path

import pandas as pd

SRC, PAGE = Path(sys.argv[1]), Path(sys.argv[2])
FIRST, LAST = 1880, 2026
ODD = (1899, 1901, 1931)                         # high, though they are no round years

years = pd.read_csv(SRC / 'houses.csv', usecols=['construction_year']).construction_year.dropna().astype(int)
years = years[(years >= 1600) & (years <= LAST)]
count = years.value_counts().reindex(range(FIRST, LAST + 1), fill_value=0)
top, wide = count.max(), LAST - FIRST + 1
up = lambda n: f'{n / top * 100:.2f}'.rstrip('0').rstrip('.')
at = lambda year, side=.5: f'{(year - FIRST + side) / wide * 100:.2f}%'
kind = lambda year: 'round' if year % 5 == 0 else 'odd' if year in ODD else 'rest'
bars = {k: ''.join(f'M{y - FIRST + .14:.2f} 100v-{up(n)}h.72V100z' for y, n in count.items() if kind(y) == k and n) for k in ('round', 'odd', 'rest')}
chart = '\n'.join([
    f'<figure class="years"><div role="img" aria-label="Bars: how many buildings carry each year from {FIRST} to {LAST}. The years that end in 0 or 5 stand far above the others. {count.idxmax()} is the highest with {top:,}.">',
    f'<svg viewBox="0 0 {wide} 100" preserveAspectRatio="none">',
    *[f'<path class="{k}" d="{d}"/>' for k, d in bars.items()],
    *[f'<rect x="{y - FIRST}"><title>{y}: {n:,} buildings</title></rect>' for y, n in count.items()],
    '</svg>',
    *[f'<span class="line" style="bottom:{up(n)}%"><em>{n:,}{word}</em></span>' for n, word in ((50000, ''), (100000, '<small> buildings</small>'))],
    *[f'<span class="when" style="left:{at(y)}">{y}</span>' for y in range(FIRST + 20, LAST, 20)],
    f'<b class="over" style="left:{at(count.idxmax())}">{count.idxmax()}</b>',
    f'<b class="left" style="right:calc(100% - {at(1901, 1)});bottom:{up(max(count[1899], count[1901]))}%">1899<br>1901</b>',
    f'<b class="flag" style="left:{at(1931)};bottom:{up(count[1931])}%">1931</b>',
    '</div><figcaption><span><i class="round"></i>Years that end in 0 or 5</span><span><i class="odd"></i>1899, 1901 and 1931</span><span><i class="rest"></i>All other years</span></figcaption></figure>'])
page = PAGE.read_text(encoding='utf8')
PAGE.write_text(re.sub(r'(?s)(<!-- years -->\n).*?(<!-- /years -->)', lambda m: m[1] + chart + '\n' + m[2], page), encoding='utf8')
near = {y: int(count[y]) for y in (1898, 1899, 1900, 1901, 1902, 1920, 1921, 1930, 1931, 1932)}
print(f'{len(years):,} years, {(years % 5 == 0).mean():.1%} end in 0 or 5, before 2002 {(years[years < 2002] % 5 == 0).mean():.1%}, {(years < FIRST).sum():,} are older than {FIRST}', near)
