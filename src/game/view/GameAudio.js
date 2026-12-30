import Phaser from 'phaser';
import { loadAudioSettings, saveAudioSettings } from '../settings/audioSettings.js';

export class GameAudio {
	constructor(scene, musicKey = 'medieval-theme') {
		this.scene = scene;
		this.musicKey = musicKey;
		this.loadSettings();
	}

	create() {
		this.loadSettings();
		this.startBackgroundMusic();
		this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
			this.backgroundMusic?.stop();
			this.backgroundMusic = null;
		});
	}

	toggleMusic() {
		this.musicEnabled = !this.musicEnabled;
		saveAudioSettings(this);
		if (this.musicEnabled) {
			this.startBackgroundMusic();
		} else {
			this.backgroundMusic?.stop();
		}
	}

	toggleSfx() {
		this.sfxEnabled = !this.sfxEnabled;
		saveAudioSettings(this);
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
		if (!this.musicEnabled) return;
		if (!this.backgroundMusic) {
			this.backgroundMusic = this.scene.sound.addAudioSprite('game-sounds', {
				loop: true,
				volume: 0.16,
			});
		}
		if (!this.backgroundMusic.isPlaying) this.backgroundMusic.play(this.musicKey);
	}

	loadSettings() {
		const settings = loadAudioSettings();
		this.musicEnabled = settings.musicEnabled;
		this.sfxEnabled = settings.sfxEnabled;
	}
}
