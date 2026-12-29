import { loadAudioSettings, saveAudioSettings } from './audioSettings.js';
import { DEPTH } from './sceneConfig.js';

export class GameAudio {
	constructor(scene) {
		this.scene = scene;
		const settings = loadAudioSettings();
		this.musicEnabled = settings.musicEnabled;
		this.sfxEnabled = settings.sfxEnabled;
	}

	create() {
		this.controls = this.scene.add.container(0, 0).setDepth(DEPTH.controls);
		this.drawButton('MUSIC', 26, () => {
			this.musicEnabled = !this.musicEnabled;
			saveAudioSettings(this);
			if (this.musicEnabled) {
				this.ensureBackgroundMusic();
			} else {
				this.backgroundMusic?.stop();
			}
		}, () => this.musicEnabled);
		this.drawButton('SFX', 64, () => {
			this.sfxEnabled = !this.sfxEnabled;
			saveAudioSettings(this);
		}, () => this.sfxEnabled);
		this.startBackgroundMusicAfterInteraction();
	}

	drawButton(labelText, y, onToggle, isEnabled) {
		const background = this.scene.add.rectangle(493, 26, 94, 30, 0xd9c68c)
			.setStrokeStyle(2, 0x5a3c20)
			.setDepth(DEPTH.controls)
			.setInteractive({ useHandCursor: true });
		background.setY(y);
		const label = this.scene.add.text(493, y, '', {
			color: '#24190f',
			fontFamily: 'Arial',
			fontSize: '13px',
			fontStyle: 'bold',
		}).setOrigin(0.5).setDepth(DEPTH.controls + 1);
		this.controls.add([background, label]);

		const updateButton = () => {
			label.setText(`${labelText}: ${isEnabled() ? 'ON' : 'OFF'}`);
			background.setFillStyle(isEnabled() ? 0xd9c68c : 0x9f8f6b);
		};

		background.on('pointerdown', () => {
			const wasEnabled = isEnabled();
			onToggle();
			if (labelText === 'MUSIC' || wasEnabled) this.playSfx('button', 0.35);
			updateButton();
		});
		background.on('pointerover', () => background.setStrokeStyle(2, 0xf5e6ad));
		background.on('pointerout', () => background.setStrokeStyle(2, 0x5a3c20));
		updateButton();
	}

	layout(layout) {
		const x = layout.landscape ? layout.hudX : layout.x;
		const y = layout.landscape ? layout.hudY : layout.y;
		const scale = layout.landscape ? layout.hudScale : layout.scale;
		this.controls.setPosition(x, y).setScale(scale);
	}

	playSfx(key, volume, options = {}) {
		if (this.sfxEnabled) this.scene.sound.play(key, { ...options, volume });
	}

	startBackgroundMusicAfterInteraction() {
		if (this.backgroundMusic?.isPlaying) return;
		this.scene.input.once('pointerdown', () => this.ensureBackgroundMusic());
	}

	ensureBackgroundMusic() {
		if (!this.musicEnabled) return;
		if (!this.backgroundMusic) {
			this.backgroundMusic = this.scene.sound.add('medieval-theme', {
				loop: true,
				volume: 0.16,
			});
		}
		if (!this.backgroundMusic.isPlaying) this.backgroundMusic.play();
	}
}
