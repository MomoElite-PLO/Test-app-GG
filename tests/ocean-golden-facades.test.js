import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld } from '../js/map/map.js';
import { buildCityGeometry } from '../js/render3d/environment/cityArt.js';

test('golden facade has batched, bounded geometry and leaves map footprints intact', () => {
  const state = { world: {} };
  generateWorld(state);
  const before = JSON.stringify(state.world.buildings);
  const { chunks, plan, sheltered, practicalLights } = buildCityGeometry(state.world);
  assert.equal(JSON.stringify(state.world.buildings), before);
  assert.equal(plan.shops[0].shopIndex, 0);
  for (const kind of ['stucco', 'tile', 'cloth']) {
    const same = chunks.filter(c => c.kind === kind);
    assert.ok(same.length > 0 && same.length <= 2);
    for (const c of same) {
      assert.ok(c.positions.length > 36 && c.positions.length < 16000);
      assert.equal(c.positions.length / 3 * 2, c.uvs.length);
      assert.ok(c.uvs.some(n => n !== 0));
      assert.ok(c.positions.every(Number.isFinite));
      assert.ok(c.indices.every(i => i >= 0 && i < c.positions.length / 3));
    }
  }
  assert.equal(sheltered.length, 1);
  assert.ok(sheltered[0].x1 < sheltered[0].x2 && sheltered[0].z1 < sheltered[0].z2);
  assert.deepEqual(practicalLights.map(p => p.kind), ['cafe', 'sconce']);
  assert.ok(practicalLights.every(p => [p.x, p.y, p.z, p.range].every(Number.isFinite)));
});
