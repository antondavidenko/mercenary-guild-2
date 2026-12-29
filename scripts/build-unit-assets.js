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
const spriteSourcePath = join(unitsDir, 'source/concept-lineup-isometric.png');
const spriteWidth = 136;
const tileHeight = 136;
const spriteHeight = tileHeight + 68;
const groundInset = 8;
const targetTallestUnitHeight = 190;
const teams = [
	{ name: 'blue' },
	{ name: 'red', tint: tintBlueToRed },
	{ name: 'green', tint: tintBlueToGreen },
	{ name: 'purple', tint: tintBlueToPurple },
];

async function makeSprite(input, scale) {
	const sourceMetadata = await sharp(input).metadata();
	const height = Math.round(sourceMetadata.height * scale);
	const resized = await sharp(input)
		.resize({ height, fit: 'inside', kernel: sharp.kernel.lanczos3 })
		.toBuffer();
	const metadata = await sharp(resized).metadata();
	const left = Math.floor((spriteWidth - metadata.width) / 2);
	const top = spriteHeight - groundInset - metadata.height;
	const character = {
		input: resized,
		left,
		top,
	};

	const sprite = await sharp({
		create: {
			width: spriteWidth,
			height: spriteHeight,
			channels: 4,
			background: { r: 0, g: 0, b: 0, alpha: 0 },
		},
	})
		.composite([character])
		.png()
		.toBuffer();

	const { data, info } = await sharp(sprite)
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });
	for (let index = 0; index < data.length; index += 4) {
		if (data[index + 3] === 0) {
			data[index] = 255;
			data[index + 1] = 255;
			data[index + 2] = 255;
		}
	}
	return sharp(data, { raw: info }).png().toBuffer();
}

async function makeShadow() {
	return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="48">
		<defs>
			<filter id="blur" x="-30%" y="-40%" width="160%" height="180%">
				<feGaussianBlur stdDeviation="3.5"/>
			</filter>
		</defs>
		<ellipse cx="48" cy="24" rx="36" ry="16" fill="#111827" opacity=".45" filter="url(#blur)"/>
	</svg>`))
		.png()
		.toBuffer();
}

for (const { name } of teams) {
	await mkdir(join(unitsDir, name), { recursive: true });
}

const characterBounds = await findCharacterBounds(spriteSourcePath);
const characters = await Promise.all(
	characterBounds.map(bounds => extractRegion(spriteSourcePath, bounds)),
);
const tallestCharacterHeight = Math.max(
	...(await Promise.all(characters.map(async character => (await sharp(character).metadata()).height))),
);
const characterScale = targetTallestUnitHeight / tallestCharacterHeight;

await sharp(await makeShadow()).toFile(join(unitsDir, 'shadow.png'));

for (let type = 1; type <= characters.length; type += 1) {
	const character = characters[type - 1];
	const blue = await makeSprite(character, characterScale);

	for (const team of teams) {
		const colored = team.tint ? await team.tint(blue) : blue;
		await sharp(colored).toFile(
			join(unitsDir, team.name, `${team.name}${type}.png`),
		);
	}
}

console.log('Generated six 2x blue, red, green, and purple unit designs and a shadow.');
