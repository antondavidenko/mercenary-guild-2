import { execFile as execFileCallback } from 'node:child_process';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, extname, resolve } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFile = promisify(execFileCallback);
const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const sourceDirectory = resolve(projectRoot, 'assets', 'sounds');
const outputDirectory = resolve(projectRoot, 'public', 'sounds');
const sampleRate = 22050;
const spriteGap = 0.05;

function createRandom(seed) {
	let state = seed >>> 0;
	return () => {
		state = (state * 1664525 + 1013904223) >>> 0;
		return state / 0x100000000 * 2 - 1;
	};
}

function render(duration, addSamples) {
	const samples = new Float32Array(Math.ceil(duration * sampleRate));
	addSamples(samples);

	let peak = 0;
	for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
	if (peak > 0.98) {
		for (let index = 0; index < samples.length; index += 1) samples[index] *= 0.98 / peak;
	}
	return samples;
}

function addTone(samples, start, duration, frequency, volume, options = {}) {
	const from = Math.floor(start * sampleRate);
	const length = Math.floor(duration * sampleRate);
	const attack = Math.max(1, Math.floor((options.attack ?? 0.012) * sampleRate));
	const endFrequency = options.endFrequency ?? frequency;
	let phase = 0;

	for (let offset = 0; offset < length && from + offset < samples.length; offset += 1) {
		const progress = offset / length;
		const envelope = Math.min(offset / attack, 1)
			* Math.pow(1 - progress, options.decay ?? 1.8);
		const currentFrequency = frequency + (endFrequency - frequency) * progress;
		phase += Math.PI * 2 * currentFrequency / sampleRate;
		let wave = Math.sin(phase);
		for (let harmonic = 2; harmonic <= (options.harmonics ?? 1); harmonic += 1) {
			wave += Math.sin(phase * harmonic) / harmonic;
		}
		samples[from + offset] += wave * envelope * volume;
	}
}

function addNoise(samples, start, duration, volume, seed, cutoff = 1) {
	const random = createRandom(seed);
	const from = Math.floor(start * sampleRate);
	const length = Math.floor(duration * sampleRate);
	let filtered = 0;

	for (let offset = 0; offset < length && from + offset < samples.length; offset += 1) {
		const progress = offset / length;
		filtered += cutoff * (random() - filtered);
		const envelope = Math.pow(1 - progress, 2.5);
		samples[from + offset] += filtered * envelope * volume;
	}
}

function encodeWav(samples) {
	const dataSize = samples.length * 2;
	const buffer = Buffer.alloc(44 + dataSize);
	buffer.write('RIFF', 0);
	buffer.writeUInt32LE(36 + dataSize, 4);
	buffer.write('WAVEfmt ', 8);
	buffer.writeUInt32LE(16, 16);
	buffer.writeUInt16LE(1, 20);
	buffer.writeUInt16LE(1, 22);
	buffer.writeUInt32LE(sampleRate, 24);
	buffer.writeUInt32LE(sampleRate * 2, 28);
	buffer.writeUInt16LE(2, 32);
	buffer.writeUInt16LE(16, 34);
	buffer.write('data', 36);
	buffer.writeUInt32LE(dataSize, 40);

	for (let index = 0; index < samples.length; index += 1) {
		const value = Math.max(-1, Math.min(1, samples[index]));
		buffer.writeInt16LE(Math.round(value * 32767), 44 + index * 2);
	}
	return buffer;
}

const sounds = {
	'select.wav': render(0.22, (samples) => {
		addTone(samples, 0, 0.18, 660, 0.48, { harmonics: 2 });
		addTone(samples, 0.07, 0.14, 990, 0.3);
	}),
	'move.wav': render(0.35, (samples) => {
		addNoise(samples, 0, 0.18, 0.42, 17, 0.32);
		addTone(samples, 0.02, 0.24, 105, 0.55, { endFrequency: 72, decay: 2.8 });
		addTone(samples, 0.16, 0.12, 82, 0.22);
	}),
	'capture.wav': render(0.48, (samples) => {
		addNoise(samples, 0, 0.3, 0.9, 29, 0.58);
		addTone(samples, 0, 0.34, 170, 0.72, {
			endFrequency: 48,
			decay: 1.4,
			harmonics: 3,
		});
		addTone(samples, 0.16, 0.28, 380, 0.32, { endFrequency: 190 });
	}),
	'button.wav': render(0.12, (samples) => {
		addTone(samples, 0, 0.08, 740, 0.4, { decay: 3.5 });
		addTone(samples, 0.025, 0.08, 1110, 0.28, { decay: 3 });
	}),
	'victory.wav': render(1.12, (samples) => {
		[
			[0, 523.25],
			[0.18, 659.25],
			[0.36, 783.99],
			[0.6, 1046.5],
		].forEach(([start, frequency], index) => {
			addTone(samples, start, index === 3 ? 0.5 : 0.34, frequency, 0.38, {
				attack: 0.02,
				decay: 1.2,
				harmonics: 2,
			});
		});
	}),
	'defeat.wav': render(0.92, (samples) => {
		[
			[0, 392],
			[0.24, 329.63],
			[0.5, 261.63],
		].forEach(([start, frequency]) => {
			addTone(samples, start, 0.38, frequency, 0.42, {
				attack: 0.02,
				decay: 1.5,
				endFrequency: frequency * 0.96,
			});
		});
	}),
	'medieval-theme.wav': render(8, (samples) => {
		const melody = [
			[0, 293.66], [0.5, 349.23], [1, 440], [1.5, 392],
			[2, 349.23], [2.5, 293.66], [3, 261.63], [3.5, 293.66],
			[4, 329.63], [4.5, 392], [5, 349.23], [5.5, 293.66],
			[6, 261.63], [6.5, 293.66], [7, 349.23], [7.5, 293.66],
		];

		for (const [start, frequency] of melody) {
			addTone(samples, start, 0.68, frequency, 0.09, {
				attack: 0.035,
				decay: 1.7,
				harmonics: 4,
			});
			addTone(samples, start + 0.14, 0.42, frequency * 2, 0.025, {
				attack: 0.08,
				decay: 2.5,
				harmonics: 2,
			});
		}

		for (const start of [0, 2, 4, 6]) {
			addTone(samples, start, 1.95, 146.83, 0.055, {
				attack: 0.12,
				decay: 0.65,
				harmonics: 3,
			});
		}
		for (const start of [0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25, 3.75,
			4.25, 4.75, 5.25, 5.75, 6.25, 6.75, 7.25, 7.75]) {
			addTone(samples, start, 0.26, 587.33, 0.018, {
				attack: 0.01,
				decay: 3.5,
				harmonics: 2,
			});
		}
	}),
	'strategy-theme.wav': render(8, (samples) => {
		const melody = [
			[0, 261.63], [0.75, 329.63], [1.5, 392], [2.25, 440],
			[3, 392], [3.5, 329.63], [4, 293.66], [4.75, 349.23],
			[5.5, 440], [6.25, 392], [7, 349.23],
		];

		for (const [start, frequency] of melody) {
			addTone(samples, start, 0.9, frequency, 0.075, {
				attack: 0.08,
				decay: 1.1,
				harmonics: 3,
			});
			addTone(samples, start + 0.18, 0.58, frequency * 2, 0.018, {
				attack: 0.09,
				decay: 1.8,
			});
		}

		[
			[0, 130.81],
			[2, 110],
			[4, 146.83],
			[6, 110],
		].forEach(([start, frequency]) => {
			addTone(samples, start, 1.95, frequency, 0.05, {
				attack: 0.18,
				decay: 0.5,
				harmonics: 2,
			});
		});
	}),
	'battle-theme.wav': render(8, (samples) => {
		const melody = [
			587.33, 698.46, 783.99, 698.46,
			587.33, 523.25, 587.33, 783.99,
			880, 783.99, 698.46, 587.33,
			523.25, 587.33, 698.46, 587.33,
		];

		melody.forEach((frequency, index) => {
			const start = index * 0.5;
			addTone(samples, start, 0.42, frequency, 0.08, {
				attack: 0.018,
				decay: 2.5,
				harmonics: 5,
			});
			addTone(samples, start + 0.25, 0.2, frequency, 0.025, {
				attack: 0.01,
				decay: 3.5,
				harmonics: 3,
			});
		});

		for (const start of [0, 1, 2, 3, 4, 5, 6, 7]) {
			addTone(samples, start, 0.72, 73.42, 0.09, {
				attack: 0.01,
				decay: 2.1,
				harmonics: 3,
			});
		}
		for (let beat = 0; beat < 16; beat += 1) {
			addNoise(
				samples,
				beat * 0.5,
				0.14,
				beat % 4 === 0 ? 0.035 : 0.018,
				beat + 41,
				0.65,
			);
		}
	}),
};

await mkdir(sourceDirectory, { recursive: true });
await Promise.all(Object.entries(sounds).map(async ([name, samples]) => {
	try {
		await writeFile(resolve(sourceDirectory, name), encodeWav(samples), { flag: 'wx' });
	} catch (error) {
		if (error.code !== 'EEXIST') throw error;
	}
}));

const soundFiles = (await readdir(sourceDirectory))
	.filter((name) => extname(name).toLowerCase() === '.wav')
	.sort((left, right) => {
		const leftIndex = Object.keys(sounds).indexOf(left);
		const rightIndex = Object.keys(sounds).indexOf(right);
		if (leftIndex === -1) return rightIndex === -1 ? left.localeCompare(right) : 1;
		if (rightIndex === -1) return -1;
		return leftIndex - rightIndex;
	});

if (soundFiles.length === 0) {
	throw new Error(`No WAV files found in ${sourceDirectory}.`);
}

async function probeDuration(file) {
	const { stdout } = await execFile('ffprobe', [
		'-v',
		'error',
		'-show_entries',
		'format=duration',
		'-of',
		'default=noprint_wrappers=1:nokey=1',
		file,
	]);
	const duration = Number.parseFloat(stdout);
	if (!Number.isFinite(duration)) throw new Error(`Unable to read duration for ${file}.`);
	return duration;
}

let durations;
try {
	durations = await Promise.all(soundFiles.map((name) => (
		probeDuration(resolve(sourceDirectory, name))
	)));
} catch (error) {
	const message = error.code === 'ENOENT'
		? 'ffmpeg and ffprobe are required to build the sound sprite.'
		: error.stderr?.trim() || error.message;
	throw new Error(`Unable to inspect source audio: ${message}`, { cause: error });
}

const spritemap = {};
const musicKeys = new Set(['medieval-theme', 'strategy-theme', 'battle-theme']);
let cursor = 0;
for (const [index, name] of soundFiles.entries()) {
	const key = basename(name, extname(name));
	const end = cursor + durations[index];
	spritemap[key] = {
		start: Number(cursor.toFixed(6)),
		end: Number(end.toFixed(6)),
		...(musicKeys.has(key) ? { loop: true } : {}),
	};
	cursor = end + (index < soundFiles.length - 1 ? spriteGap : 0);
}

const inputs = soundFiles.flatMap((name) => ['-i', resolve(sourceDirectory, name)]);
const filters = [];
const concatInputs = [];
for (let index = 0; index < soundFiles.length; index += 1) {
	filters.push(
		`[${index}:a]aresample=${sampleRate},aformat=sample_fmts=fltp:channel_layouts=mono,`
		+ `asetpts=PTS-STARTPTS[sound${index}]`,
	);
	concatInputs.push(`[sound${index}]`);
	if (index < soundFiles.length - 1) {
		filters.push(`anullsrc=r=${sampleRate}:cl=mono:d=${spriteGap}[gap${index}]`);
		concatInputs.push(`[gap${index}]`);
	}
}
filters.push(
	`${concatInputs.join('')}concat=n=${concatInputs.length}:v=0:a=1[sprite]`,
);

await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });

const oggFile = resolve(outputDirectory, 'sound-sprite.ogg');
const mp3File = resolve(outputDirectory, 'sound-sprite.mp3');
const filter = filters.join(';');

try {
	await Promise.all([
		execFile('ffmpeg', [
			'-y',
			...inputs,
			'-filter_complex',
			filter,
			'-map',
			'[sprite]',
			'-c:a',
			'libvorbis',
			'-q:a',
			'4',
			oggFile,
		]),
		execFile('ffmpeg', [
			'-y',
			...inputs,
			'-filter_complex',
			filter,
			'-map',
			'[sprite]',
			'-c:a',
			'libmp3lame',
			'-q:a',
			'4',
			mp3File,
		]),
	]);
} catch (error) {
	const message = error.code === 'ENOENT'
		? 'ffmpeg and ffprobe are required to build the sound sprite.'
		: error.stderr?.trim() || error.message;
	throw new Error(`Unable to build sound sprite: ${message}`, { cause: error });
}

await writeFile(
	resolve(outputDirectory, 'sound-sprite.json'),
	`${JSON.stringify({
		resources: [
			'sounds/sound-sprite.ogg',
			'sounds/sound-sprite.mp3',
		],
		spritemap,
	}, null, 2)}\n`,
);

console.log(`Built sound sprite from ${soundFiles.length} source files.`);
