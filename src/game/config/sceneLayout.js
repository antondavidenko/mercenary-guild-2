export const BASE_WIDTH = 550;
export const BASE_HEIGHT = 970;
export const BOARD_SIZE = 544;
export const LANDSCAPE_WIDTH = BOARD_SIZE + BASE_WIDTH;
export const LANDSCAPE_HEIGHT = 588;
export const LANDSCAPE_HEADROOM = 44;
export const LANDSCAPE_HUD_Y = 52;
export const MODE_SELECT_LANDSCAPE_CONTENT_X = BOARD_SIZE;
export const MODE_SELECT_LANDSCAPE_CONTENT_Y = -160;
export const MODE_SELECT_LANDSCAPE_LOGO_Y = LANDSCAPE_HEIGHT / 2;

export function calculateSceneLayout(width, height) {
	const landscape = width > height;
	if (!landscape) {
		const scale = Math.min(width / BASE_WIDTH, height / BASE_HEIGHT);
		return {
			landscape,
			scale,
			x: (width - BASE_WIDTH * scale) / 2,
			y: (height - BASE_HEIGHT * scale) / 2,
		};
	}

	const scale = Math.min(
		width / LANDSCAPE_WIDTH,
		height / LANDSCAPE_HEIGHT,
	);
	const blockX = (width - LANDSCAPE_WIDTH * scale) / 2;
	const blockY = (height - LANDSCAPE_HEIGHT * scale) / 2;

	return {
		landscape,
		scale,
		boardX: blockX,
		boardY: blockY + LANDSCAPE_HEADROOM * scale,
		hudScale: scale,
		hudX: blockX + BOARD_SIZE * scale,
		hudY: blockY + LANDSCAPE_HUD_Y * scale,
	};
}

export function calculateModeSelectLayout(width, height) {
	const layout = calculateSceneLayout(width, height);
	if (!layout.landscape) {
		return {
			...layout,
			width: BASE_WIDTH,
			height: BASE_HEIGHT,
			contentX: 0,
			contentY: 0,
			logoX: 272,
			logoY: 116,
		};
	}

	return {
		...layout,
		rootX: layout.boardX,
		rootY: layout.boardY - LANDSCAPE_HEADROOM * layout.scale,
		width: LANDSCAPE_WIDTH,
		height: LANDSCAPE_HEIGHT,
		contentX: MODE_SELECT_LANDSCAPE_CONTENT_X,
		contentY: MODE_SELECT_LANDSCAPE_CONTENT_Y,
		logoX: 272,
		logoY: MODE_SELECT_LANDSCAPE_LOGO_Y,
	};
}
