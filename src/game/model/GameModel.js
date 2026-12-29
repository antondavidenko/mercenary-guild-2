import { LEVELS, UNIT_TYPES } from './data.js';
import { DEFAULT_TEAM_COLORS } from '../settings/teamColors.js';

export class GameModel {
	constructor(levelId = 0, random = Math.random, teamColors = DEFAULT_TEAM_COLORS) {
		this.levelId = levelId;
		this.fieldWidth = 8;
		this.fieldHeight = 8;
		this.tileSize = 68;
		this.selectedUnit = null;
		this.units = [];
		this.field = [];
		this.random = random;
		this.setTeamColors(teamColors);
		this.resetLevel(levelId);
	}

	resetLevel(levelId = this.levelId) {
		this.levelId = levelId;
		this.selectedUnit = null;
		this.units = [];
		this.field = Array.from({ length: this.fieldWidth }, () =>
			Array.from({ length: this.fieldHeight }, () => null),
		);

		for (const [index, placement] of LEVELS[levelId].entries()) {
			const position = levelId === 4
				? this.findEmptyRandomPosition()
				: { x: placement.x, y: placement.y };
			const unit = {
				id: index + 1,
				unitId: placement.unitId,
				teamId: placement.teamId,
				x: position.x,
				y: position.y,
				alive: true,
			};
			this.units.push(unit);
			this.field[position.x][position.y] = unit.id;
		}
	}

	findEmptyRandomPosition() {
		const emptyCells = [];
		for (let x = 0; x < this.fieldWidth; x += 1) {
			for (let y = 0; y < this.fieldHeight; y += 1) {
				if (this.field[x][y] === null) emptyCells.push({ x, y });
			}
		}
		return emptyCells[Math.floor(this.random() * emptyCells.length)];
	}

	getUnit(id) {
		return this.units[id - 1] ?? null;
	}

	getUnitAt(x, y) {
		const id = this.field[x]?.[y];
		return id ? this.getUnit(id) : null;
	}

	getUnitsByTeam(teamId) {
		return this.units.filter((unit) => unit.alive && unit.teamId === teamId);
	}

	getAsset(unit) {
		const team = unit.teamId === 0 ? this.teamColors.player : this.teamColors.enemy;
		return `units/${team}/${team}${unit.unitId}.png`;
	}

	setTeamColors(teamColors) {
		if (teamColors.player === teamColors.enemy) {
			throw new RangeError('Player and enemy colors must be different.');
		}
		this.teamColors = { ...teamColors };
	}

	getType(unit) {
		return UNIT_TYPES[unit.unitId - 1];
	}

	canOccupy(unit, x, y) {
		return unit.alive
			&& x >= 0
			&& x < this.fieldWidth
			&& y >= 0
			&& y < this.fieldHeight;
	}

	moveUnit(unit, x, y) {
		if (!this.canOccupy(unit, x, y)) {
			throw new RangeError(`Unit cannot move outside the field to ${x},${y}.`);
		}
		this.field[unit.x][unit.y] = null;
		unit.x = x;
		unit.y = y;
		this.field[x][y] = unit.id;
	}

	captureUnit(unit) {
		if (!unit?.alive) return;
		unit.alive = false;
		this.field[unit.x][unit.y] = null;
	}
}
