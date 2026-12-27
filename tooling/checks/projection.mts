import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { createProjection, type Quad, type Point } from '../../src/shared/lib/geometry/index.ts';

const q: Quad = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 75, y: 100 },
  { x: 25, y: 100 },
];
function near(a: Point | null, b: Point) {
  assert.ok(a && Math.hypot(a.x - b.x, a.y - b.y) < 1e-8);
}
void test('center is the intersection of diagonals', () => {
  const projection = createProjection(q);
  assert.ok(projection);
  near(projection.project(0.5, 0.5), { x: 50, y: 200 / 3 });
});
void test('corners and round trips', () => {
  const samples: Quad[] = [
    q,
    [
      { x: 15, y: 32 },
      { x: 315, y: 32 },
      { x: 315, y: 132 },
      { x: 15, y: 132 },
    ],
    [
      { x: 120, y: 210 },
      { x: 1120, y: 12 },
      { x: 910, y: 655 },
      { x: 98, y: 510 },
    ],
  ];
  for (const quad of samples) {
    const m = createProjection(quad);
    assert.ok(m);
    quad.forEach((p, i) => near(m.project(Number(i === 1 || i === 2), Number(i >= 2)), p));
    for (let i = 0; i <= 20; i++)
      for (let j = 0; j <= 20; j++)
        near(m.unproject(m.project(i / 20, j / 20)), { x: i / 20, y: j / 20 });
  }
});
void test('reject invalid selections', () => {
  const [a, b, c, d] = q;
  for (const quad of [
    [a, b, d, c],
    [a, b, b, d],
    [a, b, { x: 50, y: 10 }, d],
    [a, b, { x: 50, y: 0 }, d],
    [a, b, { x: NaN, y: 10 }, d],
  ] as const)
    assert.equal(createProjection(quad), null);
});
