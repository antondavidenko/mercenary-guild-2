import sharp from 'sharp';

const alphaThreshold = 16;

export async function findCharacterBounds(sourcePath) {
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

export async function extractRegion(sourcePath, region) {
	return sharp(sourcePath)
		.extract(region)
		.png()
		.toBuffer();
}

export async function tintBlueToRed(input) {
	const { data, info } = await sharp(input)
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });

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
