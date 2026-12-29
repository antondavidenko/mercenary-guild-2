export const BASE_WIDTH = 550;
export const BASE_HEIGHT = 810;
export const BOARD_SIZE = 544;
export const LANDSCAPE_WIDTH = BOARD_SIZE + BASE_WIDTH;
export const LANDSCAPE_HEIGHT = 588;
export const LANDSCAPE_HEADROOM = 44;
export const LANDSCAPE_HUD_Y = 52;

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
