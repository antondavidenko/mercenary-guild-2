import Phaser from 'phaser';
import { BACKGROUND_COLOR } from '../config/sceneConfig.js';
import {
	BASE_HEIGHT,
	BASE_WIDTH,
	LANDSCAPE_HEIGHT,
	LANDSCAPE_HEADROOM,
	LANDSCAPE_WIDTH,
	calculateSceneLayout,
} from '../config/sceneLayout.js';
import { GameFlowController } from '../model/GameFlowController.js';
import { GameModel } from '../model/GameModel.js';
import {
	loadFieldType,
} from '../settings/fieldTypes.js';
import { globalLocalization, LOCALES } from '../settings/localization.js';
import { loadTeamColors } from '../settings/teamColors.js';
import { GameAudio } from '../view/GameAudio.js';
import { GameBoardView } from '../view/GameBoardView.js';
import { GameHud } from '../view/GameHud.js';

export class BattleScene extends Phaser.Scene {
	constructor() {
		super('battle');
		this.currentLevel = 0;
		this.audioController = new GameAudio(this, 'battle-theme');
		this.localization = globalLocalization;
	}

	init(data = {}) {
		this.currentLevel = data.levelId ?? 0;
		if (data.teamColors) {
			this.teamColors = { ...data.teamColors };
		}
		if (data.fieldType) {
			this.fieldType = data.fieldType;
		}
	}

	preload() {
		const loader = document.querySelector('#loaderHolder');
		if (loader) loader.style.display = 'block';

		this.load.json('sheets-data', 'spritesheets/sheets.json');
		for (const locale of LOCALES) {
			this.load.json(`locale-${locale}`, `locales/${locale}.json`);
		}
		for (const name of ['field', 'units', 'ui']) {
			this.load.image(`${name}-sheet`, `spritesheets/${name}.png`);
		}
		this.load.audioSprite('game-sounds', 'sounds/sound-sprite.json');

		this.load.on('progress', (progress) => {
			const completed = Math.ceil(progress * 10);
			for (let index = 1; index <= 10; index += 1) {
				const active = document.querySelector(`#p${index}active`);
				const inactive = document.querySelector(`#p${index}pasive`);
				active?.style.setProperty('display', index <= completed ? 'block' : 'none');
				inactive?.style.setProperty('display', index > completed ? 'block' : 'none');
			}
		});
	}

	create() {
		this.children.removeAll(true);
		this.layoutBackdrop = this.add.rectangle(
			0,
			0,
			BASE_WIDTH,
			BASE_HEIGHT,
			BACKGROUND_COLOR,
		)
			.setOrigin(0);
		this.registerAtlasFrames();
		this.localization.setDictionaries(Object.fromEntries(
			LOCALES.map((locale) => [
				locale,
				this.cache.json.get(`locale-${locale}`),
			]),
		));
		this.updatePageLocalization();
		this.model = new GameModel(
			this.currentLevel,
			Math.random,
			this.teamColors ?? loadTeamColors(),
		);
		this.teamColors = { ...this.model.teamColors };
		this.fieldType = this.fieldType ?? loadFieldType();
		this.board = new GameBoardView(this, this.model, this.fieldType);
		this.hud = new GameHud(this, this.model, {
			onRestart: () => this.restartLevel(),
			onLevelChange: (levelId) => this.scene.restart({ levelId }),
			onOpenLevels: () => this.scene.start('mode-select', {
				screen: 'levels',
			}),
			onNextLevel: () => this.scene.restart({
				levelId: this.currentLevel + 1,
			}),
			onToggleMusic: () => this.audioController.toggleMusic(),
			onToggleSfx: () => this.audioController.toggleSfx(),
			isMusicEnabled: () => this.audioController.musicEnabled,
			isSfxEnabled: () => this.audioController.sfxEnabled,
			playSfx: (...args) => this.audioController.playSfx(...args),
			localization: this.localization,
			onToggleLocale: () => {
				this.localization.toggleLocale();
				this.updatePageLocalization();
			},
		});
		this.flow = new GameFlowController(
			this.model,
			this.board,
			this.hud,
			this.audioController,
			this.localization,
		);

		this.board.create((x, y) => this.flow.handleTileClick(x, y));
		this.hud.create();
		this.audioController.create();
		this.unsubscribeLocalization = this.localization.subscribe(() => {
			this.updatePageLocalization();
			this.hud.updateLocalizedText();
		});
		this.layoutScene();
		this.scale.on('resize', this.layoutScene, this);
		this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
			this.unsubscribeLocalization();
			this.scale.off('resize', this.layoutScene, this);
		});
		this.hideLoader();
	}

	layoutScene() {
		const layout = calculateSceneLayout(this.scale.width, this.scale.height);
		const width = layout.landscape ? LANDSCAPE_WIDTH : BASE_WIDTH;
		const height = layout.landscape ? LANDSCAPE_HEIGHT : BASE_HEIGHT;
		const x = layout.landscape ? layout.boardX : layout.x;
		const y = layout.landscape
			? layout.boardY - LANDSCAPE_HEADROOM * layout.scale
			: layout.y;
		this.layoutBackdrop.setPosition(x, y).setSize(width, height).setScale(layout.scale);
		this.board.layout(layout);
		this.hud.layout(layout);
	}

	showWin() {
		this.flow?.showWin();
	}

	showLose() {
		this.flow?.showLose();
	}

	registerAtlasFrames() {
		const definitions = this.cache.json.get('sheets-data');
		for (const [sheetName, frames] of Object.entries(definitions)) {
			const texture = this.textures.get(`${sheetName}-sheet`);
			for (const [alias, frame] of Object.entries(frames)) {
				if (!texture.has(alias)) {
					texture.add(alias, 0, frame.sx, frame.sy, frame.tileW, frame.tileH);
				}
			}
		}
	}

	restartLevel() {
		this.scene.restart({ levelId: this.currentLevel });
	}

	updatePageLocalization() {
		document.documentElement.lang = this.localization.locale;
		document.title = this.localization.t('gameTitle');
	}

	hideLoader() {
		const holder = document.querySelector('#loaderHolder');
		if (holder) holder.style.display = 'none';
	}
}
