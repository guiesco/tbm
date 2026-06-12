import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createNewSave } from './save.js';
import { getNextProgressionStageId, resolveIdleStageAfterClear, } from './stages.js';
function baseSave(overrides = {}) {
    return {
        ...createNewSave('test'),
        idleMode: 'advance',
        ...overrides,
    };
}
describe('idle stage progression', () => {
    it('advance after 1-1-normal goes to 1-2-normal (nightmare still locked)', () => {
        const save = baseSave({
            clearedStages: ['1-1-normal'],
            difficultyUnlocked: ['normal'],
        });
        const next = getNextProgressionStageId(save, '1-1-normal');
        assert.equal(next, '1-2-normal');
    });
    it('advance after 1-10-normal goes to 2-1-normal (nightmare still locked)', () => {
        const save = baseSave({
            clearedStages: ['1-10-normal'],
            difficultyUnlocked: ['normal'],
        });
        const next = getNextProgressionStageId(save, '1-10-normal');
        assert.equal(next, '2-1-normal');
    });
    it('advance after 3-10-normal unlocks nightmare from 1-1', () => {
        const save = baseSave({
            clearedStages: ['3-10-normal'],
            difficultyUnlocked: ['normal', 'nightmare'],
        });
        const next = getNextProgressionStageId(save, '3-10-normal');
        assert.equal(next, '1-1-nightmare');
    });
    it('repeat mode returns cleared stage id', () => {
        const save = baseSave({ idleMode: 'repeat' });
        const { stageId, save: next } = resolveIdleStageAfterClear(save, '1-5-normal');
        assert.equal(stageId, '1-5-normal');
        assert.equal(next.lastClearedStageId, '1-5-normal');
    });
    it('advance with no next falls back to last cleared', () => {
        const save = baseSave({
            clearedStages: ['3-10-torment'],
            difficultyUnlocked: ['normal', 'nightmare', 'hell', 'torment'],
            activeStageId: '3-10-torment',
        });
        const { stageId } = resolveIdleStageAfterClear(save, '3-10-torment');
        assert.equal(stageId, '3-10-torment');
        assert.equal(getNextProgressionStageId(save, '3-10-torment'), null);
    });
});
