import { calculateCpuMove, calculateMovementArea, isMoveAllowed } from './movement.js';
import { LEVELS } from './data.js';
import {
	FINAL_WIN_MESSAGE,
	LOSE_MESSAGE,
	WIN_MESSAGE,
} from '../config/sceneConfig.js';

export class GameFlowController {
	constructor(model, board, hud, audio, localization) {
		this.model = model;
		this.board = board;
		this.hud = hud;
		this.audio = audio;
		this.localization = localization;
		this.locked = false;
	}

	handleTileClick(x, y) {
		if (this.locked || this.hud.isModalOpen()) return;

		const clickedUnit = this.model.getUnitAt(x, y);
		const selected = this.model.selectedUnit;
		if (selected && selected.x === x && selected.y === y) {
			this.audio.playSfx('select', 0.22, { detune: -400 });
			this.model.selectedUnit = null;
			this.board.clearSelections();
			this.hud.update();
			return;
		}

		if (selected && (!clickedUnit || clickedUnit.teamId === 1)
			&& isMoveAllowed(this.model, selected, x, y)) {
			this.movePlayerUnit(selected, x, y, clickedUnit);
			return;
		}

		if (!selected && clickedUnit?.teamId === 0) {
			this.model.selectedUnit = clickedUnit;
			this.audio.playSfx('select', 0.25);
		}

		this.showSelections(clickedUnit);
		this.hud.update(clickedUnit);
	}

	showSelections(targetUnit) {
		this.board.clearSelections();
		const selected = this.model.selectedUnit;
		if (selected) this.board.showSelectionArea(
			this.board.whiteSelections,
			calculateMovementArea(selected.x, selected.y, this.model.getType(selected).movementId),
		);
		if (targetUnit && targetUnit.id !== selected?.id) {
			this.board.showSelectionArea(
				this.board.redSelections,
				calculateMovementArea(
					targetUnit.x,
					targetUnit.y,
					this.model.getType(targetUnit).movementId,
				),
			);
		}
	}

	movePlayerUnit(unit, x, y, targetUnit) {
		this.locked = true;
		if (targetUnit) this.capture(targetUnit);
		this.move(unit, x, y);
		this.model.selectedUnit = null;
		this.board.clearSelections();
		this.hud.update();
		this.board.moveUnit(unit, () => this.makeCpuMove());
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
		if (targetUnit) this.capture(targetUnit);
		this.move(move.unit, move.x, move.y);
		this.board.moveUnit(move.unit, () => {
			if (this.model.getUnitsByTeam(0).length === 0) {
				this.showLose();
			} else {
				this.locked = false;
			}
		});
	}

	move(unit, x, y) {
		this.audio.playSfx('move', 0.26);
		this.model.moveUnit(unit, x, y);
	}

	capture(unit) {
		this.audio.playSfx('capture', 0.48);
		this.model.captureUnit(unit);
		this.board.hideUnit(unit);
	}

	showWin() {
		this.audio.playSfx('victory', 0.42);
		const isFinalLevel = this.model.levelId === LEVELS.length - 1;
		const message = isFinalLevel
			? this.localization?.t('finalWinMessage') ?? FINAL_WIN_MESSAGE
			: this.localization?.t('winMessage') ?? WIN_MESSAGE;
		this.showInfo(message, 'win');
	}

	showLose() {
		this.audio.playSfx('defeat', 0.4);
		this.showInfo(this.localization?.t('loseMessage') ?? LOSE_MESSAGE, 'lose');
	}

	showInfo(message, outcome) {
		this.locked = false;
		this.hud.showInfo(message, outcome);
	}
}
