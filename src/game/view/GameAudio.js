import { loadAudioSettings, saveAudioSettings } from '../settings/audioSettings.js';

export class GameAudio {
	constructor(scene) {
		this.scene = scene;
		const settings = loadAudioSettings();
		this.musicEnabled = settings.musicEnabled;
		this.sfxEnabled = settings.sfxEnabled;
	}

	create() {
		this.startBackgroundMusicAfterInteraction();
	}

	toggleMusic() {
		this.musicEnabled = !this.musicEnabled;
		saveAudioSettings(this);
		if (this.musicEnabled) {
			this.ensureBackgroundMusic();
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

	startBackgroundMusicAfterInteraction() {
		if (this.backgroundMusic?.isPlaying) return;
		this.scene.input.once('pointerdown', () => this.ensureBackgroundMusic());
	}

	ensureBackgroundMusic() {
		if (!this.musicEnabled) return;
		if (!this.backgroundMusic) {
			this.backgroundMusic = this.scene.sound.addAudioSprite('game-sounds', {
				loop: true,
				volume: 0.16,
			});
		}
		if (!this.backgroundMusic.isPlaying) this.backgroundMusic.play('medieval-theme');
	}
}
