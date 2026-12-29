import Phaser from 'phaser';
import { GameScene } from './game/GameScene.js';
import { registerDevCheats } from './game/devCheats.js';

const game = new Phaser.Game({
	type: Phaser.AUTO,
	parent: 'gameContainer',
	width: window.innerWidth,
	height: window.innerHeight,
	resolution: Math.min(window.devicePixelRatio || 1, 2),
	transparent: true,
	render: {
		antialias: true,
		roundPixels: false,
	},
	scale: {
		mode: Phaser.Scale.RESIZE,
	},
	scene: GameScene,
});

if (import.meta.env.DEV) {
	registerDevCheats(game);
}
