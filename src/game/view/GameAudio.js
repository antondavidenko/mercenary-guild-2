import Phaser from 'phaser';
import {
	getGlobalAudioSettings,
	subscribeToAudioSettings,
	updateGlobalAudioSettings,
} from '../settings/audioSettings.js';

export class GameAudio {
	constructor(scene, musicKey = 'medieval-theme') {
		this.scene = scene;
		this.musicKey = musicKey;
	}

	get musicEnabled() {
		return getGlobalAudioSettings().musicEnabled;
	}

	get sfxEnabled() {
		return getGlobalAudioSettings().sfxEnabled;
	}

	create() {
		this.unsubscribeSettings = subscribeToAudioSettings(
			() => this.applySettings(),
		);
		this.applySettings();
		this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
			this.unsubscribeSettings();
			this.backgroundMusic?.stop();
			this.backgroundMusic = null;
		});
	}

	toggleMusic() {
		updateGlobalAudioSettings({ musicEnabled: !this.musicEnabled });
	}

	applySettings() {
		if (this.musicEnabled) {
			if (this.scene.sys.isActive()) this.startBackgroundMusic();
		} else {
			this.backgroundMusic?.stop();
		}
	}

	toggleSfx() {
		updateGlobalAudioSettings({ sfxEnabled: !this.sfxEnabled });
	}

	playSfx(key, volume, options = {}) {
		if (this.sfxEnabled) {
			this.scene.sound.playAudioSprite('game-sounds', key, { ...options, volume });
		}
	}

	startBackgroundMusic() {
		if (this.backgroundMusic?.isPlaying) return;
		if (this.scene.sound.locked) {
			this.scene.input.once('pointerdown', () => this.ensureBackgroundMusic());
			this.scene.sound.once(Phaser.Sound.Events.UNLOCKED, () => {
				this.ensureBackgroundMusic();
			});
			return;
		}
		this.ensureBackgroundMusic();
	}

	ensureBackgroundMusic() {
		if (!this.musicEnabled || !this.scene.sys.isActive()) return;
		if (!this.backgroundMusic) {
			this.backgroundMusic = this.scene.sound.addAudioSprite('game-sounds', {
				loop: true,
				volume: 0.16,
			});
		}
		if (!this.backgroundMusic.isPlaying) this.backgroundMusic.play(this.musicKey);
	}
}
