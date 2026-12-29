export const BACKGROUND_COLOR = 0xb8a878;

export const DEPTH = {
	panel: 1,
	ground: 2,
	whiteSelection: 3,
	redSelection: 4,
	units: 100,
	hud: 201,
	controls: 202,
	windowBackdrop: 204,
	window: 205,
	windowContent: 206,
	overlayControls: 208,
};

export const BOARD_OFFSET_Y = 100;
export const UNIT_OFFSET_Y = -10;
export const UNIT_SCALE = 0.5;
export const UNIT_SHADOW_OFFSET_Y = 12;

// 0 keeps dark tiles unchanged; 0.1 applies 10% black tint; 1 is fully black.
export const DARK_TILE_DARKENING = 0.2;
const DARK_TILE_CHANNEL = Math.round(
	255 * (1 - Math.min(1, Math.max(0, DARK_TILE_DARKENING))),
);
export const DARK_TILE_TINT = (
	DARK_TILE_CHANNEL << 16 | DARK_TILE_CHANNEL << 8 | DARK_TILE_CHANNEL
);

export const WIN_MESSAGE = 'CONGRATULATION!\n\nYou win!\nRESTART - try this level again\nLEVELS - chose another';
export const LOSE_MESSAGE = 'You lost!\n\nRESTART - try this level again\nLEVELS - chose another';
