import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const fieldDir = join(projectRoot, 'assets/images/field');
const sourceDir = join(fieldDir, 'source');
const tileSize = 68;
const gridSize = 3;
const terrainTypes = ['grass', 'ground', 'stones'];

for (const type of terrainTypes) {
	const outputDir = join(fieldDir, type);
	await rm(outputDir, { recursive: true, force: true });
	await mkdir(outputDir, { recursive: true });

	const sourcePath = join(sourceDir, `concept-${type}.png`);
	const { width, height } = await sharp(sourcePath).metadata();
	if (!width || !height || width !== height) {
		throw new Error(`${sourcePath} must be a square image.`);
	}

	for (let row = 0; row < gridSize; row += 1) {
		for (let column = 0; column < gridSize; column += 1) {
			const left = Math.floor(column * width / gridSize);
			const top = Math.floor(row * height / gridSize);
			const right = Math.floor((column + 1) * width / gridSize);
			const bottom = Math.floor((row + 1) * height / gridSize);
			const variant = row * gridSize + column + 1;

			await sharp(sourcePath)
				.extract({
					left,
					top,
					width: right - left,
					height: bottom - top,
				})
				.resize(tileSize, tileSize, {
					fit: 'fill',
					kernel: sharp.kernel.lanczos3,
				})
				.sharpen({ sigma: 0.45 })
				.ensureAlpha()
				.png({ compressionLevel: 9 })
				.toFile(join(outputDir, `${type}${variant}.png`));
		}
	}
}

console.log('Generated nine grass, ground, and stones field tiles.');
