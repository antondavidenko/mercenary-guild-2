import Phaser from 'phaser';
import { BACKGROUND_COLOR, DEPTH } from '../config/sceneConfig.js';
import {
	BASE_HEIGHT,
	BASE_WIDTH,
	calculateModeSelectLayout,
} from '../config/sceneLayout.js';
import {
	loadDifficulty,
	nextDifficulty,
	saveDifficulty,
} from '../settings/difficulty.js';
import {
	loadFieldType,
	nextFieldType,
	saveFieldType,
} from '../settings/fieldTypes.js';
import { globalLocalization, LOCALES } from '../settings/localization.js';
import { subscribeToAudioSettings } from '../settings/audioSettings.js';
import {
	TEAM_COLOR_VALUES,
	loadTeamColors,
	nextTeamColor,
	saveTeamColors,
} from '../settings/teamColors.js';
import { GameAudio } from '../view/GameAudio.js';

export class ModeSelectScene extends Phaser.Scene {
	constructor() {
		super('mode-select');
		this.localization = globalLocalization;
		this.audioController = new GameAudio(this, 'medieval-theme');
	}

	init(data = {}) {
		this.initialScreen = data.screen ?? 'default';
	}

	preload() {
		this.load.json('mode-select-sheets-data', 'spritesheets/sheets.json');
		this.load.image('mode-select-ui-sheet', 'spritesheets/ui.png');
		this.load.audioSprite('game-sounds', 'sounds/sound-sprite.json');
		for (const locale of LOCALES) {
			this.load.json(`locale-${locale}`, `locales/${locale}.json`);
		}
	}

	create() {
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
		this.root = this.add.container(0, 0);
		this.teamColors = loadTeamColors();
		this.fieldType = loadFieldType();
		this.difficulty = loadDifficulty();
		this.drawBackground();
		this.drawDefaultScreen();
		this.drawTacticalScreen();
		this.drawStrategyScreen();
		this.drawOptionsScreen();
		this.audioController.create();
		this.layoutScene();
		this.unsubscribeLocalization = this.localization.subscribe(() => {
			this.updatePageLocalization();
			this.updateLocalizedText();
		});
		this.unsubscribeAudioSettings = subscribeToAudioSettings(() => {
			this.updateOptionsText();
		});
		if (this.initialScreen === 'levels') {
			this.openLevelSelect();
		}

		this.scale.on('resize', this.layoutScene, this);
		this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
			this.unsubscribeLocalization();
			this.unsubscribeAudioSettings();
			this.scale.off('resize', this.layoutScene, this);
		});
		this.hideLoader();
	}

	drawBackground() {
		this.backgroundPanels = [];
		for (let index = 0; index < Math.ceil(BASE_HEIGHT / 205); index += 1) {
			const leftPanel = this.sprite(
				this.root,
				'ui/panel.png',
				272,
				102.5 + index * 205,
				DEPTH.panel,
			);
			const rightPanel = this.sprite(
				this.root,
				'ui/panel.png',
				816,
				102.5 + index * 205,
				DEPTH.panel,
			);
			this.backgroundPanels.push({ leftPanel, rightPanel, index });
		}
		this.logo = this.sprite(this.root, 'ui/logo.png', 272, 116, DEPTH.panel)
			.setScale(0.45);
	}

	drawDefaultScreen() {
		this.defaultScreen = this.add.container(0, 0).setDepth(DEPTH.controls);
		this.root.add(this.defaultScreen);

		this.tacticalButton = this.createButton(
			this.defaultScreen,
			'tacticalChallenge',
			272,
			350,
			() => this.openTactical(),
		);
		this.strategyButton = this.createButton(
			this.defaultScreen,
			'strategyChallenge',
			272,
			440,
			() => this.openStrategy(),
		);
		this.optionsButton = this.createButton(
			this.defaultScreen,
			'options',
			272,
			530,
			() => this.openOptions(),
		);
	}

	drawTacticalScreen() {
		this.tacticalScreen = this.add.container(0, 0).setDepth(DEPTH.controls);
		this.root.add(this.tacticalScreen);

		this.playerColorButton = this.createColorButton(
			this.tacticalScreen,
			'playerColor',
			272,
			280,
			() => this.cycleTeamColor('player'),
			'player',
		);
		this.enemyColorButton = this.createColorButton(
			this.tacticalScreen,
			'enemyColor',
			272,
			370,
			() => this.cycleTeamColor('enemy'),
			'enemy',
		);
		this.fieldTypeButton = this.createButton(
			this.tacticalScreen,
			'fieldType',
			272,
			460,
			() => this.cycleFieldType(),
		);
		this.nextButton = this.createButton(
			this.tacticalScreen,
			'next',
			272,
			575,
			() => this.openLevelSelect(),
		);
		this.backButton = this.createButton(
			this.tacticalScreen,
			'back',
			272,
			665,
			() => this.closeTactical(),
			'unused/button_small.png',
		);
		this.backButton.button.setScale(0.7);
		this.tacticalScreen.setVisible(false);

		this.levelSelectScreen = this.add.container(0, 0)
			.setDepth(DEPTH.controls);
		this.root.add(this.levelSelectScreen);
		this.levelButtons = [];
		for (let index = 0; index < 5; index += 1) {
			const button = this.createButton(
				this.levelSelectScreen,
				'level',
				272,
				300 + index * 65,
				() => this.startBattle(index),
			);
			button.replacements = { number: index + 1 };
			this.levelButtons.push(button);
		}
		this.levelBackButton = this.createButton(
			this.levelSelectScreen,
			'back',
			272,
			665,
			() => this.openTactical(),
			'unused/button_small.png',
		);
		this.levelBackButton.button.setScale(0.7);
		this.levelSelectScreen.setVisible(false);
	}

	drawStrategyScreen() {
		this.strategyScreen = this.add.container(0, 0).setDepth(DEPTH.controls);
		this.root.add(this.strategyScreen);

		this.strategyPlayerColorButton = this.createColorButton(
			this.strategyScreen,
			'playerColor',
			272,
			300,
			() => this.cycleTeamColor('player'),
			'player',
		);
		this.difficultyButton = this.createButton(
			this.strategyScreen,
			'difficulty',
			272,
			390,
			() => this.cycleDifficulty(),
		);
		this.strategyStartButton = this.createButton(
			this.strategyScreen,
			'start',
			272,
			505,
			() => this.startStrategy(),
		);
		this.strategyBackButton = this.createButton(
			this.strategyScreen,
			'back',
			272,
			595,
			() => this.closeStrategy(),
			'unused/button_small.png',
		);
		this.strategyBackButton.button.setScale(0.7);
		this.strategyScreen.setVisible(false);
	}

	drawOptionsScreen() {
		this.optionsScreen = this.add.container(0, 0).setDepth(DEPTH.window);
		this.root.add(this.optionsScreen);
		this.sprite(
			this.optionsScreen,
			'ui/window_small.png',
			272,
			490,
			DEPTH.window,
		).setScale(1, 1.25);

		this.musicButton = this.createButton(
			this.optionsScreen,
			'music',
			272,
			390,
			() => {
				this.audioController.toggleMusic();
				this.updateOptionsText();
			},
		);
		this.sfxButton = this.createButton(
			this.optionsScreen,
			'sfx',
			272,
			455,
			() => {
				this.audioController.toggleSfx();
				this.updateOptionsText();
			},
		);
		this.languageButton = this.createButton(
			this.optionsScreen,
			'language',
			272,
			520,
			() => this.localization.toggleLocale(),
		);
		this.closeOptionsButton = this.createButton(
			this.optionsScreen,
			'close',
			272,
			585,
			() => this.closeOptions(),
			'unused/button_small.png',
		);
		this.closeOptionsButton.button.setScale(0.7);
		this.closeOptions();
		this.updateLocalizedText();
	}

	createButton(group, localizationKey, x, y, callback, asset = 'ui/button.png') {
		const button = this.sprite(
			group,
			asset,
			x,
			y,
			DEPTH.controls,
		).setInteractive({ useHandCursor: true });
		const text = this.add.text(x, y, '', {
			color: '#000000',
			fontFamily: 'Arial',
			fontSize: '18px',
			fontStyle: 'bold',
		}).setOrigin(0.5).setDepth(DEPTH.controls + 1);
		group.add(text);
		const control = { button, text, localizationKey };

		button.on('pointerdown', () => {
			callback();
			this.audioController.playSfx('button', 0.35);
		});
		button.on('pointerover', () => button.setTint(0xeeeeee));
		button.on('pointerout', () => button.clearTint());
		return control;
	}

	createColorButton(group, localizationKey, x, y, callback, team) {
		const control = this.createButton(
			group,
			localizationKey,
			x,
			y,
			callback,
		);
		control.text.setX(x - 35);
		const indicator = this.add.circle(
			x + 92,
			y,
			12,
			TEAM_COLOR_VALUES[this.teamColors[team]],
		)
			.setStrokeStyle(3, 0x000000)
			.setDepth(DEPTH.controls + 1)
			.setInteractive({ useHandCursor: true });
		indicator.on('pointerdown', () => {
			callback();
			this.audioController.playSfx('button', 0.35);
		});
		group.add(indicator);
		control.indicator = indicator;
		control.team = team;
		return control;
	}

	openTactical() {
		this.defaultScreen.setVisible(false);
		this.optionsScreen.setVisible(false);
		this.levelSelectScreen.setVisible(false);
		this.strategyScreen.setVisible(false);
		this.tacticalScreen.setVisible(true);
	}

	openLevelSelect() {
		this.defaultScreen.setVisible(false);
		this.optionsScreen.setVisible(false);
		this.tacticalScreen.setVisible(false);
		this.strategyScreen.setVisible(false);
		this.levelSelectScreen.setVisible(true);
	}

	closeTactical() {
		this.tacticalScreen.setVisible(false);
		this.levelSelectScreen.setVisible(false);
		this.optionsScreen.setVisible(false);
		this.strategyScreen.setVisible(false);
		this.defaultScreen.setVisible(true);
	}

	openStrategy() {
		this.defaultScreen.setVisible(false);
		this.tacticalScreen.setVisible(false);
		this.levelSelectScreen.setVisible(false);
		this.optionsScreen.setVisible(false);
		this.strategyScreen.setVisible(true);
	}

	closeStrategy() {
		this.strategyScreen.setVisible(false);
		this.defaultScreen.setVisible(true);
	}

	startStrategy() {
		this.scene.start('strategy', {
			teamColors: { ...this.teamColors },
			difficulty: this.difficulty,
		});
	}

	startBattle(levelId) {
		this.scene.start('battle', {
			levelId,
			teamColors: { ...this.teamColors },
			fieldType: this.fieldType,
		});
	}

	cycleTeamColor(team) {
		const otherTeam = team === 'player' ? 'enemy' : 'player';
		this.teamColors[team] = nextTeamColor(
			this.teamColors[team],
			this.teamColors[otherTeam],
		);
		saveTeamColors(this.teamColors);
		this.updateTeamColorIndicators();
	}

	cycleFieldType() {
		this.fieldType = nextFieldType(this.fieldType);
		saveFieldType(this.fieldType);
		this.updateFieldTypeText();
	}

	updateFieldTypeText() {
		this.fieldTypeButton.text.setText(
			`${this.localization.t('fieldType')}: ${this.localization.t(`field.${this.fieldType}`)}`,
		);
	}

	updateDifficultyText() {
		this.difficultyButton.text.setText(
			`${this.localization.t('difficulty')}: ${this.localization.t(`difficulty.${this.difficulty}`)}`,
		);
	}

	cycleDifficulty() {
		this.difficulty = nextDifficulty(this.difficulty);
		saveDifficulty(this.difficulty);
		this.updateDifficultyText();
	}

	updateTeamColorIndicators() {
		for (const control of [
			this.playerColorButton,
			this.enemyColorButton,
			this.strategyPlayerColorButton,
		]) {
			control.indicator.setFillStyle(
				TEAM_COLOR_VALUES[this.teamColors[control.team]],
			);
		}
	}

	openOptions() {
		this.defaultScreen.setVisible(false);
		this.tacticalScreen.setVisible(false);
		this.levelSelectScreen.setVisible(false);
		this.strategyScreen.setVisible(false);
		this.optionsScreen.setVisible(true);
	}

	closeOptions() {
		this.defaultScreen.setVisible(true);
		this.tacticalScreen.setVisible(false);
		this.levelSelectScreen.setVisible(false);
		this.strategyScreen.setVisible(false);
		this.optionsScreen.setVisible(false);
	}

	updateOptionsText() {
		this.musicButton.text.setText(
			`${this.localization.t('music')}: ${this.localization.t(this.audioController.musicEnabled ? 'on' : 'off')}`,
		);
		this.sfxButton.text.setText(
			`${this.localization.t('sfx')}: ${this.localization.t(this.audioController.sfxEnabled ? 'on' : 'off')}`,
		);
	}

	updatePageLocalization() {
		document.documentElement.lang = this.localization.locale;
		document.title = this.localization.t('gameTitle');
	}

	updateLocalizedText() {
		for (const control of [
			this.tacticalButton,
			this.strategyButton,
			this.optionsButton,
			this.playerColorButton,
			this.enemyColorButton,
			this.fieldTypeButton,
			this.nextButton,
			this.backButton,
			this.levelBackButton,
			...this.levelButtons,
			this.strategyPlayerColorButton,
			this.strategyStartButton,
			this.strategyBackButton,
		]) {
			control.text.setText(this.localization.t(
				control.localizationKey,
				control.replacements,
			));
		}
		this.languageButton.text.setText(this.localization.t('language'));
		this.closeOptionsButton.text.setText(this.localization.t('close'));
		this.updateFieldTypeText();
		this.updateDifficultyText();
		this.updateTeamColorIndicators();
		this.updateOptionsText();
	}

	layoutScene() {
		const layout = calculateModeSelectLayout(
			this.scale.width,
			this.scale.height,
		);
		const x = layout.landscape ? layout.rootX : layout.x;
		const y = layout.landscape ? layout.rootY : layout.y;
		this.root.setPosition(x, y).setScale(layout.scale);
		this.backdrop.setPosition(x, y).setSize(layout.width, layout.height)
			.setScale(layout.scale);
		this.logo.setPosition(layout.logoX, layout.logoY);

		for (const screen of [
			this.defaultScreen,
			this.tacticalScreen,
			this.levelSelectScreen,
			this.strategyScreen,
			this.optionsScreen,
		]) {
			screen.setPosition(layout.contentX, layout.contentY);
		}

		const visiblePanelRows = Math.ceil(layout.height / 205);
		for (const { leftPanel, rightPanel, index } of this.backgroundPanels) {
			leftPanel.setVisible(index < visiblePanelRows);
			rightPanel.setVisible(layout.landscape && index < visiblePanelRows);
		}
	}

	registerAtlasFrames() {
		const definitions = this.cache.json.get('mode-select-sheets-data');
		const texture = this.textures.get('mode-select-ui-sheet');
		for (const [alias, frame] of Object.entries(definitions.ui)) {
			if (!texture.has(alias)) {
				texture.add(alias, 0, frame.sx, frame.sy, frame.tileW, frame.tileH);
			}
		}
	}

	sprite(group, asset, x, y, depth) {
		const sprite = this.add.image(
			x,
			y,
			'mode-select-ui-sheet',
			asset,
		).setDepth(depth);
		group.add(sprite);
		return sprite;
	}

	hideLoader() {
		const holder = document.querySelector('#loaderHolder');
		if (holder) holder.style.display = 'none';
	}
}
