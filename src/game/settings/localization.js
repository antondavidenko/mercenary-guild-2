export const LOCALES = ['en', 'uk'];
export const DEFAULT_LOCALE = 'en';
export const LANGUAGE_SETTING_KEY = 'mercenary-guild:locale';

function browserStorage() {
	try {
		return globalThis.localStorage;
	} catch (error) {
		console.warn('Unable to access local storage for localization settings.', error);
		return null;
	}
}

export class Localization {
	constructor(storage = browserStorage()) {
		this.storage = storage;
		this.locale = this.loadLocale();
		this.dictionaries = {};
		this.listeners = new Set();
	}

	loadLocale() {
		try {
			const locale = this.storage?.getItem(LANGUAGE_SETTING_KEY);
			return LOCALES.includes(locale) ? locale : DEFAULT_LOCALE;
		} catch (error) {
			console.warn(`Unable to read localization setting "${LANGUAGE_SETTING_KEY}".`, error);
			return DEFAULT_LOCALE;
		}
	}

	setDictionaries(dictionaries) {
		this.dictionaries = dictionaries;
	}

	subscribe(listener) {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	t(key, replacements = {}) {
		const dictionary = this.dictionaries[this.locale] ?? {};
		const fallback = this.dictionaries[DEFAULT_LOCALE] ?? {};
		let value = dictionary[key] ?? fallback[key];

		if (value === undefined) {
			console.warn(`Missing localization key "${key}" for locale "${this.locale}".`);
			return key;
		}

		for (const [name, replacement] of Object.entries(replacements)) {
			value = value.replaceAll(`{${name}}`, String(replacement));
		}
		return value;
	}

	toggleLocale() {
		const currentIndex = LOCALES.indexOf(this.locale);
		this.locale = LOCALES[(currentIndex + 1) % LOCALES.length];
		try {
			this.storage?.setItem(LANGUAGE_SETTING_KEY, this.locale);
		} catch (error) {
			console.warn(`Unable to save localization setting "${LANGUAGE_SETTING_KEY}".`, error);
		}
		for (const listener of this.listeners) {
			listener(this.locale);
		}
		return this.locale;
	}
}

export const globalLocalization = new Localization();
