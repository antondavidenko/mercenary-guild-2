import { UNIT_TYPES } from './data.js';
import { BOARD_OFFSET_Y, DEPTH } from './sceneConfig.js';

export class GameHud {
	constructor(scene, model, { onRestart, onLevelChange, playSfx }) {
		this.scene = scene;
		this.model = model;
		this.onRestart = onRestart;
		this.onLevelChange = onLevelChange;
		this.playSfx = playSfx;
	}

	create() {
		this.drawMonitors();
		this.drawControls();
		this.drawWindows();
	}

	drawMonitors() {
		this.sprite('ui/panel.png', 272, BOARD_OFFSET_Y / 2, DEPTH.panel);
		this.sprite('ui/logo.png', 272, 44, DEPTH.panel).setScale(0.6);
		this.sprite('ui/panel.png', 272, 645, DEPTH.panel);
		this.monitors = [
			this.drawMonitor(50, 600 + BOARD_OFFSET_Y),
			this.drawMonitor(350, 600 + BOARD_OFFSET_Y),
		];
		this.update();
	}

	drawMonitor(x, y) {
		const monitor = {
			icons: UNIT_TYPES.map((type) => this.sprite(
				`units/icons/ico${type.unitId}.png`,
				x,
				y,
				DEPTH.hud,
			).setScale(0.5).setVisible(false)),
			text: this.scene.add.text(x + 45, y - 45, '', {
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
		const restartButton = this.createButton('RESTART', 136, 778, this.onRestart);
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
		const text = this.scene.add.text(x, y, label, {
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
		this.windowBackdrop = this.scene.add.rectangle(
			this.scene.scale.width / 2,
			this.scene.scale.height / 2,
			this.scene.scale.width,
			this.scene.scale.height,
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
				() => this.onLevelChange(index),
			);
			button.button.setDepth(DEPTH.windowContent);
			button.text.setDepth(DEPTH.windowContent + 1);
			items.push(button.button, button.text);
		}
		return this.scene.add.container(0, 0, items).setDepth(DEPTH.window);
	}

	drawInfoWindow() {
		const background = this.sprite('ui/window_small.png', 272, 400, DEPTH.window);
		const header = this.sprite('ui/header.png', 272, 105, DEPTH.windowContent).setScale(0.8);
		const logo = this.sprite('ui/logo.png', 272, 235, DEPTH.windowContent).setScale(0.8);
		const text = this.scene.add.text(270, 330, '', {
			align: 'center',
			color: '#000000',
			fontFamily: 'Arial',
			fontSize: '18px',
			fontStyle: 'bold',
			lineSpacing: 4,
			wordWrap: { width: 320 },
		}).setOrigin(0.5, 0).setDepth(DEPTH.windowContent);
		const container = this.scene.add.container(0, 0, [background, header, logo, text])
			.setDepth(DEPTH.window);
		container.message = text;
		return container;
	}

	update(hoveredUnit = null) {
		for (const monitor of this.monitors) {
			for (const icon of monitor.icons) icon.setVisible(false);
			monitor.text.setVisible(false);
		}

		const selected = this.model.selectedUnit;
		if (selected) this.showMonitor(this.monitors[0], selected);
		if (hoveredUnit && hoveredUnit.id !== selected?.id) {
			this.showMonitor(this.monitors[selected ? 1 : 0], hoveredUnit);
		}
	}

	showMonitor(monitor, unit) {
		const type = this.model.getType(unit);
		monitor.icons[unit.unitId - 1].setVisible(true);
		monitor.text.setText(`${type.name}\nMOVE:\n${type.movement}`);
		monitor.text.setVisible(true);
	}

	showInfo(message) {
		this.missionWindow.setVisible(false);
		this.infoWindow.message.setText(message);
		this.windowBackdrop.setVisible(true);
		this.infoWindow.setVisible(true);
	}

	isModalOpen() {
		return this.missionWindow.visible || this.infoWindow.visible;
	}

	sprite(asset, x, y, depth, sheetName = this.sheetFor(asset)) {
		return this.scene.add.image(x, y, `${sheetName}-sheet`, asset).setDepth(depth);
	}

	sheetFor(asset) {
		if (asset.startsWith('field/')) return 'field';
		if (asset.startsWith('units/')) return 'units';
		return 'ui';
	}
}
