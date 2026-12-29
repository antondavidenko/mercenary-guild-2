import Phaser from 'phaser';
import { loadAudioSettings, saveAudioSettings } from './audioSettings.js';
import { GameModel } from './GameModel.js';
import { UNIT_TYPES } from './data.js';
import { calculateCpuMove, calculateMovementArea, isMoveAllowed } from './movement.js';

const DEPTH = {
	panel: 1,
	ground: 2,
	whiteSelection: 3,
	redSelection: 4,
	units: 100,
	hud: 201,
	controls: 202,
	windowBackdrop: 204,
	window: 205,
	windowContent: 206,
};

const UNIT_SCALE = 0.5;
const UNIT_OFFSET_Y = -10;
const UNIT_SHADOW_OFFSET_Y = 12;
const BOARD_OFFSET_Y = 100;
const WIN_MESSAGE = 'CONGRATULATION!\n\nYou win!\nRESTART - try this level again\nLEVELS - chose another';

export class GameScene extends Phaser.Scene {
	constructor() {
		super('game');
		this.currentLevel = 0;
		this.locked = false;
		const audioSettings = loadAudioSettings();
		this.musicEnabled = audioSettings.musicEnabled;
		this.sfxEnabled = audioSettings.sfxEnabled;
	}

	init(data) {
		this.currentLevel = data.levelId ?? 0;
		this.locked = false;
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
		this.registerAtlasFrames();
		this.model = new GameModel(this.currentLevel);
		this.unitSprites = new Map();
		this.unitShadows = new Map();
		this.unitIdleTweens = new Map();
		this.whiteSelections = new Map();
		this.redSelections = new Map();
		this.drawLevel();
		this.hideLoader();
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

	sprite(asset, x, y, depth, sheetName = this.sheetFor(asset)) {
		return this.add.image(x, y, `${sheetName}-sheet`, asset).setDepth(depth);
	}

	sheetFor(asset) {
		if (asset.startsWith('field/')) return 'field';
		if (asset.startsWith('units/')) return 'units';
		return 'ui';
	}

	drawLevel() {
		this.children.removeAll(true);
		this.unitSprites.clear();
		this.unitShadows.clear();
		this.unitIdleTweens.clear();
		this.whiteSelections.clear();
		this.redSelections.clear();

		this.drawBoard();
		this.drawSelections();
		this.drawUnits();
		this.drawHud();
		this.drawControls();
		this.drawAudioButtons();
		this.drawWindows();
		this.startBackgroundMusicAfterInteraction();
	}

	startBackgroundMusicAfterInteraction() {
		if (this.backgroundMusic?.isPlaying) return;
		this.input.once('pointerdown', () => this.ensureBackgroundMusic());
	}

	ensureBackgroundMusic() {
		if (!this.musicEnabled) return;
		if (!this.backgroundMusic) {
			this.backgroundMusic = this.sound.add('medieval-theme', {
				loop: true,
				volume: 0.16,
			});
		}
		if (!this.backgroundMusic.isPlaying) this.backgroundMusic.play();
	}

	drawAudioButtons() {
		this.drawAudioButton('MUSIC', 26, () => {
			this.musicEnabled = !this.musicEnabled;
			saveAudioSettings(this);
			if (this.musicEnabled) {
				this.ensureBackgroundMusic();
			} else {
				this.backgroundMusic?.stop();
			}
		}, () => this.musicEnabled);
		this.drawAudioButton('SFX', 64, () => {
			this.sfxEnabled = !this.sfxEnabled;
			saveAudioSettings(this);
		}, () => this.sfxEnabled);
	}

	drawAudioButton(labelText, y, onToggle, isEnabled) {
		const background = this.add.rectangle(493, 26, 94, 30, 0xd9c68c)
			.setStrokeStyle(2, 0x5a3c20)
			.setDepth(DEPTH.controls)
			.setInteractive({ useHandCursor: true });
		background.setY(y);
		const label = this.add.text(493, y, '', {
			color: '#24190f',
			fontFamily: 'Arial',
			fontSize: '13px',
			fontStyle: 'bold',
		}).setOrigin(0.5).setDepth(DEPTH.controls + 1);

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

	playSfx(key, volume, options = {}) {
		if (this.sfxEnabled) this.sound.play(key, { ...options, volume });
	}

	drawBoard() {
		let count = 0;
		for (let y = 0; y < this.model.fieldHeight; y += 1) {
			for (let x = 0; x < this.model.fieldWidth; x += 1) {
				const asset = count % 2
					? 'field/ground_w.png'
					: 'field/ground_b.png';
				const tile = this.sprite(
					asset,
					this.model.tileSize / 2 + x * this.model.tileSize,
					this.cellPositionY(y),
					DEPTH.ground,
				);
				tile.setInteractive().on('pointerdown', () => this.handleTileClick(x, y));
				count += 1;
			}
			count += 1;
		}
	}

	drawSelections() {
		for (const [asset, target, depth] of [
			['field/selection_white.png', this.whiteSelections, DEPTH.whiteSelection],
			['field/selection_red.png', this.redSelections, DEPTH.redSelection],
		]) {
			for (let x = 0; x < this.model.fieldWidth; x += 1) {
				for (let y = 0; y < this.model.fieldHeight; y += 1) {
					const sprite = this.sprite(
						asset,
						this.cellPosition(x),
						this.cellPositionY(y),
						depth,
					).setVisible(false);
					target.set(`${x}:${y}`, sprite);
				}
			}
		}
	}

	drawUnits() {
		for (const unit of this.model.units) {
			const x = this.cellPosition(unit.x);
			const y = this.unitPositionY(unit.y);
			const shadow = this.sprite(
				'units/shadow.png',
				x,
				this.unitShadowY(y),
				this.unitDepth(y) - 1,
			).setDisplaySize(48, 24).setScale(0.65);
			const sprite = this.sprite(
				this.model.getAsset(unit),
				x,
				y,
				this.unitDepth(y),
			).setOrigin(0.5, 1).setScale(UNIT_SCALE);
			this.unitShadows.set(unit.id, shadow);
			this.unitSprites.set(unit.id, sprite);
			this.startUnitIdle(unit);
		}
	}

	startUnitIdle(unit) {
		const sprite = this.unitSprites.get(unit.id);
		const duration = 1100 + unit.id * 50;
		const delay = unit.id * 90;
		const spriteTween = this.tweens.add({
			targets: sprite,
			scaleX: UNIT_SCALE * 1.01,
			scaleY: UNIT_SCALE * 0.98,
			duration,
			delay,
			ease: 'Sine.easeInOut',
			yoyo: true,
			repeat: -1,
		});
		this.unitIdleTweens.set(unit.id, [spriteTween]);
	}

	stopUnitIdle(unit) {
		for (const tween of this.unitIdleTweens.get(unit.id) ?? []) tween.stop();
		this.unitIdleTweens.delete(unit.id);
		this.unitSprites.get(unit.id)?.setScale(UNIT_SCALE);
	}

	hideUnit(unit) {
		this.stopUnitIdle(unit);
		this.unitSprites.get(unit.id)?.setVisible(false);
		this.unitShadows.get(unit.id)?.setVisible(false);
	}

	drawHud() {
		this.sprite('ui/panel.png', 272, BOARD_OFFSET_Y / 2, DEPTH.panel);
		this.sprite('ui/logo.png', 272, 44, DEPTH.panel).setScale(0.6);
		this.sprite('ui/panel.png', 272, 645, DEPTH.panel);
		this.hudMonitors = [
			this.drawHudMonitor(50, 600 + BOARD_OFFSET_Y),
			this.drawHudMonitor(350, 600 + BOARD_OFFSET_Y),
		];
		this.updateHud();
	}

	drawHudMonitor(x, y) {
		const monitor = {
			icons: UNIT_TYPES.map((type) => this.sprite(
				`units/icons/ico${type.unitId}.png`,
				x,
				y,
				DEPTH.hud,
			).setScale(0.5).setVisible(false)),
			text: this.add.text(x + 45, y - 45, '', {
				color: '#000000',
				fontFamily: 'Arial',
				fontSize: '18px',
				fontStyle: 'bold',
				lineSpacing: 2,
			}).setOrigin(0, 0).setDepth(DEPTH.hud),
		};
		monitor.text.setVisible(false);
		return monitor;
	}

	drawControls() {
		const overlayButtonDepth = DEPTH.windowContent + 1;
		const restartButton = this.createButton('RESTART', 136, 778, () => this.restartLevel());
		const levelsButton = this.createButton('LEVELS', 408, 778, () => {
			const showMissionWindow = !this.missionWindow.visible;
			this.infoWindow.setVisible(false);
			this.missionWindow.setVisible(showMissionWindow);
			this.windowBackdrop.setVisible(showMissionWindow);
		});
		for (const button of [restartButton, levelsButton]) {
			button.button.setDepth(overlayButtonDepth);
			button.text.setDepth(overlayButtonDepth + 1);
		}
	}

	createButton(label, x, y, callback) {
		const button = this.sprite('ui/button.png', x, y, DEPTH.controls)
			.setInteractive({ useHandCursor: true });
		const text = this.add.text(x, y, label, {
			color: '#000000',
			fontFamily: 'Arial',
			fontSize: '18px',
			fontStyle: 'bold',
		}).setOrigin(0.5).setDepth(DEPTH.controls + 1);

		button.on('pointerdown', () => {
			this.playSfx('button', 0.35);
			callback();
		});
		button.on('pointerover', () => button.setTint(0xeeeeee));
		button.on('pointerout', () => button.clearTint());
		return { button, text };
	}

	drawWindows() {
		this.windowBackdrop = this.add.rectangle(
			this.scale.width / 2,
			this.scale.height / 2,
			this.scale.width,
			this.scale.height,
			0x000000,
			0.55,
		).setDepth(DEPTH.windowBackdrop)
			.setInteractive()
			.setVisible(false);
		this.missionWindow = this.drawMissionWindow();
		this.missionWindow.setVisible(false);
		this.infoWindow = this.drawInfoWindow();
		this.infoWindow.setVisible(false);
	}

	drawMissionWindow() {
		const items = [this.sprite('ui/window.png', 272, 300, DEPTH.window)];
		for (let index = 0; index < 5; index += 1) {
			const button = this.createButton(
				`LEVEL ${index + 1}`,
				290,
				170 + index * 65,
				() => this.scene.restart({ levelId: index }),
			);
			button.button.setDepth(DEPTH.windowContent);
			button.text.setDepth(DEPTH.windowContent + 1);
			items.push(button.button, button.text);
		}
		return this.add.container(0, 0, items).setDepth(DEPTH.window);
	}

	drawInfoWindow() {
		const background = this.sprite('ui/window_small.png', 272, 400, DEPTH.window);
		const header = this.sprite('ui/header.png', 272, 105, DEPTH.windowContent).setScale(0.8);
		const logo = this.sprite('ui/logo.png', 272, 235, DEPTH.windowContent).setScale(0.8);
		const text = this.add.text(270, 330, '', {
			align: 'center',
			color: '#000000',
			fontFamily: 'Arial',
			fontSize: '18px',
			fontStyle: 'bold',
			lineSpacing: 4,
			wordWrap: { width: 320 },
		}).setOrigin(0.5, 0).setDepth(DEPTH.windowContent);
		const container = this.add.container(0, 0, [background, header, logo, text])
			.setDepth(DEPTH.window);
		container.message = text;
		return container;
	}

	handleTileClick(x, y) {
		if (this.locked || this.missionWindow.visible || this.infoWindow.visible) return;

		const clickedUnit = this.model.getUnitAt(x, y);
		const selected = this.model.selectedUnit;
		if (selected && selected.x === x && selected.y === y) {
			this.playSfx('select', 0.22, { detune: -400 });
			this.model.selectedUnit = null;
			this.clearSelections();
			this.updateHud();
			return;
		}

		if (selected && (!clickedUnit || clickedUnit.teamId === 1)
			&& isMoveAllowed(this.model, selected, x, y)) {
			this.movePlayerUnit(selected, x, y, clickedUnit);
			return;
		}

		if (!selected && clickedUnit?.teamId === 0) {
			this.model.selectedUnit = clickedUnit;
			this.playSfx('select', 0.25);
		}

		this.showSelections(clickedUnit);
		this.updateHud(clickedUnit);
	}

	showSelections(targetUnit) {
		this.clearSelections();
		const selected = this.model.selectedUnit;
		if (selected) this.showSelectionArea(
			this.whiteSelections,
			calculateMovementArea(selected.x, selected.y, this.model.getType(selected).movementId),
		);
		if (targetUnit && targetUnit.id !== selected?.id) this.showSelectionArea(
			this.redSelections,
			calculateMovementArea(
				targetUnit.x,
				targetUnit.y,
				this.model.getType(targetUnit).movementId,
			),
		);
	}

	showSelectionArea(collection, cells) {
		for (const cell of cells) collection.get(`${cell.x}:${cell.y}`)?.setVisible(true);
	}

	clearSelections() {
		for (const collection of [this.whiteSelections, this.redSelections]) {
			for (const sprite of collection.values()) sprite.setVisible(false);
		}
	}

	updateHud(hoveredUnit = null) {
		for (const monitor of this.hudMonitors) {
			for (const icon of monitor.icons) icon.setVisible(false);
			monitor.text.setVisible(false);
		}

		const selected = this.model.selectedUnit;
		if (selected) this.showMonitor(this.hudMonitors[0], selected);
		if (hoveredUnit && hoveredUnit.id !== selected?.id) {
			this.showMonitor(this.hudMonitors[selected ? 1 : 0], hoveredUnit);
		}
	}

	showMonitor(monitor, unit) {
		const type = this.model.getType(unit);
		monitor.icons[unit.unitId - 1].setVisible(true);
		monitor.text.setText(`${type.name}\nMOVE:\n${type.movement}`);
		monitor.text.setVisible(true);
	}

	movePlayerUnit(unit, x, y, targetUnit) {
		this.locked = true;
		if (targetUnit) {
			this.playSfx('capture', 0.48);
			this.model.captureUnit(targetUnit);
			this.hideUnit(targetUnit);
		}
		this.model.moveUnit(unit, x, y);
		this.model.selectedUnit = null;
		this.clearSelections();
		this.updateHud();
		this.tweenUnit(unit, () => this.makeCpuMove());
	}

	makeCpuMove() {
		if (this.model.getUnitsByTeam(1).length === 0) {
			this.showWin();
			return;
		}

		const move = calculateCpuMove(this.model);
		if (!move) {
			this.showWin();
			return;
		}

		const targetUnit = this.model.getUnitAt(move.x, move.y);
		if (targetUnit) {
			this.playSfx('capture', 0.48);
			this.model.captureUnit(targetUnit);
			this.hideUnit(targetUnit);
		}
		this.model.moveUnit(move.unit, move.x, move.y);
		this.tweenUnit(move.unit, () => {
			if (this.model.getUnitsByTeam(0).length === 0) {
				this.showInfo('You lost!\n\nRESTART - try this level again\nLEVELS - chose another');
			} else {
				this.locked = false;
			}
		});
	}

	tweenUnit(unit, onComplete) {
		this.playSfx('move', 0.26);
		const sprite = this.unitSprites.get(unit.id);
		const shadow = this.unitShadows.get(unit.id);
		this.stopUnitIdle(unit);
		this.tweens.add({
			targets: sprite,
			x: this.cellPosition(unit.x),
			y: this.unitPositionY(unit.y),
			duration: 500,
			ease: 'Linear',
			onUpdate: () => {
				sprite.setDepth(this.unitDepth(sprite.y));
				shadow.setDepth(this.unitDepth(shadow.y + UNIT_SHADOW_OFFSET_Y) - 1);
			},
		});
		this.tweens.add({
			targets: shadow,
			x: this.cellPosition(unit.x),
			y: this.unitShadowY(this.unitPositionY(unit.y)),
			duration: 500,
			ease: 'Linear',
			onComplete: () => {
				this.startUnitIdle(unit);
				onComplete();
			},
		});
	}

	showWin() {
		this.playSfx('victory', 0.42);
		this.showInfo(WIN_MESSAGE);
	}

	showInfo(message) {
		if (message.startsWith('You lost!')) this.playSfx('defeat', 0.4);
		this.locked = false;
		this.missionWindow.setVisible(false);
		this.infoWindow.message.setText(message);
		this.windowBackdrop.setVisible(true);
		this.infoWindow.setVisible(true);
	}

	restartLevel() {
		this.scene.restart({ levelId: this.currentLevel });
	}

	hideLoader() {
		const holder = document.querySelector('#loaderHolder');
		if (holder) holder.style.display = 'none';
	}

	cellPosition(cell) {
		return this.model.tileSize / 2 + cell * this.model.tileSize;
	}

	cellPositionY(cell) {
		return this.cellPosition(cell) + BOARD_OFFSET_Y;
	}

	unitPositionY(cell) {
		return this.cellPositionY(cell) + this.model.tileSize / 2 + UNIT_OFFSET_Y;
	}

	unitShadowY(positionY) {
		return positionY - UNIT_SHADOW_OFFSET_Y;
	}

	unitDepth(positionY) {
		return DEPTH.units + positionY / this.model.tileSize;
	}
}
