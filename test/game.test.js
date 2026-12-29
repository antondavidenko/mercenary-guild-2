import assert from 'node:assert/strict';
import test from 'node:test';
import {
	AUDIO_SETTINGS_KEYS,
	loadAudioSettings,
	saveAudioSettings,
} from '../src/game/audioSettings.js';
import { registerDevCheats } from '../src/game/devCheats.js';
import { GameModel } from '../src/game/GameModel.js';
import { calculateCpuMove, calculateMovementArea, isMoveAllowed } from '../src/game/movement.js';

test('loads the first level and keeps unit coordinates in the field', () => {
	const model = new GameModel();

	assert.equal(model.units.length, 4);
	assert.equal(model.getUnitAt(2, 3)?.unitId, 2);
	assert.equal(model.getUnitAt(5, 2)?.teamId, 1);
	assert.equal(model.getUnitAt(5, 2)?.unitId, 1);
	assert.equal(model.getAsset(model.getUnitAt(2, 3)), 'units/blue/blue2.png');
	assert.equal(model.getAsset(model.getUnitAt(5, 2)), 'units/red/red1.png');
});

test('calculates movement areas for each movement type', () => {
	assert.deepEqual(calculateMovementArea(0, 0, 'cell1'), [
		{ x: 0, y: 1 },
		{ x: 1, y: 0 },
	]);
	assert.equal(calculateMovementArea(3, 3, 'lines').length, 14);
	assert.equal(calculateMovementArea(0, 0, 'diagonals').length, 7);
	assert.equal(calculateMovementArea(3, 3, 'cell3').length, 24);
});

test('moves and captures units without leaving stale field cells', () => {
	const model = new GameModel();
	const player = model.getUnitAt(2, 3);
	const enemy = model.getUnitAt(5, 3);

	assert.equal(isMoveAllowed(model, player, 4, 3), true);
	model.captureUnit(enemy);
	model.moveUnit(player, 5, 3);

	assert.equal(model.getUnitAt(2, 3), null);
	assert.equal(model.getUnitAt(5, 3), player);
	assert.equal(enemy.alive, false);
});

test('CPU chooses a legal step toward a player unit', () => {
	const model = new GameModel();
	const move = calculateCpuMove(model);

	assert.ok(move);
	assert.equal(move.unit.teamId, 1);
	assert.equal(isMoveAllowed(model, move.unit, move.x, move.y), true);
});

test('random level places every unit in a unique field cell', () => {
	const model = new GameModel(4, () => 0);
	const occupied = model.units.map((unit) => `${unit.x}:${unit.y}`);

	assert.equal(new Set(occupied).size, model.units.length);
	assert.equal(model.units.length, 19);
});

test('win development cheat shows the victory window', () => {
	let winsShown = 0;
	const target = {};
	const game = {
		scene: {
			getScene: () => ({ showWin: () => { winsShown += 1; } }),
		},
	};

	registerDevCheats(game, target);

	assert.equal(target.win, 'Victory window shown.');
	assert.equal(winsShown, 1);
});

test('loads and saves audio settings', () => {
	const values = new Map([
		[AUDIO_SETTINGS_KEYS.music, 'false'],
		[AUDIO_SETTINGS_KEYS.sfx, 'true'],
	]);
	const storage = {
		getItem: (key) => values.get(key) ?? null,
		setItem: (key, value) => values.set(key, value),
	};

	assert.deepEqual(loadAudioSettings(storage), {
		musicEnabled: false,
		sfxEnabled: true,
	});

	saveAudioSettings({ musicEnabled: true, sfxEnabled: false }, storage);
	assert.deepEqual(loadAudioSettings(storage), {
		musicEnabled: true,
		sfxEnabled: false,
	});
});
