export const FIELD_TYPE_NAMES = ['ground', 'grass', 'stones'];

export const FIELD_TYPE_SETTING_KEY = 'mercenary-guild:field-type';

export const DEFAULT_FIELD_TYPE = 'ground';

function browserStorage() {
	try {
		return globalThis.localStorage;
	} catch (error) {
		console.warn('Unable to access local storage for field type.', error);
		return null;
	}
}

export function loadFieldType(storage = browserStorage()) {
	try {
		const fieldType = storage?.getItem(FIELD_TYPE_SETTING_KEY);
		return FIELD_TYPE_NAMES.includes(fieldType)
			? fieldType
			: DEFAULT_FIELD_TYPE;
	} catch (error) {
		console.warn(`Unable to read field type setting "${FIELD_TYPE_SETTING_KEY}".`, error);
		return DEFAULT_FIELD_TYPE;
	}
}

export function saveFieldType(fieldType, storage = browserStorage()) {
	if (!FIELD_TYPE_NAMES.includes(fieldType)) {
		throw new RangeError(`Unknown field type "${fieldType}".`);
	}
	try {
		storage?.setItem(FIELD_TYPE_SETTING_KEY, fieldType);
	} catch (error) {
		console.warn(`Unable to save field type setting "${FIELD_TYPE_SETTING_KEY}".`, error);
	}
}

export function nextFieldType(current) {
	const index = FIELD_TYPE_NAMES.indexOf(current);
	return FIELD_TYPE_NAMES[(Math.max(index, 0) + 1) % FIELD_TYPE_NAMES.length];
}
