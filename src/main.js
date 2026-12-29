import Phaser from 'phaser';
import { registerDevCheats } from './game/devCheats.js';
import { BattleScene } from './game/scenes/BattleScene.js';
import { ModeSelectScene } from './game/scenes/ModeSelectScene.js';
import { PrepareBattleScene } from './game/scenes/PrepareBattleScene.js';
import { StrategyScene } from './game/scenes/StrategyScene.js';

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
	scene: [
		StrategyScene,
		ModeSelectScene,
		BattleScene,
		PrepareBattleScene,
	],
});

if (import.meta.env.DEV) {
	registerDevCheats(game);
}
