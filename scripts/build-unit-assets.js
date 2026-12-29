import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const unitsDir = join(projectRoot, 'assets/images/units');
const iconSourcePath = join(unitsDir, 'source/concept-lineup.png');
const spriteSourcePath = join(unitsDir, 'source/concept-lineup-isometric.png');
const spriteWidth = 136;
const tileHeight = 136;
const spriteHeight = tileHeight + 68;
const groundInset = 8;
const targetTallestUnitHeight = 190;
const alphaThreshold = 16;
const portraitCropOverrides = {
	6: { centerRatio: 0.43, size: 140, topOffset: 25 },
};

async function findCharacterBounds(sourcePath) {
	const { data, info } = await sharp(sourcePath)
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });
	const activeColumns = Array.from({ length: info.width }, (_, x) => {
		for (let y = 0; y < info.height; y += 1) {
			if (data[(y * info.width + x) * 4 + 3] > alphaThreshold) return true;
		}
		return false;
	});
	const ranges = [];
	let rangeStart = -1;

	for (let x = 0; x <= info.width; x += 1) {
		const isActive = x < info.width && activeColumns[x];
		if (isActive && rangeStart === -1) rangeStart = x;
		if (!isActive && rangeStart !== -1) {
			ranges.push([rangeStart, x - 1]);
			rangeStart = -1;
		}
	}

	if (ranges.length !== 6) {
		throw new Error(`Expected 6 separated units in concept lineup, found ${ranges.length}`);
	}

	return ranges.map(([left, right]) => {
		let top = info.height;
		let bottom = -1;
		for (let x = left; x <= right; x += 1) {
			for (let y = 0; y < info.height; y += 1) {
				if (data[(y * info.width + x) * 4 + 3] > alphaThreshold) {
					top = Math.min(top, y);
					bottom = Math.max(bottom, y);
				}
			}
		}

		return {
			left,
			top,
			width: right - left + 1,
			height: bottom - top + 1,
		};
	});
}

async function extractRegion(sourcePath, region) {
	return sharp(sourcePath)
		.extract(region)
		.png()
		.toBuffer();
}

async function tintBlueToRed(input) {
	const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

	for (let index = 0; index < data.length; index += 4) {
		const red = data[index];
		const green = data[index + 1];
		const blue = data[index + 2];
		if (data[index + 3] && blue > red * 1.15 && blue > green * 1.05) {
			data[index] = Math.min(255, Math.round(blue * 1.08));
			data[index + 1] = Math.round(green * 0.42);
			data[index + 2] = Math.round(red * 0.35);
		}
	}

	return sharp(data, { raw: info }).png().toBuffer();
}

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

async function makeIcon(portrait) {
	const inset = await sharp(portrait)
		.resize(140, 140, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
		.modulate({ saturation: 0.08, brightness: 0.96 })
		.tint('#73502e')
		.toBuffer();
	const parchment = `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140">
		<defs>
			<radialGradient id="p"><stop stop-color="#f1dfac"/><stop offset="1" stop-color="#c69a55"/></radialGradient>
		</defs>
		<rect width="140" height="140" fill="url(#p)"/>
		<path d="M10 18Q40 8 70 13T130 18M10 124Q42 134 72 129T130 124" fill="none" stroke="#8f6838" stroke-width="3" opacity=".32"/>
	</svg>`;

	return sharp(Buffer.from(parchment))
		.composite([{ input: inset, left: 0, top: 0 }])
		.flatten({ background: '#a98251' })
		.png()
		.toBuffer();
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

for (const directory of ['blue', 'red', 'icons']) {
	await mkdir(join(unitsDir, directory), { recursive: true });
}

const characterBounds = await findCharacterBounds(spriteSourcePath);
const portraitBounds = await findCharacterBounds(iconSourcePath);
const characters = await Promise.all(
	characterBounds.map(bounds => extractRegion(spriteSourcePath, bounds)),
);
const portraits = await Promise.all(portraitBounds.map((bounds, index) => {
	const override = portraitCropOverrides[index + 1];
	const size = override?.size ?? Math.min(190, Math.round(bounds.width * 0.8));
	const centerRatio = override?.centerRatio ?? 0.5;
	return extractRegion(iconSourcePath, {
		left: Math.round(bounds.left + bounds.width * centerRatio - size / 2),
		top: Math.max(0, bounds.top + (override?.topOffset ?? 0)),
		width: size,
		height: size,
	});
}));
const tallestCharacterHeight = Math.max(
	...(await Promise.all(characters.map(async character => (await sharp(character).metadata()).height))),
);
const characterScale = targetTallestUnitHeight / tallestCharacterHeight;

await sharp(await makeShadow()).toFile(join(unitsDir, 'shadow.png'));

for (let type = 1; type <= characters.length; type += 1) {
	const character = characters[type - 1];
	const blue = await makeSprite(character, characterScale);
	const red = await sharp(await tintBlueToRed(blue))
		.flop()
		.png()
		.toBuffer();

	await sharp(blue).toFile(join(unitsDir, 'blue', `blue${type}.png`));
	await sharp(red).toFile(join(unitsDir, 'red', `red${type}.png`));
	await sharp(await makeIcon(portraits[type - 1])).toFile(join(unitsDir, 'icons', `ico${type}.png`));
}

console.log('Generated six 2x unit designs, a shadow, and parchment portrait icons.');
