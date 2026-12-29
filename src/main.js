import Phaser from 'phaser';
import { GameScene } from './game/GameScene.js';
import { registerDevCheats } from './game/devCheats.js';

const game = new Phaser.Game({
	type: Phaser.AUTO,
	parent: 'gameContainer',
	width: 550,
	height: 810,
	resolution: Math.min(window.devicePixelRatio || 1, 2),
	backgroundColor: '#b8a878',
	render: {
		antialias: true,
		roundPixels: false,
	},
	scale: {
		mode: Phaser.Scale.FIT,
		autoCenter: Phaser.Scale.CENTER_BOTH,
	},
	scene: GameScene,
});

if (import.meta.env.DEV) {
	registerDevCheats(game);
}
