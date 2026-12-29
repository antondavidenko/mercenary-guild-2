import Phaser from 'phaser';
import { GameAudio } from './GameAudio.js';
import { GameBoardView } from './GameBoardView.js';
import { GameFlowController } from './GameFlowController.js';
import { GameHud } from './GameHud.js';
import { GameModel } from './GameModel.js';
import {
	BASE_HEIGHT,
	BASE_WIDTH,
	LANDSCAPE_HEIGHT,
	LANDSCAPE_HEADROOM,
	LANDSCAPE_WIDTH,
	calculateSceneLayout,
} from './sceneLayout.js';

export class GameScene extends Phaser.Scene {
	constructor() {
		super('game');
		this.currentLevel = 0;
		this.audioController = new GameAudio(this);
	}

	init(data) {
		this.currentLevel = data.levelId ?? 0;
	}

	preload() {
		const loader = document.querySelector('#loaderHolder');
		if (loader) loader.style.display = 'block';

		this.load.json('sheets-data', 'spritesheets/sheets.json');
		for (const name of ['field', 'units', 'ui']) {
			this.load.image(`${name}-sheet`, `spritesheets/${name}.png`);
		}
		for (const sound of [
			'select',
			'move',
			'capture',
			'button',
			'victory',
			'defeat',
			'medieval-theme',
		]) {
			this.load.audio(sound, `sounds/${sound}.wav`);
		}

		this.load.on('progress', (progress) => {
			const completed = Math.ceil(progress * 10);
			for (let index = 1; index <= 10; index += 1) {
				const active = document.querySelector(`#p${index}active`);
				const inactive = document.querySelector(`#p${index}pasive`);
				active?.style.setProperty('display', index <= completed ? 'block' : 'none');
				inactive?.style.setProperty('display', index > completed ? 'block' : 'none');
			}
		});
	}

	create() {
		this.children.removeAll(true);
		this.layoutBackdrop = this.add.rectangle(0, 0, BASE_WIDTH, BASE_HEIGHT, 0xb8a878)
			.setOrigin(0);
		this.registerAtlasFrames();
		this.model = new GameModel(this.currentLevel);
		this.board = new GameBoardView(this, this.model);
		this.hud = new GameHud(this, this.model, {
			onRestart: () => this.restartLevel(),
			onLevelChange: (levelId) => this.scene.restart({ levelId }),
			onToggleMusic: () => this.audioController.toggleMusic(),
			onToggleSfx: () => this.audioController.toggleSfx(),
			isMusicEnabled: () => this.audioController.musicEnabled,
			isSfxEnabled: () => this.audioController.sfxEnabled,
			playSfx: (...args) => this.audioController.playSfx(...args),
		});
		this.flow = new GameFlowController(
			this.model,
			this.board,
			this.hud,
			this.audioController,
		);

		this.board.create((x, y) => this.flow.handleTileClick(x, y));
		this.hud.create();
		this.audioController.create();
		this.layoutScene();
		this.scale.on('resize', this.layoutScene, this);
		this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
			this.scale.off('resize', this.layoutScene, this);
		});
		this.hideLoader();
	}

	layoutScene() {
		const layout = calculateSceneLayout(this.scale.width, this.scale.height);
		const width = layout.landscape ? LANDSCAPE_WIDTH : BASE_WIDTH;
		const height = layout.landscape ? LANDSCAPE_HEIGHT : BASE_HEIGHT;
		const x = layout.landscape ? layout.boardX : layout.x;
		const y = layout.landscape
			? layout.boardY - LANDSCAPE_HEADROOM * layout.scale
			: layout.y;
		this.layoutBackdrop.setPosition(x, y).setSize(width, height).setScale(layout.scale);
		this.board.layout(layout);
		this.hud.layout(layout);
	}

	showWin() {
		this.flow?.showWin();
	}

	showLose() {
		this.flow?.showLose();
	}

	registerAtlasFrames() {
		const definitions = this.cache.json.get('sheets-data');
		for (const [sheetName, frames] of Object.entries(definitions)) {
			const texture = this.textures.get(`${sheetName}-sheet`);
			for (const [alias, frame] of Object.entries(frames)) {
				if (!texture.has(alias)) {
					texture.add(alias, 0, frame.sx, frame.sy, frame.tileW, frame.tileH);
				}
			}
		}
	}

	restartLevel() {
		this.scene.restart({ levelId: this.currentLevel });
	}

	hideLoader() {
		const holder = document.querySelector('#loaderHolder');
		if (holder) holder.style.display = 'none';
	}
}
