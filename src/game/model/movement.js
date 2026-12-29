const BOARD_SIZE = 8;

function isInside(x, y) {
	return x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE;
}

export function calculateMovementArea(x, y, movementId) {
	const cells = new Map();
	const add = (targetX, targetY) => {
		if (isInside(targetX, targetY) && (targetX !== x || targetY !== y)) {
			cells.set(`${targetX}:${targetY}`, { x: targetX, y: targetY });
		}
	};

	if (movementId.startsWith('cell')) {
		const range = Number(movementId.slice(4));
		for (let dx = -range; dx <= range; dx += 1) {
			const remaining = range - Math.abs(dx);
			for (let dy = -remaining; dy <= remaining; dy += 1) add(x + dx, y + dy);
		}
	} else if (movementId === 'lines') {
		for (let index = 0; index < BOARD_SIZE; index += 1) {
			add(index, y);
			add(x, index);
		}
	} else if (movementId === 'diagonals') {
		for (let offset = -BOARD_SIZE; offset < BOARD_SIZE; offset += 1) {
			add(x + offset, y + offset);
			add(x + offset, y - offset);
		}
	}

	return [...cells.values()];
}

export function isMoveAllowed(model, unit, x, y) {
	return calculateMovementArea(unit.x, unit.y, model.getType(unit).movementId)
		.some((cell) => cell.x === x && cell.y === y);
}

export function calculateCpuMove(model) {
	const cpuUnits = model.getUnitsByTeam(1);
	if (cpuUnits.length === 0) return null;

	const candidates = [];
	for (const unit of cpuUnits) {
		const queue = [{ x: unit.x, y: unit.y, first: null, depth: 0 }];
		const visited = new Set([`${unit.x}:${unit.y}`]);
		let fallback = null;

		while (queue.length > 0) {
			const current = queue.shift();
			const area = calculateMovementArea(
				current.x,
				current.y,
				model.getType(unit).movementId,
			);

			for (const cell of area) {
				const key = `${cell.x}:${cell.y}`;
				if (visited.has(key)) continue;
				visited.add(key);

				const occupant = model.getUnitAt(cell.x, cell.y);
				const first = current.first ?? cell;
				const isTarget = occupant?.teamId === 0;
				if (isTarget) {
					candidates.push({
						unit,
						x: first.x,
						y: first.y,
						targetDistance: current.depth + 1,
					});
					queue.length = 0;
					break;
				}
				if (occupant?.teamId === 1) continue;

				fallback ??= { unit, x: first.x, y: first.y };
				queue.push({ ...cell, first, depth: current.depth + 1 });
			}
		}

		if (!candidates.some((candidate) => candidate.unit.id === unit.id) && fallback) {
			candidates.push({ ...fallback, targetDistance: Number.POSITIVE_INFINITY });
		}
	}

	candidates.sort((a, b) => a.targetDistance - b.targetDistance);
	return candidates[0] ?? null;
}
