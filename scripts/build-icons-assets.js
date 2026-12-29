import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { extractRegion, findCharacterBounds } from './lib/unit-art.js';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const unitsDir = join(projectRoot, 'assets/images/units');
const sourcePath = join(unitsDir, 'source/concept-lineup.png');
const portraitCropOverrides = {
	6: { centerRatio: 0.43, size: 140, topOffset: 25 },
};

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

await mkdir(join(unitsDir, 'icons'), { recursive: true });

const bounds = await findCharacterBounds(sourcePath);
for (let type = 1; type <= bounds.length; type += 1) {
	const characterBounds = bounds[type - 1];
	const override = portraitCropOverrides[type];
	const size = override?.size ?? Math.min(190, Math.round(characterBounds.width * 0.8));
	const centerRatio = override?.centerRatio ?? 0.5;
	const portrait = await extractRegion(sourcePath, {
		left: Math.round(characterBounds.left + characterBounds.width * centerRatio - size / 2),
		top: Math.max(0, characterBounds.top + (override?.topOffset ?? 0)),
		width: size,
		height: size,
	});

	await sharp(await makeIcon(portrait)).toFile(join(unitsDir, 'icons', `ico${type}.png`));
}

console.log('Generated six parchment portrait icons.');
