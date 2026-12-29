export const TEAM_COLOR_NAMES = ['blue', 'red', 'green', 'purple'];

export const TEAM_COLOR_VALUES = {
	blue: 0x2878c8,
	red: 0xd64545,
	green: 0x3baf70,
	purple: 0x8c5ac8,
};

export const TEAM_COLOR_SETTING_KEYS = {
	player: 'mercenary-guild:player-color',
	enemy: 'mercenary-guild:enemy-color',
};

export const DEFAULT_TEAM_COLORS = {
	player: 'blue',
	enemy: 'red',
};

function browserStorage() {
	try {
		return globalThis.localStorage;
	} catch (error) {
		console.warn('Unable to access local storage for team colors.', error);
		return null;
	}
}

function readColor(storage, key, fallback) {
	try {
		const color = storage?.getItem(key);
		return TEAM_COLOR_NAMES.includes(color) ? color : fallback;
	} catch (error) {
		console.warn(`Unable to read team color setting "${key}".`, error);
		return fallback;
	}
}

function writeColor(storage, key, color) {
	try {
		storage?.setItem(key, color);
	} catch (error) {
		console.warn(`Unable to save team color setting "${key}".`, error);
	}
}

export function loadTeamColors(storage = browserStorage()) {
	const player = readColor(
		storage,
		TEAM_COLOR_SETTING_KEYS.player,
		DEFAULT_TEAM_COLORS.player,
	);
	let enemy = readColor(
		storage,
		TEAM_COLOR_SETTING_KEYS.enemy,
		DEFAULT_TEAM_COLORS.enemy,
	);
	if (enemy === player) {
		enemy = TEAM_COLOR_NAMES.find((color) =>
			color !== player && color !== DEFAULT_TEAM_COLORS.player
		) ?? DEFAULT_TEAM_COLORS.enemy;
	}
	return { player, enemy };
}

export function saveTeamColors({ player, enemy }, storage = browserStorage()) {
	if (player === enemy) {
		throw new RangeError('Player and enemy colors must be different.');
	}
	writeColor(storage, TEAM_COLOR_SETTING_KEYS.player, player);
	writeColor(storage, TEAM_COLOR_SETTING_KEYS.enemy, enemy);
}

export function nextTeamColor(current, unavailable) {
	const start = TEAM_COLOR_NAMES.indexOf(current);
	for (let offset = 1; offset <= TEAM_COLOR_NAMES.length; offset += 1) {
		const index = (Math.max(start, 0) + offset) % TEAM_COLOR_NAMES.length;
		const color = TEAM_COLOR_NAMES[index];
		if (color !== unavailable) return color;
	}
	throw new RangeError('No alternative team color is available.');
}
