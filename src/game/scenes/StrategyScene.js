import Phaser from 'phaser';
import { BACKGROUND_COLOR, DEPTH } from '../config/sceneConfig.js';
import {
	BASE_HEIGHT,
	BASE_WIDTH,
	LANDSCAPE_HEIGHT,
	LANDSCAPE_HEADROOM,
	LANDSCAPE_WIDTH,
	calculateSceneLayout,
} from '../config/sceneLayout.js';
import {
	STRATEGY_BUILDING_COLORS,
	STRATEGY_LORD_FLAG_SCALES,
	STRATEGY_LORD_FLAGS_LAYOUT,
	STRATEGY_LORD_TURN_ORDER,
	STRATEGY_MAP,
} from '../config/strategyMap.js';
import { BUILDING_TYPES } from '../model/data.js';
import { globalLocalization, LOCALES } from '../settings/localization.js';
import { GameAudio } from '../view/GameAudio.js';

const STRATEGY_FIELD_LANDSCAPE_OFFSET_Y = -24;
const STRATEGY_FIELD_PORTRAIT_OFFSET_Y = 170;
const STRATEGY_PLANE_WIDTH = 278;
const STRATEGY_PLANE_HEIGHT = 190;
const STRATEGY_PLANE_ORIGIN_Y = 80 / STRATEGY_PLANE_HEIGHT;
const STRATEGY_BUILDING_SURFACE_OFFSET = 34.1;

export class StrategyScene extends Phaser.Scene {
	constructor() {
		super('strategy');
		this.localization = globalLocalization;
		this.audioController = new GameAudio(this, 'strategy-theme');
	}

	init(data = {}) {
		const selectedColor = data.teamColors?.player;
		this.activeLord = STRATEGY_LORD_TURN_ORDER.includes(selectedColor)
			? selectedColor
			: STRATEGY_LORD_TURN_ORDER[0];
	}

	preload() {
		this.load.json('strategy-sheets-data', 'spritesheets/sheets.json');
		this.load.image('strategy-buildings-sheet', 'spritesheets/buildings.png');
		this.load.image('strategy-ui-sheet', 'spritesheets/ui.png');
		this.load.audioSprite('game-sounds', 'sounds/sound-sprite.json');
		for (const locale of LOCALES) {
			this.load.json(`locale-${locale}`, `locales/${locale}.json`);
		}
	}

	create() {
		this.children.removeAll(true);
		this.registerAtlasFrames();
		this.localization.setDictionaries(Object.fromEntries(
			LOCALES.map((locale) => [
				locale,
				this.cache.json.get(`locale-${locale}`),
			]),
		));
		document.documentElement.lang = this.localization.locale;
		document.title = this.localization.t('gameTitle');

		this.backdrop = this.add.rectangle(
			0,
			0,
			BASE_WIDTH,
			BASE_HEIGHT,
			BACKGROUND_COLOR,
		).setOrigin(0);
		this.fieldRoot = this.add.container(0, 0);
		this.topHud = this.add.container(0, 0).setDepth(DEPTH.hud);
		this.middleHud = this.add.container(0, 0).setDepth(DEPTH.panel);
		this.bottomHud = this.add.container(0, 0).setDepth(DEPTH.hud);
		this.drawField();
		this.drawLordFlags();
		this.drawHud();
		this.audioController.create();
		this.unsubscribeLocalization = this.localization.subscribe(() => {
			document.documentElement.lang = this.localization.locale;
			document.title = this.localization.t('gameTitle');
			this.menuButtonText.setText(this.localization.t('menu'));
		});
		this.layoutScene();

		this.scale.on('resize', this.layoutScene, this);
		this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
			this.unsubscribeLocalization();
			this.scale.off('resize', this.layoutScene, this);
		});
		this.hideLoader();
	}

	drawField() {
		for (let y = 1; y <= STRATEGY_MAP.rows; y += 1) {
			for (let x = 1; x <= STRATEGY_MAP.columns; x += 1) {
				const position = this.structurePosition(x, y);
				const plane = this.add.image(
					position.x,
					position.y,
					'strategy-buildings-sheet',
					'buildings/display/empty-plane.png',
				)
					.setOrigin(0.5, STRATEGY_PLANE_ORIGIN_Y)
					.setDisplaySize(
						STRATEGY_MAP.tileWidth,
						STRATEGY_MAP.tileWidth
							* STRATEGY_PLANE_HEIGHT
							/ STRATEGY_PLANE_WIDTH,
					)
					.setDepth(DEPTH.ground + (x + y) / 1000);
				this.fieldRoot.add(plane);
			}
		}

		for (const structure of STRATEGY_MAP.structures) {
			this.validateStructure(structure);
			const position = this.structurePosition(structure.x, structure.y);
			const building = this.add.image(
				position.x,
				position.y,
				'strategy-buildings-sheet',
				`buildings/${structure.color}/${structure.type}.png`,
			)
				.setOrigin(0.5, 1)
				.setScale(0.6)
				.setY(position.y + STRATEGY_BUILDING_SURFACE_OFFSET)
				.setDepth(DEPTH.units + position.y);
			this.fieldRoot.add(building);
		}
	}

	drawLordFlags() {
		this.lordFlags = new Map();
		this.lordFlagsRoot = this.add.container(
			0,
			STRATEGY_LORD_FLAGS_LAYOUT.blockY,
		).setDepth(DEPTH.hud);

		for (const [index, color] of STRATEGY_LORD_TURN_ORDER.entries()) {
			const flag = this.add.image(
				index,
				STRATEGY_LORD_FLAGS_LAYOUT.top,
				'strategy-ui-sheet',
				`ui/lords/${color}.png`,
			)
				.setOrigin(0.5, 0);
			this.lordFlagsRoot.add(flag);
			this.lordFlags.set(color, flag);
		}
		this.fieldRoot.add(this.lordFlagsRoot);
		this.setActiveLord(this.activeLord);
	}

	setActiveLord(color) {
		if (!STRATEGY_LORD_TURN_ORDER.includes(color)) {
			throw new RangeError(`Unknown strategy lord color: ${color}`);
		}
		this.activeLord = color;
		for (const [flagColor, flag] of this.lordFlags) {
			const active = flagColor === color;
			flag
				.setScale(
					active
						? STRATEGY_LORD_FLAG_SCALES.active
						: STRATEGY_LORD_FLAG_SCALES.inactive,
				)
				.setDepth(active ? 2 : 1);
		}
		this.layoutLordFlags();
	}

	layoutLordFlags() {
		const flags = STRATEGY_LORD_TURN_ORDER.map((color) =>
			this.lordFlags.get(color)
		);
		const occupiedWidth = STRATEGY_MAP.columns * STRATEGY_MAP.tileWidth
			* STRATEGY_LORD_FLAGS_LAYOUT.horizontalCoverage;
		const flagWidth = flags.reduce((total, flag) => total + flag.displayWidth, 0);
		const gap = (occupiedWidth - flagWidth) / (flags.length - 1);
		let left = (STRATEGY_MAP.columns * STRATEGY_MAP.tileWidth - occupiedWidth) / 2;

		for (const flag of flags) {
			flag.x = left + flag.displayWidth / 2;
			left += flag.displayWidth + gap;
		}
	}

	drawHud() {
		this.sprite(
			this.topHud,
			'ui/panel.png',
			0,
			0,
			DEPTH.panel,
		);
		this.sprite(
			this.topHud,
			'ui/logo.png',
			0,
			6,
			DEPTH.panel,
		).setScale(0.45);
		this.sprite(
			this.middleHud,
			'ui/panel.png',
			0,
			0,
			DEPTH.panel,
		);
		const bottomPanel = this.sprite(
			this.bottomHud,
			'ui/panel.png',
			0,
			0,
			DEPTH.panel,
		);

		const button = this.sprite(
			this.bottomHud,
			'ui/button.png',
			0,
			0,
			DEPTH.controls,
		).setInteractive({ useHandCursor: true });
		this.menuButton = button;
		this.bottomPanel = bottomPanel;
		const text = this.add.text(0, 0, this.localization.t('menu'), {
			color: '#000000',
			fontFamily: 'Arial',
			fontSize: '18px',
			fontStyle: 'bold',
		}).setOrigin(0.5).setDepth(DEPTH.controls + 1);
		this.menuButtonText = text;
		this.bottomHud.add(text);
		button.on('pointerdown', () => {
			this.audioController.playSfx('button', 0.35);
			this.scene.start('mode-select');
		});
		button.on('pointerover', () => button.setTint(0xeeeeee));
		button.on('pointerout', () => button.clearTint());
	}

	layoutScene() {
		const layout = calculateSceneLayout(this.scale.width, this.scale.height);
		const width = layout.landscape ? LANDSCAPE_WIDTH : BASE_WIDTH;
		const height = layout.landscape ? LANDSCAPE_HEIGHT : BASE_HEIGHT;
		const blockX = layout.landscape ? layout.boardX : layout.x;
		const blockY = layout.landscape
			? layout.boardY - LANDSCAPE_HEADROOM * layout.scale
			: layout.y;
		const fieldOffsetY = (
			layout.landscape
				? STRATEGY_FIELD_LANDSCAPE_OFFSET_Y
				: STRATEGY_FIELD_PORTRAIT_OFFSET_Y
		) * layout.scale;

		this.backdrop
			.setPosition(blockX, blockY)
			.setSize(width, height)
			.setScale(layout.scale);
		this.fieldRoot
			.setPosition(blockX, blockY + fieldOffsetY)
			.setScale(layout.scale);

		if (layout.landscape) {
			const bottomY = blockY
				+ (LANDSCAPE_HEIGHT - this.bottomPanel.height / 2) * layout.scale;
			const hudX = layout.hudX + 272 * layout.scale;
			this.topHud
				.setPosition(
					hudX,
					blockY + this.bottomPanel.height / 2 * layout.scale,
				)
				.setScale(layout.scale);
			this.middleHud
				.setPosition(hudX, blockY + LANDSCAPE_HEIGHT / 2 * layout.scale)
				.setScale(layout.scale)
				.setVisible(true);
			this.bottomHud
				.setPosition(hudX, bottomY)
				.setScale(layout.scale);
		} else {
			const bottomY = layout.y
				+ (BASE_HEIGHT - this.bottomPanel.height / 2) * layout.scale;
			this.middleHud.setVisible(false);
			this.topHud
				.setPosition(
					layout.x + 272 * layout.scale,
					layout.y + this.bottomPanel.height / 2 * layout.scale,
				)
				.setScale(layout.scale);
			this.bottomHud
				.setPosition(layout.x + 272 * layout.scale, bottomY)
				.setScale(layout.scale);
		}
	}

	structurePosition(x, y) {
		const zeroBasedX = x - 1;
		const zeroBasedY = y - 1;
		return {
			x: STRATEGY_MAP.originX
				+ (zeroBasedX - zeroBasedY) * STRATEGY_MAP.tileWidth / 2,
			y: STRATEGY_MAP.originY
				+ (zeroBasedX + zeroBasedY) * STRATEGY_MAP.tileHeight / 2,
		};
	}

	validateStructure(structure) {
		const type = BUILDING_TYPES.find(({ assetName }) =>
			assetName === structure.type
		);
		if (!type) {
			throw new RangeError(`Unknown strategy structure type: ${structure.type}`);
		}
		if (!STRATEGY_BUILDING_COLORS.includes(structure.color)) {
			throw new RangeError(`Unknown strategy structure color: ${structure.color}`);
		}
		if (
			structure.x < 1
			|| structure.x > STRATEGY_MAP.columns
			|| structure.y < 1
			|| structure.y > STRATEGY_MAP.rows
		) {
			throw new RangeError(
				`Strategy structure "${structure.type}" is outside the field`,
			);
		}
	}

	registerAtlasFrames() {
		const definitions = this.cache.json.get('strategy-sheets-data');
		for (const sheetName of ['buildings', 'ui']) {
			const texture = this.textures.get(`strategy-${sheetName}-sheet`);
			for (const [alias, frame] of Object.entries(definitions[sheetName])) {
				if (!texture.has(alias)) {
					texture.add(
						alias,
						0,
						frame.sx,
						frame.sy,
						frame.tileW,
						frame.tileH,
					);
				}
			}
		}
	}

	sprite(group, asset, x, y, depth) {
		const sprite = this.add.image(x, y, 'strategy-ui-sheet', asset)
			.setDepth(depth);
		group.add(sprite);
		return sprite;
	}

	hideLoader() {
		const holder = document.querySelector('#loaderHolder');
		if (holder) holder.style.display = 'none';
	}
}
