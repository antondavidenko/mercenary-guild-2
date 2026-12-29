export const DIFFICULTIES = ['easy', 'normal', 'hard', 'impossible'];
export const DEFAULT_DIFFICULTY = 'normal';
export const DIFFICULTY_SETTING_KEY = 'mercenary-guild:difficulty';

function browserStorage() {
	try {
		return globalThis.localStorage;
	} catch (error) {
		console.warn('Unable to access local storage for difficulty.', error);
		return null;
	}
}

export function loadDifficulty(storage = browserStorage()) {
	try {
		const difficulty = storage?.getItem(DIFFICULTY_SETTING_KEY);
		return DIFFICULTIES.includes(difficulty)
			? difficulty
			: DEFAULT_DIFFICULTY;
	} catch (error) {
		console.warn(`Unable to read difficulty setting "${DIFFICULTY_SETTING_KEY}".`, error);
		return DEFAULT_DIFFICULTY;
	}
}

export function saveDifficulty(difficulty, storage = browserStorage()) {
	if (!DIFFICULTIES.includes(difficulty)) {
		throw new RangeError(`Unknown difficulty "${difficulty}".`);
	}
	try {
		storage?.setItem(DIFFICULTY_SETTING_KEY, difficulty);
	} catch (error) {
		console.warn(`Unable to save difficulty setting "${DIFFICULTY_SETTING_KEY}".`, error);
	}
}

export function nextDifficulty(current) {
	const currentIndex = DIFFICULTIES.indexOf(current);
	return DIFFICULTIES[(Math.max(currentIndex, 0) + 1) % DIFFICULTIES.length];
}
