import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
	extractRegion,
	findCharacterBounds,
	tintBlueToGreen,
	tintBlueToPurple,
	tintBlueToRed,
} from './lib/unit-art.js';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const unitsDir = join(projectRoot, 'assets/images/units');
const sourcePath = join(unitsDir, 'source/concept-lineup.png');
const outputPath = join(projectRoot, 'assets/images/ui/header.png');
const width = 545;
const height = 220;
const offsetLeft = 30;
const teamTints = {
	green: tintBlueToGreen,
	purple: tintBlueToPurple,
	red: tintBlueToRed,
};

const composition = [
	{ type: 5, team: 'blue', left: -10 + offsetLeft, top: 45, height: 330, scale: 1, mirror: true },
	{ type: 2, team: 'blue', left: 360 + offsetLeft, top: 44, height: 330, scale: 1 },

	{ type: 3, team: 'red', left: 75 + offsetLeft, top: 28, height: 340, scale: 1, mirror: true },
	{ type: 4, team: 'green', left: 280 + offsetLeft, top: 27, height: 340, scale: 1 },

	{ type: 6, team: 'purple', left: 160 + offsetLeft, top: 0, height: 360, scale: 1.1 },
];

async function makeHeaderUnit(character, config) {
	const tint = teamTints[config.team];
	const colored = tint ? await tint(character) : character;
	let image = sharp(colored);
	if (config.mirror) image = image.flop();
	const resized = await image
		.resize({
			height: Math.round(config.height * config.scale),
			fit: 'inside',
			kernel: sharp.kernel.lanczos3,
		})
		.png()
		.toBuffer();
	const metadata = await sharp(resized).metadata();
	const visibleHeight = Math.min(metadata.height, height - Math.max(config.top, 0));

	return sharp(resized)
		.extract({
			left: 0,
			top: 0,
			width: metadata.width,
			height: visibleHeight,
		})
		.png()
		.toBuffer();
}

await mkdir(join(projectRoot, 'assets/images/ui'), { recursive: true });

const bounds = await findCharacterBounds(sourcePath);
const characters = await Promise.all(
	bounds.map(characterBounds => extractRegion(sourcePath, characterBounds)),
);
const layers = await Promise.all(composition.map(async config => ({
	input: await makeHeaderUnit(characters[config.type - 1], config),
	left: config.left,
	top: config.top,
})));

await sharp({
	create: {
		width,
		height,
		channels: 4,
		background: { r: 0, g: 0, b: 0, alpha: 0 },
	},
})
	.composite(layers)
	.png()
	.toFile(outputPath);

console.log('Generated the unit lineup header.');
