import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MaxRectsPacker } from 'maxrects-packer';
import sharp from 'sharp';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const assetsDir = join(projectRoot, 'assets');
const imagesDir = join(assetsDir, 'images');
const outDir = join(projectRoot, 'public/spritesheets');

const MAX_SIZE = 2048;
// Repeated edge pixels and a gap keep neighbours from bleeding in when the game scales sprites.
const EXTRUDE = 1;
const PADDING = 2;

async function readDefinitions() {
	const mapFiles = (await readdir(imagesDir, { recursive: true }))
		.filter((file) => basename(file) === 'sheets-map.json')
		.sort();
	const definitions = [];

	for (const file of mapFiles) {
		const { list } = JSON.parse(await readFile(join(imagesDir, file), 'utf8'));
		definitions.push(...list);
	}

	return definitions;
}

async function readSprite(entry) {
	const input = resolve(assetsDir, entry);
	const alias = relative(imagesDir, input).split(sep).join('/');

	try {
		const { width, height } = await sharp(input).metadata();
		return { alias, input, width, height };
	} catch (error) {
		throw new Error(`Cannot read "${entry}": ${error.message}`);
	}
}

async function buildSheet(name, sprites) {
	const packer = new MaxRectsPacker(MAX_SIZE, MAX_SIZE, PADDING, {
		pot: false,
		square: false,
		allowRotation: false,
	});
	packer.addArray(sprites.map((sprite) => ({
		width: sprite.width + EXTRUDE * 2,
		height: sprite.height + EXTRUDE * 2,
		data: sprite,
	})));

	const [bin] = packer.bins;
	if (packer.bins.length > 1 || bin.width > MAX_SIZE || bin.height > MAX_SIZE) {
		throw new Error(`Sheet "${name}" does not fit into ${MAX_SIZE}x${MAX_SIZE}, split it into several sheets.`);
	}

	const layers = await Promise.all(bin.rects.map(async ({ x, y, data }) => ({
		left: x,
		top: y,
		input: await sharp(data.input)
			.ensureAlpha()
			.extend({ top: EXTRUDE, bottom: EXTRUDE, left: EXTRUDE, right: EXTRUDE, extendWith: 'copy' })
			.png()
			.toBuffer(),
	})));

	await sharp({
		create: { width: bin.width, height: bin.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
	})
		.composite(layers)
		.png({ compressionLevel: 9 })
		.toFile(join(outDir, `${name}.png`));

	console.log(`${name}.png: ${sprites.length} sprites, ${bin.width}x${bin.height}`);

	// Quintus sprite sheet options: every image is a one-frame sheet inside the shared PNG.
	const frames = bin.rects
		.map(({ x, y, data }) => [data.alias, {
			sx: x + EXTRUDE,
			sy: y + EXTRUDE,
			tileW: data.width,
			tileH: data.height,
			cols: 1,
		}])
		.sort(([a], [b]) => a.localeCompare(b));

	return Object.fromEntries(frames);
}

async function build() {
	const definitions = await readDefinitions();
	const sheetNames = new Set();
	const aliases = new Set();

	await rm(outDir, { recursive: true, force: true });
	await mkdir(outDir, { recursive: true });

	const sheets = {};
	for (const { name, entries } of definitions) {
		if (sheetNames.has(name)) {
			throw new Error(`Sheet "${name}" is defined twice.`);
		}
		sheetNames.add(name);

		const paths = entries.split(',').map((entry) => entry.trim()).filter(Boolean);
		const sprites = await Promise.all(paths.map(readSprite));

		for (const { alias } of sprites) {
			if (aliases.has(alias)) {
				throw new Error(`Image "${alias}" is listed more than once.`);
			}
			aliases.add(alias);
		}

		sheets[name] = await buildSheet(name, sprites);
	}

	await writeFile(join(outDir, 'sheets.json'), `${JSON.stringify(sheets, null, '\t')}\n`);
}

build().catch((error) => {
	console.error(error.message);
	process.exitCode = 1;
});
