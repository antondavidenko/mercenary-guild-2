import Phaser from 'phaser';
import { DEPTH } from '../config/sceneConfig.js';
import { subscribeToAudioSettings } from '../settings/audioSettings.js';

export class GameOptionsMenu {
	constructor(scene, {
		audioController,
		localization,
		onClose,
		parent = null,
		sheetName = 'ui',
	}) {
		this.scene = scene;
		this.audioController = audioController;
		this.localization = localization;
		this.onClose = onClose;
		this.sheetName = sheetName;
		this.group = this.scene.add.container(0, 0).setDepth(DEPTH.window);
		parent?.add(this.group);
	}

	create() {
		this.sprite('ui/window_small.png', 272, 490, DEPTH.window)
			.setScale(1, 1.25);
		this.musicButton = this.createButton(
			'music',
			272,
			390,
			() => this.audioController.toggleMusic(),
		);
		this.sfxButton = this.createButton(
			'sfx',
			272,
			455,
			() => this.audioController.toggleSfx(),
		);
		this.languageButton = this.createButton(
			'language',
			272,
			520,
			() => this.localization.toggleLocale(),
		);
		this.closeButton = this.createButton(
			'close',
			272,
			585,
			() => this.onClose(),
			'unused/button_small.png',
		);
		this.closeButton.button.setScale(0.7);
		this.unsubscribeAudioSettings = subscribeToAudioSettings(() => {
			this.updateLocalizedText();
		});
		this.unsubscribeLocalization = this.localization.subscribe(() => {
			this.updateLocalizedText();
		});
		this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
			this.unsubscribeAudioSettings();
			this.unsubscribeLocalization();
		});
		this.updateLocalizedText();
		return this;
	}

	createButton(localizationKey, x, y, callback, asset = 'ui/button.png') {
		const button = this.sprite(asset, x, y, DEPTH.controls)
			.setInteractive({ useHandCursor: true });
		const text = this.scene.add.text(x, y, '', {
			color: '#000000',
			fontFamily: 'Arial',
			fontSize: '18px',
			fontStyle: 'bold',
		}).setOrigin(0.5).setDepth(DEPTH.controls + 1);
		this.group.add(text);
		button.on('pointerdown', () => {
			callback();
			this.audioController.playSfx('button', 0.35);
		});
		button.on('pointerover', () => button.setTint(0xeeeeee));
		button.on('pointerout', () => button.clearTint());
		return { button, text, localizationKey };
	}

	updateLocalizedText() {
		this.musicButton.text.setText(
			`${this.localization.t('music')}: ${this.localization.t(
				this.audioController.musicEnabled ? 'on' : 'off',
			)}`,
		);
		this.sfxButton.text.setText(
			`${this.localization.t('sfx')}: ${this.localization.t(
				this.audioController.sfxEnabled ? 'on' : 'off',
			)}`,
		);
		this.languageButton.text.setText(this.localization.t('language'));
		this.closeButton.text.setText(this.localization.t('close'));
	}

	sprite(asset, x, y, depth) {
		const sprite = this.scene.add.image(
			x,
			y,
			`${this.sheetName}-sheet`,
			asset,
		).setDepth(depth);
		this.group.add(sprite);
		return sprite;
	}
}
