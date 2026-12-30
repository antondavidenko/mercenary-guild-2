import { LEVELS, UNIT_TYPES } from '../model/data.js';
import { BOARD_OFFSET_Y, DEPTH } from '../config/sceneConfig.js';
import {
	BASE_HEIGHT,
	BASE_WIDTH,
	LANDSCAPE_HEIGHT,
	LANDSCAPE_HUD_Y,
} from '../config/sceneLayout.js';
import { GameOptionsMenu } from './GameOptionsMenu.js';

const BOTTOM_CONTROLS_ANCHOR_Y = 778;
const OUTCOME_WINDOW_SCALE = 1.08;
const OUTCOME_WINDOW_OFFSET_Y = {
	portrait: 120,
	landscape: 60,
};

export class GameHud {
	constructor(scene, model, {
		onRestart,
		onLevelChange,
		onOpenLevels,
		onNextLevel,
		onToggleMusic,
		onToggleSfx,
		isMusicEnabled,
		isSfxEnabled,
		playSfx,
		localization,
		onToggleLocale,
	}) {
		this.scene = scene;
		this.model = model;
		this.onRestart = onRestart;
		this.onLevelChange = onLevelChange;
		this.onOpenLevels = onOpenLevels;
		this.onNextLevel = onNextLevel;
		this.onToggleMusic = onToggleMusic;
		this.onToggleSfx = onToggleSfx;
		this.isMusicEnabled = isMusicEnabled;
		this.isSfxEnabled = isSfxEnabled;
		this.playSfx = playSfx;
		this.localization = localization;
		this.onToggleLocale = onToggleLocale;
		this.outcomeAction = this.onOpenLevels;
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
		this.sprite(this.bottom, 'ui/panel.png', 272, 700, DEPTH.panel);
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
			272,
			758,
			() => this.openMenu(),
		);
		this.restartButton = this.createButton(
			this.overlayControls,
			this.t('restart'),
			136,
			778,
			this.onRestart,
		);
		this.outcomeButton = this.createButton(
			this.overlayControls,
			this.t('levels'),
			408,
			778,
			() => this.outcomeAction(),
		);
		for (const button of [this.menuButton, this.restartButton, this.outcomeButton]) {
			button.button.setDepth(DEPTH.overlayControls);
			button.text.setDepth(DEPTH.overlayControls + 1);
		}
		this.setControlVisible(this.restartButton, false);
		this.setControlVisible(this.outcomeButton, false);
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
		this.optionsMenu = new GameOptionsMenu(this.scene, {
			audioController: {
				toggleMusic: this.onToggleMusic,
				toggleSfx: this.onToggleSfx,
				playSfx: this.playSfx,
				get musicEnabled() {
					return this.isMusicEnabled();
				},
				get sfxEnabled() {
					return this.isSfxEnabled();
				},
				isMusicEnabled: this.isMusicEnabled,
				isSfxEnabled: this.isSfxEnabled,
			},
			localization: this.localization,
			onClose: () => this.openMenu(),
		}).create();
		this.optionsMenu.group.setVisible(false);
		this.infoWindow = this.drawOutcomeWindow();
		this.infoWindow.setVisible(false);
		this.loseWindow = this.drawOutcomeWindow();
		this.loseWindow.setVisible(false);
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
		this.sprite(group, 'ui/window_small.png', 272, 490, DEPTH.window)
			.setScale(1, 1.25);
		this.menuRestartButton = this.createButton(
			group,
			this.t('restart'),
			272,
			390,
			this.onRestart,
		);
		this.menuLevelsButton = this.createButton(
			group,
			this.t('levels'),
			272,
			455,
			this.onOpenLevels,
		);
		this.menuOptionsButton = this.createButton(
			group,
			this.t('options'),
			272,
			520,
			() => this.openOptions(),
		);
		this.closeMenuButton = this.createButton(
			group,
			this.t('close'),
			272,
			585,
			() => this.closeMenu(),
			'unused/button_small.png',
		);
		this.closeMenuButton.button.setScale(0.7);
		for (const button of [
			this.menuRestartButton,
			this.menuLevelsButton,
			this.menuOptionsButton,
			this.closeMenuButton,
		]) {
			button.button.setDepth(DEPTH.windowContent);
			button.text.setDepth(DEPTH.windowContent + 1);
		}
		return group.setDepth(DEPTH.window);
	}

	drawOutcomeWindow() {
		const group = this.scene.add.container(0, 0);
		this.sprite(group, 'ui/window_small.png', 272, 400, DEPTH.window)
			.setScale(1.2, 1.45);
		const header = this.sprite(group, 'ui/header.png', 272, 160, DEPTH.window)
			.setScale(0.864);
		group.sendToBack(header);
		this.sprite(group, 'ui/logo.png', 272, 268, DEPTH.windowContent + 1)
			.setScale(0.456);
		const text = this.scene.add.text(272, 390, '', {
			align: 'center',
			color: '#000000',
			fontFamily: 'Arial',
			fontSize: '22px',
			fontStyle: 'bold',
		}).setOrigin(0.5).setDepth(DEPTH.windowContent);
		group.add(text);
		group.message = text;
		group.restartButton = this.createButton(
			group,
			this.t('restart'),
			272,
			440,
			this.onRestart,
		);
		group.outcomeButton = this.createButton(
			group,
			this.t('levels'),
			272,
			510,
			() => this.outcomeAction(),
		);
		for (const button of [group.restartButton, group.outcomeButton]) {
			button.button.setDepth(DEPTH.windowContent);
			button.text.setDepth(DEPTH.windowContent + 1);
		}
		return group.setDepth(DEPTH.window);
	}

	layout(layout) {
		const { width, height } = this.scene.scale;
		if (layout.landscape) {
			const topLandscapeOffset = 0;
			const controlsBottom = BOTTOM_CONTROLS_ANCHOR_Y
				+ this.menuButton.button.displayHeight / 2;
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
					bottomY,
				)
				.setScale(layout.hudScale);
			this.layoutWindow(this.missionWindow, width, height, 300);
			this.layoutWindow(this.menuWindow, width, height, 490);
			this.layoutWindow(this.optionsMenu.group, width, height, 490);
			for (const window of [this.infoWindow, this.loseWindow]) {
				this.layoutWindow(
					window,
					width,
					height,
					400,
					OUTCOME_WINDOW_SCALE,
				);
				window.y += OUTCOME_WINDOW_OFFSET_Y.landscape;
			}
		} else {
			const topPortraitOffset = 40;
			const controlsBottom = BOTTOM_CONTROLS_ANCHOR_Y
				+ this.menuButton.button.displayHeight / 2;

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
				.setPosition(
					layout.x,
					layout.y + bottomOffset * layout.scale,
				)
				.setScale(layout.scale);
			this.missionWindow.setPosition(layout.x, layout.y).setScale(layout.scale);
			this.menuWindow.setPosition(layout.x, layout.y).setScale(layout.scale);
			this.optionsMenu.group
				.setPosition(layout.x, layout.y)
				.setScale(layout.scale);
			const outcomeScale = layout.scale * OUTCOME_WINDOW_SCALE;
			for (const window of [this.infoWindow, this.loseWindow]) {
				window
					.setPosition(
						layout.x - 272 * (outcomeScale - layout.scale),
						layout.y
							- 400 * (outcomeScale - layout.scale)
							+ OUTCOME_WINDOW_OFFSET_Y.portrait,
					)
					.setScale(outcomeScale);
			}
		}

		this.windowBackdrop
			.setPosition(width / 2, height / 2)
			.setSize(width, height);
	}

	layoutWindow(window, width, height, anchorY, windowScale = 1) {
		const scale = Math.min(1, width / BASE_WIDTH, height / BASE_HEIGHT)
			* windowScale;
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

	showInfo(message, outcome) {
		this.missionWindow.setVisible(false);
		this.menuWindow.setVisible(false);
		this.optionsMenu.group.setVisible(false);
		this.setControlVisible(this.menuButton, false);
		const canAdvance = outcome === 'win'
			&& this.model.levelId < LEVELS.length - 1;
		this.outcomeButton.text.setText(this.t(canAdvance ? 'next' : 'levels'));
		this.outcomeAction = canAdvance
			? this.onNextLevel
			: this.onOpenLevels;
		const isLose = outcome === 'lose';
		this.setControlVisible(this.restartButton, false);
		this.setControlVisible(this.outcomeButton, false);
		this.infoWindow.setVisible(!isLose);
		this.loseWindow.setVisible(isLose);
		const window = isLose ? this.loseWindow : this.infoWindow;
		window.message.setText(message);
		window.outcomeButton.text.setText(this.t(canAdvance ? 'next' : 'levels'));
		window.restartButton.button.setY(isLose ? 440 : 510);
		window.restartButton.text.setY(isLose ? 440 : 510);
		window.outcomeButton.button.setY(isLose ? 510 : 440);
		window.outcomeButton.text.setY(isLose ? 510 : 440);
		this.windowBackdrop.setVisible(true);
	}

	isModalOpen() {
		return this.missionWindow.visible
			|| this.menuWindow.visible
			|| this.optionsMenu.group.visible
			|| this.infoWindow.visible
			|| this.loseWindow.visible;
	}

	openMenu() {
		this.missionWindow.setVisible(false);
		this.infoWindow.setVisible(false);
		this.loseWindow.setVisible(false);
		this.optionsMenu.group.setVisible(false);
		this.menuWindow.setVisible(true);
		this.windowBackdrop.setVisible(true);
	}

	closeMenu() {
		this.menuWindow.setVisible(false);
		this.windowBackdrop.setVisible(false);
	}

	openOptions() {
		this.menuWindow.setVisible(false);
		this.optionsMenu.group.setVisible(true);
		this.windowBackdrop.setVisible(true);
	}

	updateLocalizedText() {
		this.menuButton.text.setText(this.t('menu'));
		this.restartButton.text.setText(this.t('restart'));
		this.outcomeButton.text.setText(this.t(
			this.outcomeAction === this.onNextLevel ? 'next' : 'levels',
		));
		this.menuRestartButton.text.setText(this.t('restart'));
		this.menuLevelsButton.text.setText(this.t('levels'));
		this.menuOptionsButton.text.setText(this.t('options'));
		this.closeMenuButton.text.setText(this.t('close'));
		for (const window of [this.infoWindow, this.loseWindow]) {
			window.restartButton.text.setText(this.t('restart'));
			window.outcomeButton.text.setText(this.t(
				this.outcomeAction === this.onNextLevel ? 'next' : 'levels',
			));
		}
		this.optionsMenu.updateLocalizedText();
		for (const [index, button] of this.levelButtons.entries()) {
			button.text.setText(this.t('level', { number: index + 1 }));
		}
		this.update();
	}

	setControlVisible(control, visible) {
		control.button.setVisible(visible);
		control.text.setVisible(visible);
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
