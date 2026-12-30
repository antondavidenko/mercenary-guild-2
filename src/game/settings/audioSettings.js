export const AUDIO_SETTINGS_KEYS = {
	music: 'mercenary-guild:music-enabled',
	sfx: 'mercenary-guild:sfx-enabled',
};

function readBoolean(storage, key, fallback) {
	if (!storage) return fallback;

	try {
		const value = storage.getItem(key);
		if (value === 'true') return true;
		if (value === 'false') return false;
		return fallback;
	} catch (error) {
		console.warn(`Unable to read audio setting "${key}".`, error);
		return fallback;
	}
}

function writeBoolean(storage, key, value) {
	if (!storage) return;

	try {
		storage.setItem(key, String(value));
	} catch (error) {
		console.warn(`Unable to save audio setting "${key}".`, error);
	}
}

function browserStorage() {
	try {
		return globalThis.localStorage;
	} catch (error) {
		console.warn('Unable to access local storage for audio settings.', error);
		return null;
	}
}

export function loadAudioSettings(storage = browserStorage()) {
	return {
		musicEnabled: readBoolean(storage, AUDIO_SETTINGS_KEYS.music, true),
		sfxEnabled: readBoolean(storage, AUDIO_SETTINGS_KEYS.sfx, true),
	};
}

export function saveAudioSettings({ musicEnabled, sfxEnabled }, storage = browserStorage()) {
	writeBoolean(storage, AUDIO_SETTINGS_KEYS.music, musicEnabled);
	writeBoolean(storage, AUDIO_SETTINGS_KEYS.sfx, sfxEnabled);
}

const globalAudioSettings = loadAudioSettings();
const globalAudioListeners = new Set();

export function getGlobalAudioSettings() {
	return { ...globalAudioSettings };
}

export function subscribeToAudioSettings(listener) {
	globalAudioListeners.add(listener);
	return () => globalAudioListeners.delete(listener);
}

export function updateGlobalAudioSettings(changes) {
	Object.assign(globalAudioSettings, changes);
	saveAudioSettings(globalAudioSettings);
	for (const listener of globalAudioListeners) {
		listener({ ...globalAudioSettings });
	}
}
