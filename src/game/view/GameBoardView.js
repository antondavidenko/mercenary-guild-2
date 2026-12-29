import {
	BACKGROUND_COLOR,
	BOARD_OFFSET_Y,
	DARK_TILE_TINT,
	DEPTH,
	UNIT_OFFSET_Y,
	UNIT_SCALE,
	UNIT_SHADOW_OFFSET_Y,
} from '../config/sceneConfig.js';
import { BASE_HEIGHT } from '../config/sceneLayout.js';

const TERRAIN_VARIANT_COUNT = 9;

export class GameBoardView {
	constructor(scene, model, fieldType = 'ground') {
		this.scene = scene;
		this.model = model;
		this.fieldType = fieldType;
		this.terrainSprites = [];
		this.unitSprites = new Map();
		this.unitShadows = new Map();
		this.unitIdleTweens = new Map();
		this.whiteSelections = new Map();
		this.redSelections = new Map();
	}

	create(onTileClick) {
		this.root = this.scene.add.container(0, 0).setDepth(DEPTH.ground);
		this.drawBoard(onTileClick);
		this.drawSelections();
		this.drawUnits();
		this.sortByDepth();
	}

	layout(layout) {
		const x = layout.landscape ? layout.boardX : layout.x;
		const y = layout.landscape
			? layout.boardY - BOARD_OFFSET_Y * layout.scale
			: layout.y
				+ (BASE_HEIGHT / 2
					- BOARD_OFFSET_Y
					- this.model.tileSize * this.model.fieldHeight / 2
					+ this.model.tileSize * 0.3)
				* layout.scale;
		this.root.setPosition(x, y).setScale(layout.scale);
	}

	drawBoard(onTileClick) {
		this.drawBackgroundRow();
		this.drawBackgroundGradient();

		for (let y = 0; y < this.model.fieldHeight; y += 1) {
			for (let x = 0; x < this.model.fieldWidth; x += 1) {
				const color = (x + y) % 2 ? 'w' : 'b';
				const tile = this.terrainSprite(
					color,
					x,
					y,
					this.model.tileSize / 2 + x * this.model.tileSize,
					this.cellPositionY(y),
					DEPTH.ground,
				);
				tile.setInteractive().on('pointerdown', () => onTileClick(x, y));
			}
		}
	}

	drawBackgroundRow() {
		for (let x = 0; x < this.model.fieldWidth; x += 1) {
			const color = x % 2 ? 'b' : 'w';
			this.terrainSprite(
				color,
				x,
				-1,
				this.cellPosition(x),
				BOARD_OFFSET_Y - this.model.tileSize * 0.3,
				DEPTH.ground,
			).setDisplaySize(this.model.tileSize, this.model.tileSize * 0.6);
		}
	}

	drawBackgroundGradient() {
		const rowHeight = this.model.tileSize * 0.6;
		const gradient = this.scene.add.graphics()
			.setDepth(DEPTH.ground);
		gradient.fillGradientStyle(
			BACKGROUND_COLOR,
			BACKGROUND_COLOR,
			BACKGROUND_COLOR,
			BACKGROUND_COLOR,
			1,
			1,
			0,
			0,
		);
		gradient.fillRect(
			0,
			BOARD_OFFSET_Y - rowHeight,
			this.model.tileSize * this.model.fieldWidth,
			rowHeight,
		);
		this.root.add(gradient);
	}

	terrainSprite(color, x, y, positionX, positionY, depth) {
		const tile = this.sprite(
			this.terrainAsset(x, y, this.fieldType),
			positionX,
			positionY,
			depth,
		);
		if (color === 'b') tile.setTint(DARK_TILE_TINT);
		this.terrainSprites.push({ sprite: tile, x, y });
		return tile;
	}

	terrainAsset(x, y, type = this.fieldType) {
		const hash = this.coordinateHash(x, y);
		const variant = hash % TERRAIN_VARIANT_COUNT + 1;
		return `field/${type}/${type}${variant}.png`;
	}

	updateFieldAssets(fieldType) {
		this.fieldType = fieldType;
		for (const { sprite, x, y } of this.terrainSprites) {
			sprite.setTexture('field-sheet', this.terrainAsset(x, y));
		}
	}

	coordinateHash(x, y) {
		let hash = Math.imul(x + 1, 0x1f123bb5) ^ Math.imul(y + 2, 0x5f356495);
		hash ^= hash >>> 15;
		hash = Math.imul(hash, 0x2c1b3c6d);
		hash ^= hash >>> 12;
		hash = Math.imul(hash, 0x297a2d39);
		return (hash ^ hash >>> 15) >>> 0;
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
			)
				.setOrigin(0.5, 1)
				.setScale(UNIT_SCALE)
				.setFlipX(unit.teamId === 1);
			this.unitShadows.set(unit.id, shadow);
			this.unitSprites.set(unit.id, sprite);
			this.startUnitIdle(unit);
		}
	}

	updateUnitAssets() {
		for (const unit of this.model.units) {
			this.unitSprites.get(unit.id)?.setTexture(
				'units-sheet',
				this.model.getAsset(unit),
			);
		}
	}

	startUnitIdle(unit) {
		const tween = this.scene.tweens.add({
			targets: this.unitSprites.get(unit.id),
			scaleX: UNIT_SCALE * 1.01,
			scaleY: UNIT_SCALE * 0.98,
			duration: 1100 + unit.id * 50,
			delay: unit.id * 90,
			ease: 'Sine.easeInOut',
			yoyo: true,
			repeat: -1,
		});
		this.unitIdleTweens.set(unit.id, [tween]);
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

	moveUnit(unit, onComplete) {
		const sprite = this.unitSprites.get(unit.id);
		const shadow = this.unitShadows.get(unit.id);
		this.stopUnitIdle(unit);
		this.scene.tweens.add({
			targets: sprite,
			x: this.cellPosition(unit.x),
			y: this.unitPositionY(unit.y),
			duration: 500,
			ease: 'Linear',
			onUpdate: () => {
				this.updateUnitDepth(unit);
			},
		});
		this.scene.tweens.add({
			targets: shadow,
			x: this.cellPosition(unit.x),
			y: this.unitShadowY(this.unitPositionY(unit.y)),
			duration: 500,
			ease: 'Linear',
			onUpdate: () => this.updateUnitDepth(unit),
			onComplete: () => {
				this.updateUnitDepth(unit);
				this.startUnitIdle(unit);
				onComplete();
			},
		});
	}

	showSelectionArea(collection, cells) {
		for (const cell of cells) collection.get(`${cell.x}:${cell.y}`)?.setVisible(true);
	}

	clearSelections() {
		for (const collection of [this.whiteSelections, this.redSelections]) {
			for (const sprite of collection.values()) sprite.setVisible(false);
		}
	}

	sprite(asset, x, y, depth, sheetName = this.sheetFor(asset)) {
		const sprite = this.scene.add.image(x, y, `${sheetName}-sheet`, asset)
			.setDepth(depth);
		this.root.add(sprite);
		return sprite;
	}

	sheetFor(asset) {
		if (asset.startsWith('field/')) return 'field';
		if (asset.startsWith('units/')) return 'units';
		return 'ui';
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

	updateUnitDepth(unit) {
		const sprite = this.unitSprites.get(unit.id);
		const shadow = this.unitShadows.get(unit.id);
		sprite?.setDepth(this.unitDepth(sprite.y));
		shadow?.setDepth(this.unitDepth(shadow.y + UNIT_SHADOW_OFFSET_Y) - 1);
		this.sortByDepth();
	}

	sortByDepth() {
		this.root.sort('depth');
	}

	unitDepth(positionY) {
		return DEPTH.units + positionY / this.model.tileSize;
	}
}
