import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnEnemies } from './combat-units.js';
describe('spawnEnemies', () => {
    it('applies levelOffset to unit level', () => {
        const units = spawnEnemies('act1_wave_1', 2, 1, 1, 10, 0, -2);
        assert.ok(units.every((u) => u.level === 8));
    });
    it('scales hp with level offset', () => {
        const weak = spawnEnemies('act1_wave_1', 1, 1, 1, 10, 0, -2)[0];
        const strong = spawnEnemies('act1_wave_1', 1, 1, 1, 10, 0, 2)[0];
        assert.ok(weak.currentHp < strong.currentHp);
    });
});
