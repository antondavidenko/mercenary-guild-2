import { UNIT_TYPES } from '../model/data.js';
import { BOARD_OFFSET_Y, DEPTH } from '../config/sceneConfig.js';
import {
	BASE_HEIGHT,
	BASE_WIDTH,
	LANDSCAPE_HEIGHT,
	LANDSCAPE_HUD_Y,
} from '../config/sceneLayout.js';
import { TEAM_COLOR_VALUES } from '../settings/teamColors.js';

export class GameHud {
	constructor(scene, model, {
		onRestart,
		onLevelChange,
		onToggleMusic,
		onToggleSfx,
		isMusicEnabled,
		isSfxEnabled,
		playSfx,
		localization,
		onToggleLocale,
		getPlayerColor,
		getEnemyColor,
		onCyclePlayerColor,
		onCycleEnemyColor,
		getFieldType,
		onCycleFieldType,
	}) {
		this.scene = scene;
		this.model = model;
		this.onRestart = onRestart;
		this.onLevelChange = onLevelChange;
		this.onToggleMusic = onToggleMusic;
		this.onToggleSfx = onToggleSfx;
		this.isMusicEnabled = isMusicEnabled;
		this.isSfxEnabled = isSfxEnabled;
		this.playSfx = playSfx;
		this.localization = localization;
		this.onToggleLocale = onToggleLocale;
		this.getPlayerColor = getPlayerColor;
		this.getEnemyColor = getEnemyColor;
		this.onCyclePlayerColor = onCyclePlayerColor;
		this.onCycleEnemyColor = onCycleEnemyColor;
		this.getFieldType = getFieldType;
		this.onCycleFieldType = onCycleFieldType;
	}

	create() {
		this.top = this.scene.add.container(0, 0).setDepth(DEPTH.panel);
		this.bottom = this.scene.add.container(0, 0).setDepth(DEPTH.panel);
		this.foreground = this.scene.add.container(0, 0).setDepth(DEPTH.hud);
		this.menuControl = this.scene.add.container(0, 0).setDepth(DEPTH.controls);
		this.overlayControls = this.scene.add.container(0, 0)
			.setDepth(DEPTH.overlayControls);
		this.drawMonitors();
		this.drawControls();
		this.drawWindows();
	}

	drawMonitors() {
		this.sprite(this.top, 'ui/panel.png', 272, BOARD_OFFSET_Y / 2, DEPTH.panel);
		this.sprite(this.top, 'ui/panel.png', 272, BOARD_OFFSET_Y / 2 + 205, DEPTH.panel);
		this.sprite(this.top, 'ui/logo.png', 272, 56, DEPTH.panel).setScale(0.45);
		this.sprite(this.bottom, 'ui/panel.png', 272, 645, DEPTH.panel);
		this.monitors = [
			this.drawMonitor(50, 665.5),
			this.drawMonitor(350, 665.5),
		];
		this.update();
	}

	drawMonitor(x, y) {
		const monitor = {
			icons: UNIT_TYPES.map((type) => this.sprite(
				this.foreground,
				`units/icons/ico${type.unitId}.png`,
				x,
				y,
				DEPTH.hud,
			).setScale(0.5).setVisible(false)),
			text: this.scene.add.text(x + 45, y - 27, '', {
				color: '#000000',
				fontFamily: 'Arial',
				fontSize: '18px',
				fontStyle: 'bold',
				lineSpacing: 2,
			}).setOrigin(0, 0).setDepth(DEPTH.hud),
		};
		this.foreground.add(monitor.text);
		monitor.text.setVisible(false);
		return monitor;
	}

	drawControls() {
		this.menuButton = this.createButton(
			this.menuControl,
			this.t('menu'),
			460,
			104,
			() => this.openMenu(),
			'unused/button_small.png',
		);
		this.menuButton.button.setScale(1);
		this.menuButton.text.setFontSize(16);
		this.restartButton = this.createButton(
			this.overlayControls,
			this.t('restart'),
			136,
			778,
			this.onRestart,
		);
		this.levelsButton = this.createButton(
			this.overlayControls,
			this.t('levels'),
			408,
			778,
			() => {
				const showMissionWindow = !this.missionWindow.visible;
				this.infoWindow.setVisible(false);
				this.menuWindow.setVisible(false);
				this.missionWindow.setVisible(showMissionWindow);
				this.windowBackdrop.setVisible(showMissionWindow);
			},
		);
		for (const button of [this.menuButton, this.restartButton, this.levelsButton]) {
			button.button.setDepth(DEPTH.overlayControls);
			button.text.setDepth(DEPTH.overlayControls + 1);
		}
	}

	createButton(group, label, x, y, callback, asset = 'ui/button.png') {
		const button = this.sprite(group, asset, x, y, DEPTH.controls)
			.setInteractive({ useHandCursor: true });
		const text = this.scene.add.text(x, y, label, {
			color: '#000000',
			fontFamily: 'Arial',
			fontSize: '18px',
			fontStyle: 'bold',
		}).setOrigin(0.5).setDepth(DEPTH.controls + 1);
		group.add(text);

		button.on('pointerdown', () => {
			this.playSfx('button', 0.35);
			callback();
		});
		button.on('pointerover', () => button.setTint(0xeeeeee));
		button.on('pointerout', () => button.clearTint());
		return { button, text };
	}

	createColorButton(group, label, x, y, callback, getColor) {
		const control = this.createButton(group, label, x, y, callback);
		control.text.setX(x - 35);
		const indicator = this.scene.add.circle(
			x + 92,
			y,
			12,
			TEAM_COLOR_VALUES[getColor()],
		)
			.setStrokeStyle(3, 0x000000)
			.setDepth(DEPTH.windowContent + 1)
			.setInteractive({ useHandCursor: true });
		indicator.on('pointerdown', () => {
			this.playSfx('button', 0.35);
			callback();
		});
		group.add(indicator);
		control.indicator = indicator;
		control.getColor = getColor;
		return control;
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
		this.menuWindow = this.drawMenuWindow();
		this.menuWindow.setVisible(false);
		this.infoWindow = this.drawInfoWindow();
		this.infoWindow.setVisible(false);
	}

	drawMissionWindow() {
		const group = this.scene.add.container(0, 0);
		this.sprite(group, 'ui/window.png', 272, 300, DEPTH.window);
		this.levelButtons = [];
		for (let index = 0; index < 5; index += 1) {
			const button = this.createButton(
				group,
				this.t('level', { number: index + 1 }),
				290,
				170 + index * 65,
				() => this.onLevelChange(index),
			);
			button.button.setDepth(DEPTH.windowContent);
			button.text.setDepth(DEPTH.windowContent + 1);
			this.levelButtons.push(button);
		}
		return group.setDepth(DEPTH.window);
	}

	drawMenuWindow() {
		const group = this.scene.add.container(0, 0);
		this.sprite(group, 'ui/window_small.png', 272, 400, DEPTH.window)
			.setScale(1, 1.6);
		this.menuMusicButton = this.createButton(
			group,
			this.menuSettingLabel('music', this.isMusicEnabled()),
			272,
			225,
			() => {
				this.onToggleMusic();
				this.updateMenuButtons();
			},
		);
		this.menuSfxButton = this.createButton(
			group,
			this.menuSettingLabel('sfx', this.isSfxEnabled()),
			272,
			280,
			() => {
				this.onToggleSfx();
				this.updateMenuButtons();
			},
		);
		this.playerColorButton = this.createColorButton(
			group,
			this.t('playerColor'),
			272,
			335,
			() => {
				this.onCyclePlayerColor();
				this.updateMenuButtons();
			},
			this.getPlayerColor,
		);
		this.enemyColorButton = this.createColorButton(
			group,
			this.t('enemyColor'),
			272,
			390,
			() => {
				this.onCycleEnemyColor();
				this.updateMenuButtons();
			},
			this.getEnemyColor,
		);
		this.fieldTypeButton = this.createButton(
			group,
			this.fieldTypeLabel(),
			272,
			445,
			() => {
				this.onCycleFieldType();
				this.updateMenuButtons();
			},
		);
		this.menuLanguageButton = this.createButton(
			group,
			this.t('language'),
			272,
			500,
			() => {
				this.onToggleLocale();
				this.updateLocalizedText();
			},
		);
		this.closeMenuButton = this.createButton(
			group,
			this.t('close'),
			272,
			555,
			() => this.closeMenu(),
			'unused/button_small.png',
		);
		this.closeMenuButton.button.setScale(0.7);
		for (const button of [
			this.menuMusicButton,
			this.menuSfxButton,
			this.playerColorButton,
			this.enemyColorButton,
			this.fieldTypeButton,
			this.menuLanguageButton,
			this.closeMenuButton,
		]) {
			button.button.setDepth(DEPTH.windowContent);
			button.text.setDepth(DEPTH.windowContent + 1);
		}
		return group.setDepth(DEPTH.window);
	}

	drawInfoWindow() {
		const group = this.scene.add.container(0, 0);
		const background = this.sprite(group, 'ui/window_small.png', 272, 400, DEPTH.window);
		const header = this.sprite(group, 'ui/header.png', 272, 200, DEPTH.window)
			.setScale(0.72);
		group.sendToBack(header);
		const logo = this.sprite(group, 'ui/logo.png', 272, 290, DEPTH.windowContent + 1)
			.setScale(0.38);
		const text = this.scene.add.text(270, 375, '', {
			align: 'center',
			color: '#000000',
			fontFamily: 'Arial',
			fontSize: '18px',
			fontStyle: 'bold',
			lineSpacing: 4,
			wordWrap: { width: 320 },
		}).setOrigin(0.5, 0).setDepth(DEPTH.windowContent);
		group.add(text).setDepth(DEPTH.window);
		const container = group;
		container.message = text;
		return container;
	}

	layout(layout) {
		const { width, height } = this.scene.scale;
		if (layout.landscape) {
			const topLandscapeOffset = 0;
			const controlsBottom = Math.max(
				this.restartButton.button.y
					+ this.restartButton.button.displayHeight / 2,
				this.levelsButton.button.y
					+ this.levelsButton.button.displayHeight / 2,
			);
			const bottomY = layout.hudY
				+ (LANDSCAPE_HEIGHT - LANDSCAPE_HUD_Y - controlsBottom)
				* layout.hudScale;
			this.top
				.setPosition(
					layout.hudX,
					layout.hudY + topLandscapeOffset * layout.hudScale,
				)
				.setScale(layout.hudScale);
			this.bottom
				.setPosition(layout.hudX, bottomY)
				.setScale(layout.hudScale);
			this.foreground
				.setPosition(layout.hudX, bottomY)
				.setScale(layout.hudScale);
			this.overlayControls
				.setPosition(layout.hudX, bottomY)
				.setScale(layout.hudScale);
			this.menuControl
				.setPosition(
					layout.hudX,
					layout.hudY + topLandscapeOffset * layout.hudScale,
				)
				.setScale(layout.hudScale);
			this.layoutWindow(this.missionWindow, width, height, 300);
			this.layoutWindow(this.menuWindow, width, height, 400);
			this.layoutWindow(this.infoWindow, width, height, 400);
		} else {
			const topPortraitOffset = 40;
			const controlsBottom = Math.max(
				this.restartButton.button.y
					+ this.restartButton.button.displayHeight / 2,
				this.levelsButton.button.y
					+ this.levelsButton.button.displayHeight / 2,
			);

			const bottomOffset = BASE_HEIGHT - controlsBottom;
			this.top
				.setPosition(layout.x, layout.y + topPortraitOffset * layout.scale)
				.setScale(layout.scale);
			this.bottom
				.setPosition(layout.x, layout.y + bottomOffset * layout.scale)
				.setScale(layout.scale);
			this.foreground
				.setPosition(layout.x, layout.y + bottomOffset * layout.scale)
				.setScale(layout.scale);
			this.overlayControls
				.setPosition(
					layout.x,
					layout.y + bottomOffset * layout.scale,
				)
				.setScale(layout.scale);
			this.menuControl
				.setPosition(layout.x, layout.y + topPortraitOffset * layout.scale)
				.setScale(layout.scale);
			this.missionWindow.setPosition(layout.x, layout.y).setScale(layout.scale);
			this.menuWindow.setPosition(layout.x, layout.y).setScale(layout.scale);
			this.infoWindow.setPosition(layout.x, layout.y).setScale(layout.scale);
		}

		this.windowBackdrop
			.setPosition(width / 2, height / 2)
			.setSize(width, height);
	}

	layoutWindow(window, width, height, anchorY) {
		const scale = Math.min(1, width / BASE_WIDTH, height / BASE_HEIGHT);
		window
			.setPosition(width / 2 - 272 * scale, height / 2 - anchorY * scale)
			.setScale(scale);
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
		monitor.text.setText([
			this.t(`unit.${unit.unitId}.name`),
			`${this.t('move')}:`,
			this.t(`movement.${type.movementId}`),
		].join('\n'));
		monitor.text.setVisible(true);
	}

	showInfo(message) {
		this.missionWindow.setVisible(false);
		this.menuWindow.setVisible(false);
		this.infoWindow.message.setText(message);
		this.windowBackdrop.setVisible(true);
		this.infoWindow.setVisible(true);
	}

	isModalOpen() {
		return this.missionWindow.visible || this.menuWindow.visible || this.infoWindow.visible;
	}

	openMenu() {
		this.missionWindow.setVisible(false);
		this.infoWindow.setVisible(false);
		this.updateMenuButtons();
		this.menuWindow.setVisible(true);
		this.windowBackdrop.setVisible(true);
	}

	closeMenu() {
		this.menuWindow.setVisible(false);
		this.windowBackdrop.setVisible(false);
	}

	updateMenuButtons() {
		this.menuMusicButton.text.setText(
			this.menuSettingLabel('music', this.isMusicEnabled()),
		);
		this.menuSfxButton.text.setText(
			this.menuSettingLabel('sfx', this.isSfxEnabled()),
		);
		for (const control of [this.playerColorButton, this.enemyColorButton]) {
			control.indicator.setFillStyle(
				TEAM_COLOR_VALUES[control.getColor()],
			);
		}
		this.fieldTypeButton.text.setText(this.fieldTypeLabel());
	}

	updateLocalizedText() {
		this.menuButton.text.setText(this.t('menu'));
		this.restartButton.text.setText(this.t('restart'));
		this.levelsButton.text.setText(this.t('levels'));
		this.closeMenuButton.text.setText(this.t('close'));
		this.playerColorButton.text.setText(this.t('playerColor'));
		this.enemyColorButton.text.setText(this.t('enemyColor'));
		this.fieldTypeButton.text.setText(this.fieldTypeLabel());
		this.menuLanguageButton.text.setText(this.t('language'));
		for (const [index, button] of this.levelButtons.entries()) {
			button.text.setText(this.t('level', { number: index + 1 }));
		}
		this.updateMenuButtons();
		this.update();
	}

	menuSettingLabel(key, enabled) {
		return `${this.t(key)}: ${this.t(enabled ? 'on' : 'off')}`;
	}

	fieldTypeLabel() {
		return `${this.t('fieldType')}: ${this.t(`field.${this.getFieldType()}`)}`;
	}

	t(key, replacements) {
		return this.localization.t(key, replacements);
	}

	sprite(group, asset, x, y, depth, sheetName = this.sheetFor(asset)) {
		const sprite = this.scene.add.image(x, y, `${sheetName}-sheet`, asset)
			.setDepth(depth);
		group.add(sprite);
		return sprite;
	}

	sheetFor(asset) {
		if (asset.startsWith('field/')) return 'field';
		if (asset.startsWith('units/')) return 'units';
		return 'ui';
	}
}
