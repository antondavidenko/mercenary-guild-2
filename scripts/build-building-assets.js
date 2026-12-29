import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
	extractRegion,
	tintBlueToGreen,
	tintBlueToPurple,
	tintBlueToRed,
} from './lib/unit-art.js';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const buildingsDir = join(projectRoot, 'assets/images/buildings');
const spriteSourcePath = join(buildingsDir, 'source/concept-lineup.png');
const spriteWidth = 136;
const spriteHeight = 204;
const planeWidth = 278;
const planeHeight = 190;
const targetTallestBuildingHeight = 190;
const alphaThreshold = 16;
const sourceLayout = [
	{ name: 'empty-plane', center: [0.375, 0.263] },
	{ name: 'huge-castle', center: [0.125, 0.692] },
	{ name: 'medium-castle', center: [0.375, 0.76] },
	{ name: 'small-castle', center: [0.625, 0.36] },
	{ name: 'gold-mine', center: [0.625, 0.78] },
	{ name: 'lumberjack', center: [0.875, 0.39] },
	{ name: 'farm', center: [0.875, 0.79] },
];
const teams = [
	{ name: 'blue' },
	{ name: 'red', tint: tintBlueToRed },
	{ name: 'green', tint: tintBlueToGreen },
	{ name: 'purple', tint: tintBlueToPurple },
	{ name: 'gray', tint: tintBlueToGray },
];

async function tintBlueToGray(input) {
	const { data, info } = await sharp(input)
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });

	for (let index = 0; index < data.length; index += 4) {
		const red = data[index];
		const green = data[index + 1];
		const blue = data[index + 2];
		if (data[index + 3] && blue > red * 1.15 && blue > green * 1.05) {
			const gray = Math.round((red + green + blue) / 3);
			data[index] = gray;
			data[index + 1] = gray;
			data[index + 2] = gray;
		}
	}

	return sharp(data, { raw: info }).png().toBuffer();
}

async function cleanAlpha(input) {
	const { data, info } = await sharp(input)
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });

	for (let index = 3; index < data.length; index += 4) {
		const alpha = data[index];
		data[index] = alpha <= alphaThreshold
			? 0
			: Math.round((alpha - alphaThreshold) * 255 / (255 - alphaThreshold));
	}

	return sharp(data, { raw: info }).png().toBuffer();
}

async function findArtworkBounds(sourcePath) {
	const { data, info } = await sharp(sourcePath)
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });
	const pixelCount = info.width * info.height;
	const visited = new Uint8Array(pixelCount);
	const queue = new Int32Array(pixelCount);
	const bounds = [];

	for (let start = 0; start < pixelCount; start += 1) {
		if (visited[start] || data[start * 4 + 3] <= alphaThreshold) continue;

		let head = 0;
		let tail = 0;
		let count = 0;
		let left = info.width;
		let top = info.height;
		let right = 0;
		let bottom = 0;
		visited[start] = 1;
		queue[tail++] = start;

		while (head < tail) {
			const pixel = queue[head++];
			const x = pixel % info.width;
			const y = Math.floor(pixel / info.width);
			count += 1;
			left = Math.min(left, x);
			top = Math.min(top, y);
			right = Math.max(right, x);
			bottom = Math.max(bottom, y);

			const neighbors = [
				x > 0 ? pixel - 1 : -1,
				x + 1 < info.width ? pixel + 1 : -1,
				y > 0 ? pixel - info.width : -1,
				y + 1 < info.height ? pixel + info.width : -1,
			];
			for (const neighbor of neighbors) {
				if (
					neighbor >= 0
					&& !visited[neighbor]
					&& data[neighbor * 4 + 3] > alphaThreshold
				) {
					visited[neighbor] = 1;
					queue[tail++] = neighbor;
				}
			}
		}

		if (count >= 1000) {
			bounds.push({
				left,
				top,
				width: right - left + 1,
				height: bottom - top + 1,
			});
		}
	}

	return bounds;
}

function matchSourceLayout(bounds, metadata) {
	const remaining = [...bounds];
	const result = new Map();

	for (const item of sourceLayout) {
		let matchIndex = -1;
		let shortestDistance = Number.POSITIVE_INFINITY;

		for (let index = 0; index < remaining.length; index += 1) {
			const region = remaining[index];
			const x = (region.left + region.width / 2) / metadata.width;
			const y = (region.top + region.height / 2) / metadata.height;
			const distance = (x - item.center[0]) ** 2
				+ (y - item.center[1]) ** 2;
			if (distance < shortestDistance) {
				shortestDistance = distance;
				matchIndex = index;
			}
		}

		if (matchIndex === -1) {
			throw new Error(`Cannot locate "${item.name}" in the concept lineup`);
		}
		const [match] = remaining.splice(matchIndex, 1);
		result.set(item.name, match);
	}

	if (remaining.length > 0) {
		throw new Error(
			`Expected 7 separated artworks in the concept lineup, found ${bounds.length}`,
		);
	}

	return result;
}

async function makeSprite(input, scale) {
	const sourceMetadata = await sharp(input).metadata();
	const height = Math.round(sourceMetadata.height * scale);
	const resized = await sharp(input)
		.resize({ height, fit: 'inside', kernel: sharp.kernel.lanczos3 })
		.toBuffer();
	const metadata = await sharp(resized).metadata();
	const left = Math.floor((spriteWidth - metadata.width) / 2);
	const top = spriteHeight - metadata.height;

	const sprite = await sharp({
		create: {
			width: spriteWidth,
			height: spriteHeight,
			channels: 4,
			background: { r: 0, g: 0, b: 0, alpha: 0 },
		},
	})
		.composite([{ input: resized, left, top }])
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

for (const { name } of teams) {
	await mkdir(join(buildingsDir, name), { recursive: true });
}
await mkdir(join(buildingsDir, 'display'), { recursive: true });

const sourceMetadata = await sharp(spriteSourcePath).metadata();
const artworkBounds = await findArtworkBounds(spriteSourcePath);
if (artworkBounds.length !== sourceLayout.length) {
	throw new Error(
		`Expected ${sourceLayout.length} separated artworks in the concept lineup, found ${artworkBounds.length}`,
	);
}
const layout = matchSourceLayout(artworkBounds, sourceMetadata);
const buildingNames = sourceLayout
	.slice(1)
	.map(({ name }) => name);
const buildings = await Promise.all(buildingNames.map(async (name) =>
	cleanAlpha(await extractRegion(spriteSourcePath, layout.get(name)))
));
const tallestBuildingHeight = Math.max(
	...(await Promise.all(
		buildings.map(async (building) => (await sharp(building).metadata()).height),
	)),
);
const buildingScale = targetTallestBuildingHeight / tallestBuildingHeight;

for (let index = 0; index < buildings.length; index += 1) {
	const blue = await makeSprite(buildings[index], buildingScale);
	const buildingName = buildingNames[index];

	for (const team of teams) {
		const colored = team.tint ? await team.tint(blue) : blue;
		await sharp(colored).toFile(
			join(buildingsDir, team.name, `${buildingName}.png`),
		);
	}
}

const emptyPlane = cleanAlpha(
	await extractRegion(spriteSourcePath, layout.get('empty-plane')),
);
await sharp(await emptyPlane)
	.resize(planeWidth, planeHeight, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
	.png()
	.toFile(join(buildingsDir, 'display', 'empty-plane.png'));

console.log('Generated six building designs for five colors and one empty plane.');
