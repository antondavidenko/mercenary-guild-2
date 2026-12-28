import Phaser from 'phaser';
import { GameScene } from './game/GameScene.js';

new Phaser.Game({
	type: Phaser.AUTO,
	parent: 'gameContainer',
	width: 550,
	height: 810,
	backgroundColor: '#b8a878',
	pixelArt: true,
	render: {
		antialias: false,
		roundPixels: true,
	},
	scale: {
		mode: Phaser.Scale.FIT,
		autoCenter: Phaser.Scale.CENTER_BOTH,
	},
	scene: GameScene,
});
