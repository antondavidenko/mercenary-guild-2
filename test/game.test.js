import assert from 'node:assert/strict';
import test from 'node:test';
import {
	AUDIO_SETTINGS_KEYS,
	getGlobalAudioSettings,
	loadAudioSettings,
	saveAudioSettings,
	subscribeToAudioSettings,
	updateGlobalAudioSettings,
} from '../src/game/settings/audioSettings.js';
import { GameBoardView } from '../src/game/view/GameBoardView.js';
import {
	DEFAULT_FIELD_TYPE,
	FIELD_TYPE_SETTING_KEY,
	loadFieldType,
	nextFieldType,
	saveFieldType,
} from '../src/game/settings/fieldTypes.js';
import { registerDevCheats } from '../src/game/devCheats.js';
import { GameFlowController } from '../src/game/model/GameFlowController.js';
import { GameModel } from '../src/game/model/GameModel.js';
import { BUILDING_TYPES } from '../src/game/model/data.js';
import {
	LANGUAGE_SETTING_KEY,
	Localization,
} from '../src/game/settings/localization.js';
import { calculateCpuMove, calculateMovementArea, isMoveAllowed } from '../src/game/model/movement.js';
import {
	calculateModeSelectLayout,
	calculateSceneLayout,
} from '../src/game/config/sceneLayout.js';
import {
	DEFAULT_DIFFICULTY,
	DIFFICULTY_SETTING_KEY,
	loadDifficulty,
	nextDifficulty,
	saveDifficulty,
} from '../src/game/settings/difficulty.js';
import { DARK_TILE_TINT } from '../src/game/config/sceneConfig.js';
import {
	STRATEGY_LORD_FLAG_SCALES,
	STRATEGY_LORD_FLAGS_LAYOUT,
	STRATEGY_LORD_TURN_ORDER,
} from '../src/game/config/strategyMap.js';
import {
	DEFAULT_TEAM_COLORS,
	TEAM_COLOR_SETTING_KEYS,
	loadTeamColors,
	nextTeamColor,
	saveTeamColors,
} from '../src/game/settings/teamColors.js';

test('defines the strategic building catalog in profit tiers', () => {
	assert.deepEqual(
		BUILDING_TYPES.map(({ name, profit, assetName }) => ({
			name,
			profit,
			assetName,
		})),
		[
			{ name: 'Huge Castle', profit: 'maximum', assetName: 'huge-castle' },
			{ name: 'Medium Castle', profit: 'medium', assetName: 'medium-castle' },
			{ name: 'Small Castle', profit: 'smallest', assetName: 'small-castle' },
			{ name: 'Gold Mine', profit: 'maximum', assetName: 'gold-mine' },
			{ name: 'Lumberjack', profit: 'medium', assetName: 'lumberjack' },
			{ name: 'Farm', profit: 'smallest', assetName: 'farm' },
		],
	);
});

test('defines strategy lord flags in turn order with an enlarged active state', () => {
	assert.deepEqual(
		STRATEGY_LORD_TURN_ORDER,
		['purple', 'red', 'blue', 'green'],
	);
	assert.ok(
		STRATEGY_LORD_FLAG_SCALES.active
			> STRATEGY_LORD_FLAG_SCALES.inactive,
	);
	assert.equal(STRATEGY_LORD_FLAGS_LAYOUT.top, 20);
	assert.equal(STRATEGY_LORD_FLAGS_LAYOUT.horizontalCoverage, 0.9);
});

test('lays out the portrait game without changing its composition', () => {
	const layout = calculateSceneLayout(550, 970);

	assert.equal(layout.landscape, false);
	assert.equal(layout.scale, 1);
	assert.equal(layout.x, 0);
	assert.equal(layout.y, 0);
});

test('reserves room above top-row units in landscape', () => {
	const layout = calculateSceneLayout(810, 550);
	const scale = 810 / 1094;
	const blockY = (550 - 588 * scale) / 2;

	assert.equal(layout.landscape, true);
	assert.equal(layout.scale, layout.hudScale);
	assert.equal(layout.boardX, 0);
	assert.ok(Math.abs(layout.boardY - (blockY + 44 * scale)) < 0.0001);
	assert.ok(Math.abs(layout.hudX - 544 * scale) < 0.0001);
	assert.ok(Math.abs(layout.hudX + 550 * scale - 810) < 0.0001);
});

test('scales and centers the landscape game as one fixed block', () => {
	const layout = calculateSceneLayout(1600, 500);
	const scale = 500 / 588;
	const blockX = (1600 - 1094 * scale) / 2;

	assert.ok(Math.abs(layout.scale - scale) < 0.0001);
	assert.ok(Math.abs(layout.boardX - blockX) < 0.0001);
	assert.ok(Math.abs(layout.boardY - 44 * scale) < 0.0001);
	assert.ok(Math.abs(layout.hudX - (blockX + 544 * scale)) < 0.0001);
});

test('lays out mode selection in separate landscape columns', () => {
	const layout = calculateModeSelectLayout(1094, 588);

	assert.equal(layout.landscape, true);
	assert.equal(layout.width, 1094);
	assert.equal(layout.height, 588);
	assert.equal(layout.rootX, 0);
	assert.equal(layout.rootY, 0);
	assert.equal(layout.contentX, 544);
	assert.equal(layout.contentY, -160);
	assert.equal(layout.logoX, 272);
	assert.equal(layout.logoY, 294);
});

test('preserves the portrait mode selection composition', () => {
	const layout = calculateModeSelectLayout(550, 970);

	assert.equal(layout.landscape, false);
	assert.equal(layout.width, 550);
	assert.equal(layout.height, 970);
	assert.equal(layout.contentX, 0);
	assert.equal(layout.contentY, 0);
	assert.equal(layout.logoX, 272);
	assert.equal(layout.logoY, 116);
});

test('loads the first level and keeps unit coordinates in the field', () => {
	const model = new GameModel();

	assert.equal(model.units.length, 4);
	assert.equal(model.getUnitAt(2, 3)?.unitId, 2);
	assert.equal(model.getUnitAt(5, 2)?.teamId, 1);
	assert.equal(model.getUnitAt(5, 2)?.unitId, 1);
	assert.equal(model.getAsset(model.getUnitAt(2, 3)), 'units/blue/blue2.png');
	assert.equal(model.getAsset(model.getUnitAt(5, 2)), 'units/red/red1.png');
});

test('uses selected team colors for unit assets', () => {
	const model = new GameModel(0, Math.random, {
		player: 'green',
		enemy: 'purple',
	});

	assert.equal(model.getAsset(model.getUnitAt(2, 3)), 'units/green/green2.png');
	assert.equal(model.getAsset(model.getUnitAt(5, 2)), 'units/purple/purple1.png');
});

test('cycles team colors without selecting the opposing color', () => {
	assert.equal(nextTeamColor('blue', 'red'), 'green');
	assert.equal(nextTeamColor('purple', 'blue'), 'red');
});

test('loads and saves distinct team colors', () => {
	const values = new Map();
	const storage = {
		getItem: (key) => values.get(key) ?? null,
		setItem: (key, value) => values.set(key, value),
	};

	assert.deepEqual(loadTeamColors(storage), DEFAULT_TEAM_COLORS);
	saveTeamColors({ player: 'green', enemy: 'purple' }, storage);

	assert.equal(values.get(TEAM_COLOR_SETTING_KEYS.player), 'green');
	assert.equal(values.get(TEAM_COLOR_SETTING_KEYS.enemy), 'purple');
	assert.deepEqual(loadTeamColors(storage), {
		player: 'green',
		enemy: 'purple',
	});
});

test('repairs saved team colors when they are the same', () => {
	const values = new Map([
		[TEAM_COLOR_SETTING_KEYS.player, 'green'],
		[TEAM_COLOR_SETTING_KEYS.enemy, 'green'],
	]);
	const storage = { getItem: (key) => values.get(key) ?? null };

	assert.deepEqual(loadTeamColors(storage), {
		player: 'green',
		enemy: 'red',
	});
});

test('cycles and persists field types', () => {
	const values = new Map();
	const storage = {
		getItem: (key) => values.get(key) ?? null,
		setItem: (key, value) => values.set(key, value),
	};

	assert.equal(nextFieldType('ground'), 'grass');
	assert.equal(nextFieldType('grass'), 'stones');
	assert.equal(nextFieldType('stones'), 'ground');
	assert.equal(loadFieldType(storage), DEFAULT_FIELD_TYPE);

	saveFieldType('stones', storage);

	assert.equal(values.get(FIELD_TYPE_SETTING_KEY), 'stones');
	assert.equal(loadFieldType(storage), 'stones');
	assert.throws(() => saveFieldType('water', storage), RangeError);
});

test('cycles and persists strategy difficulty', () => {
	const values = new Map();
	const storage = {
		getItem: (key) => values.get(key) ?? null,
		setItem: (key, value) => values.set(key, value),
	};

	assert.equal(nextDifficulty('easy'), 'normal');
	assert.equal(nextDifficulty('normal'), 'hard');
	assert.equal(nextDifficulty('hard'), 'impossible');
	assert.equal(nextDifficulty('impossible'), 'easy');
	assert.equal(loadDifficulty(storage), DEFAULT_DIFFICULTY);

	saveDifficulty('hard', storage);

	assert.equal(values.get(DIFFICULTY_SETTING_KEY), 'hard');
	assert.equal(loadDifficulty(storage), 'hard');
	assert.throws(() => saveDifficulty('extreme', storage), RangeError);
});

test('falls back from an invalid saved field type', () => {
	const storage = {
		getItem: () => 'water',
	};
	assert.equal(loadFieldType(storage), DEFAULT_FIELD_TYPE);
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

test('sorts board objects by depth after drawing units', () => {
	const sorted = [];
	const root = {
		setDepth: () => root,
		sort: (property) => sorted.push(property),
	};
	const board = new GameBoardView(
		{ add: { container: () => root } },
		{},
	);
	board.drawBoard = () => {};
	board.drawSelections = () => {};
	board.drawUnits = () => {};

	board.create(() => {});

	assert.deepEqual(sorted, ['depth']);
});

test('draws a non-interactive compressed row above the board', () => {
	const tiles = [];
	const gradient = {
		depth: null,
		colors: null,
		rect: null,
		setDepth(value) {
			this.depth = value;
			return this;
		},
		fillGradientStyle(...colors) {
			this.colors = colors;
			return this;
		},
		fillRect(...rect) {
			this.rect = rect;
			return this;
		},
	};
	const board = new GameBoardView({
		add: { graphics: () => gradient },
	}, {
		fieldWidth: 8,
		fieldHeight: 8,
		tileSize: 68,
	});
	board.root = { add: () => {} };
	board.sprite = (asset, x, y, depth) => {
		const tile = {
			asset,
			x,
			y,
			depth,
			interactive: false,
			setDisplaySize(width, height) {
				this.width = width;
				this.height = height;
				return this;
			},
			setInteractive() {
				this.interactive = true;
				return this;
			},
			setTint(tint) {
				this.tint = tint;
				return this;
			},
			setTexture(texture, frame) {
				this.texture = texture;
				this.asset = frame;
				return this;
			},
			on() {
				return this;
			},
		};
		tiles.push(tile);
		return tile;
	};

	board.drawBoard(() => {});

	const decorativeTiles = tiles.slice(0, 8);
	assert.equal(decorativeTiles.length, 8);
	assert.ok(decorativeTiles.every((tile) => !tile.interactive));
	assert.ok(decorativeTiles.every((tile) => tile.height === 40.8));
	assert.ok(decorativeTiles.every((tile) => tile.y === 79.6));
	assert.ok(tiles.slice(8).every((tile) => tile.interactive));
	const groundAssets = new Set(tiles.map((tile) => tile.asset));
	assert.equal(groundAssets.size, 9);
	assert.ok([...groundAssets].every((asset) =>
		/^field\/ground\/ground[1-9]\.png$/.test(asset)));
	assert.ok(tiles.some((tile) => tile.tint === DARK_TILE_TINT));
	board.updateFieldAssets('stones');
	assert.ok(tiles.every((tile) =>
		/^field\/stones\/stones[1-9]\.png$/.test(tile.asset)));
	assert.equal(gradient.depth, 2);
	assert.equal(gradient.colors[4], 1);
	assert.equal(gradient.colors[7], 0);
	assert.deepEqual(gradient.rect, [0, 59.2, 544, 40.8]);
});

test('faces enemy unit sprites toward the player at runtime', () => {
	const units = [
		{ id: 1, unitId: 1, teamId: 0, x: 1, y: 2 },
		{ id: 2, unitId: 1, teamId: 1, x: 6, y: 2 },
	];
	const sprites = [];
	const board = new GameBoardView({}, {
		units,
		tileSize: 68,
		getAsset: () => 'units/test.png',
	});
	board.sprite = (asset) => {
		const sprite = {
			setDisplaySize() { return this; },
			setOrigin() { return this; },
			setScale() { return this; },
			setFlipX(value) {
				this.flipX = value;
				return this;
			},
		};
		sprites.push({ asset, sprite });
		return sprite;
	};
	board.startUnitIdle = () => {};

	board.drawUnits();

	assert.equal(board.unitSprites.get(1).flipX, false);
	assert.equal(board.unitSprites.get(2).flipX, true);
});

test('re-sorts unit sprites while a unit changes cells', () => {
	const tweens = [];
	const sorted = [];
	const unit = { id: 1, x: 4, y: 5 };
	const sprite = {
		y: 200,
		setDepth(value) {
			this.depth = value;
			return this;
		},
	};
	const shadow = {
		y: 188,
		setDepth(value) {
			this.depth = value;
			return this;
		},
	};
	const board = new GameBoardView(
		{ tweens: { add: (config) => tweens.push(config) } },
		{ tileSize: 68 },
	);
	board.root = { sort: (property) => sorted.push(property) };
	board.unitSprites.set(unit.id, sprite);
	board.unitShadows.set(unit.id, shadow);
	board.stopUnitIdle = () => {};
	board.startUnitIdle = () => {};
	let completed = false;

	board.moveUnit(unit, () => { completed = true; });
	tweens[0].onUpdate();
	tweens[1].onUpdate();

	assert.equal(sprite.depth, 100 + 200 / 68);
	assert.equal(shadow.depth, 99 + 200 / 68);
	assert.deepEqual(sorted, ['depth', 'depth']);

	tweens[1].onComplete();
	assert.equal(completed, true);
	assert.deepEqual(sorted, ['depth', 'depth', 'depth']);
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

test('lose development cheat shows the defeat window', () => {
	let lossesShown = 0;
	const target = {};
	const game = {
		scene: {
			getScene: () => ({ showLose: () => { lossesShown += 1; } }),
		},
	};

	registerDevCheats(game, target);

	assert.equal(target.lose, 'Defeat window shown.');
	assert.equal(lossesShown, 1);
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

test('notifies every subscriber when global audio settings change', () => {
	const original = getGlobalAudioSettings();
	const updates = [];
	const unsubscribe = subscribeToAudioSettings((settings) => {
		updates.push(settings);
	});

	updateGlobalAudioSettings({ musicEnabled: !original.musicEnabled });
	assert.equal(getGlobalAudioSettings().musicEnabled, !original.musicEnabled);
	assert.equal(updates.at(-1).musicEnabled, !original.musicEnabled);

	unsubscribe();
	updateGlobalAudioSettings(original);
	assert.equal(updates.length, 1);
});

test('loads, switches, and saves localization settings', () => {
	const values = new Map([[LANGUAGE_SETTING_KEY, 'uk']]);
	const storage = {
		getItem: (key) => values.get(key) ?? null,
		setItem: (key, value) => values.set(key, value),
	};
	const localization = new Localization(storage);
	localization.setDictionaries({
		en: { menu: 'MENU', language: 'LANGUAGE' },
		uk: { menu: 'МЕНЮ', language: 'МОВА' },
	});

	assert.equal(localization.locale, 'uk');
	assert.equal(localization.t('menu'), 'МЕНЮ');
	assert.equal(localization.toggleLocale(), 'en');
	assert.equal(localization.t('language'), 'LANGUAGE');
	assert.equal(values.get(LANGUAGE_SETTING_KEY), 'en');
});

test('notifies localization subscribers and supports unsubscribe', () => {
	const localization = new Localization({
		getItem: () => 'en',
		setItem: () => {},
	});
	const locales = [];
	const unsubscribe = localization.subscribe((locale) => locales.push(locale));

	localization.toggleLocale();
	unsubscribe();
	localization.toggleLocale();

	assert.deepEqual(locales, ['uk']);
});

test('falls back to English when a translation is missing', () => {
	const localization = new Localization({ getItem: () => 'uk' });
	localization.setDictionaries({
		en: { close: 'CLOSE' },
		uk: {},
	});

	assert.equal(localization.t('close'), 'CLOSE');
});

test('flow controller moves a selected player unit and starts the CPU turn', () => {
	const model = new GameModel();
	const player = model.getUnitAt(2, 3);
	model.selectedUnit = player;
	const events = [];
	const completions = [];
	const board = {
		clearSelections: () => events.push('clearSelections'),
		showSelectionArea: () => {},
		whiteSelections: new Map(),
		redSelections: new Map(),
		hideUnit: () => {},
		moveUnit: (unit, onComplete) => {
			events.push(`move:${unit.id}`);
			completions.push(onComplete);
		},
	};
	const hud = {
		isModalOpen: () => false,
		update: () => events.push('updateHud'),
		showInfo: () => {},
	};
	const audio = { playSfx: (key) => events.push(`sfx:${key}`) };
	const flow = new GameFlowController(model, board, hud, audio);

	flow.handleTileClick(4, 3);

	assert.equal(model.getUnitAt(4, 3), player);
	assert.equal(model.selectedUnit, null);
	assert.deepEqual(events, [
		'sfx:move',
		'clearSelections',
		'updateHud',
		'move:1',
	]);
	assert.equal(flow.locked, true);

	completions.shift()();

	assert.ok(events.includes('move:3'));
	completions.shift()();
	assert.equal(flow.locked, false);
});

test('flow controller blocks board interaction while a turn is animating', () => {
	const model = new GameModel();
	model.selectedUnit = model.getUnitAt(2, 3);
	const board = {
		clearSelections: () => assert.fail('selections should not change'),
		showSelectionArea: () => assert.fail('selections should not be shown'),
		whiteSelections: new Map(),
		redSelections: new Map(),
	};
	const flow = new GameFlowController(
		model,
		board,
		{ isModalOpen: () => false },
		{ playSfx: () => assert.fail('sound should not play') },
	);
	flow.locked = true;

	flow.handleTileClick(4, 3);

	assert.deepEqual([model.selectedUnit.x, model.selectedUnit.y], [2, 3]);
});

test('flow controller shows victory without available CPU units', () => {
	const model = new GameModel();
	for (const unit of model.getUnitsByTeam(1)) model.captureUnit(unit);
	const sounds = [];
	let info = null;
	let outcome = null;
	const flow = new GameFlowController(
		model,
		{},
		{ showInfo: (message, shownOutcome) => {
			info = message;
			outcome = shownOutcome;
		} },
		{ playSfx: (key) => sounds.push(key) },
	);

	flow.makeCpuMove();

	assert.equal(sounds.includes('victory'), true);
	assert.equal(info, 'You win!');
	assert.equal(outcome, 'win');
	assert.equal(flow.locked, false);
});

test('flow controller shows level selection guidance after final victory', () => {
	const model = new GameModel(4);
	for (const unit of model.getUnitsByTeam(1)) model.captureUnit(unit);
	let info = null;
	const flow = new GameFlowController(
		model,
		{},
		{ showInfo: (message) => { info = message; } },
		{ playSfx: () => {} },
	);

	flow.showWin();

	assert.equal(info, 'You win!');
});

test('flow controller shows defeat with sound', () => {
	const sounds = [];
	let info = null;
	let outcome = null;
	const flow = new GameFlowController(
		new GameModel(),
		{},
		{ showInfo: (message, shownOutcome) => {
			info = message;
			outcome = shownOutcome;
		} },
		{ playSfx: (key) => sounds.push(key) },
	);
	flow.locked = true;

	flow.showLose();

	assert.deepEqual(sounds, ['defeat']);
	assert.match(info, /^You lost!/);
	assert.equal(outcome, 'lose');
	assert.equal(flow.locked, false);
});
