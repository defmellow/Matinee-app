import { test } from 'node:test';
import assert from 'node:assert/strict';
import { studioKey, countStudios } from '../../core/analysis/studios.js';
import { applyQuery, facets, parseQueryText } from '../../core/analysis/query.js';
import { moreInsights } from '../../core/analysis/insights-more.js';
import { queryFromParam, toCoreQuery, activeFilters } from '../../ui/screens/library/model.js';

test('studioKey: spellings of one company share a key; different companies do not', () => {
  assert.equal(studioKey('Warner Bros. Pictures'), studioKey('Warner Bros.'));
  assert.equal(studioKey('Warner Brothers'), studioKey('Warner Bros'));
  assert.equal(studioKey('Twentieth Century Fox'), studioKey('20th Century Fox'));
  assert.equal(studioKey('The Weinstein Company'), studioKey('Weinstein Company'));
  assert.equal(studioKey('Toho Co., Ltd.'), studioKey('Toho'));
  assert.equal(studioKey('A24'), 'a24');
  assert.equal(studioKey('Studio Ghibli'), 'studio ghibli'); // only a trailing company word goes
  assert.notEqual(studioKey('Walt Disney Pictures'), studioKey('Walt Disney Animation Studios'));
  assert.notEqual(studioKey('Pixar'), studioKey('Walt Disney Pictures'));
  assert.equal(studioKey('Films'), 'films'); // a name is never cut to nothing
  assert.equal(studioKey(''), '');
  assert.equal(studioKey(null), '');
});

test('countStudios: one count per film per studio, under the spelling most films use', () => {
  const films = [
    { studios: ['Warner Bros. Pictures', 'Legendary Pictures'] },
    { studios: ['Warner Bros. Pictures'] },
    { studios: ['Warner Bros.', 'Warner Bros. Pictures'] }, // the same studio twice on one film counts once
    { studios: [] }, {},
  ];
  assert.deepEqual(countStudios(films), [{ name: 'Warner Bros. Pictures', count: 3 }, { name: 'Legendary Pictures', count: 1 }]);
});

const lib = [
  { key: 'a', title: 'Dune', year: 2021, studios: ['Legendary Pictures', 'Warner Bros. Pictures'], user: { watched: true, rating: 8 } },
  { key: 'b', title: 'Barbie', year: 2023, studios: ['Warner Bros.'], user: { watched: true, rating: 7 } },
  { key: 'c', title: 'Past Lives', year: 2023, studios: ['A24'], user: { watched: true, rating: 10 } },
  { key: 'd', title: 'Aftersun', year: 2022, studios: ['A24', 'BBC Film'], user: { watched: true, rating: 9 } },
  { key: 'e', title: 'Midsommar', year: 2019, studios: ['A24'], user: { watched: true, rating: 8 } },
  { key: 'f', title: 'No studio', year: 2020, user: { watched: true, rating: 6 } },
];

test('applyQuery: studios filter matches any spelling, any-of', () => {
  const keys = q => applyQuery(lib, { sort: 'title', ...q }).map(s => s.key).sort();
  assert.deepEqual(keys({ studios: ['Warner Bros'] }), ['a', 'b']);
  assert.deepEqual(keys({ studios: ['a24', 'Legendary Pictures'] }), ['a', 'c', 'd', 'e']);
  assert.deepEqual(keys({ studios: [] }).length, 6);
});

test('facets: studios with counts, folded spellings', () => {
  const f = facets(lib);
  assert.deepEqual(f.studios.slice(0, 2), [{ name: 'A24', count: 3 }, { name: 'Warner Bros.', count: 2 }]); // a tie between spellings: the shorter
});

test('search box: studio: operator', () => {
  assert.deepEqual(parseQueryText('studio:a24 dune').studios, ['a24']);
  assert.deepEqual(parseQueryText('studio:"warner bros"').studios, ['warner bros']);
});

test('Library links: studio:<name> opens the Library filtered by it, with a removable pill', () => {
  const q = queryFromParam('studio:Warner Bros.');
  assert.deepEqual(q.studios, ['Warner Bros.']);
  assert.deepEqual(toCoreQuery(q).studios, ['Warner Bros.']);
  const pill = activeFilters(q).find(p => p.id === 's:Warner Bros.');
  assert.equal(pill.label, 'Warner Bros.');
  assert.deepEqual(pill.patch, { studios: [] });
});

test('moreInsights: studios with two or more watched films, best by average with three rated', () => {
  const d = moreInsights({ summaries: lib, entries: [], today: '2026-12-21' });
  assert.equal(d.studios.count, 4);
  assert.deepEqual(d.studios.top.map(r => [r.name, r.count]), [['A24', 3], ['Warner Bros.', 2]]);
  assert.deepEqual(d.studios.best.map(r => [r.name, r.averageRating]), [['A24', 4.5]]);
});
