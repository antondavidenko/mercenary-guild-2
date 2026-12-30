import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const sourcePath = join(projectRoot, 'assets/images/ui/source/lords-flags.png');
const outputDir = join(projectRoot, 'assets/images/ui/lords');
const alphaThreshold = 16;
const sourceOrder = ['blue', 'red', 'green', 'purple'];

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
const columnRanges = [];
let rangeStart = -1;

for (let x = 0; x <= info.width; x += 1) {
	const isActive = x < info.width && activeColumns[x];
	if (isActive && rangeStart === -1) rangeStart = x;
	if (!isActive && rangeStart !== -1) {
		columnRanges.push([rangeStart, x - 1]);
		rangeStart = -1;
	}
}

if (columnRanges.length !== sourceOrder.length) {
	throw new Error(
		`Expected ${sourceOrder.length} separated lord flags, found ${columnRanges.length}`,
	);
}

const crops = columnRanges.map(([left, right]) => {
	let top = info.height;
	let bottom = -1;
	for (let y = 0; y < info.height; y += 1) {
		for (let x = left; x <= right; x += 1) {
			if (data[(y * info.width + x) * 4 + 3] > alphaThreshold) {
				top = Math.min(top, y);
				bottom = Math.max(bottom, y);
			}
		}
	}

	return { left, top, width: right - left + 1, height: bottom - top + 1 };
});

await mkdir(outputDir, { recursive: true });
await Promise.all(crops.map((crop, index) =>
	sharp(sourcePath)
		.extract(crop)
		.png()
		.toFile(join(outputDir, `${sourceOrder[index]}.png`))
));

console.log('Exported four lord flags.');
