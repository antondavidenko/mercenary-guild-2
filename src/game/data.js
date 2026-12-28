export const UNIT_TYPES = [
	{ name: 'Knifeman', movement: '1 cell', movementId: 'cell1', icon: 'units/icons/ico1.png' },
	{ name: 'Count', movement: 'up to 2 cells', movementId: 'cell2', icon: 'units/icons/ico2.png' },
	{ name: 'Axeman', movement: 'up to 3 cells', movementId: 'cell3', icon: 'units/icons/ico3.png' },
	{ name: 'Asasin', movement: 'diagonal lines', movementId: 'diagonals', icon: 'units/icons/ico4.png' },
	{ name: 'Bowman', movement: 'horizontal and\nvertical lines', movementId: 'lines', icon: 'units/icons/ico5.png' },
	{ name: 'Mage', movement: 'up to 6 cells', movementId: 'cell6', icon: 'units/icons/ico6.png' },

];

export const UNIT_ASSETS = [
	'units/blue/blue1.png',
	'units/blue/blue2.png',
	'units/blue/blue3.png',
	'units/blue/blue4.png',
	'units/blue/blue5.png',
	'units/blue/blue6.png',
	'units/red/red1.png',
	'units/red/red2.png',
	'units/red/red3.png',
	'units/red/red4.png',
	'units/red/red5.png',
	'units/red/red6.png',
];

export const LEVELS = [
	[
		{ assetId: 5, x: 2, y: 3 },
		{ assetId: 6, x: 5, y: 2 },
		{ assetId: 6, x: 5, y: 3 },
		{ assetId: 6, x: 5, y: 4 },
	],
	[
		{ assetId: 2, x: 3, y: 3 },
		{ assetId: 11, x: 6, y: 1 },
		{ assetId: 11, x: 6, y: 3 },
		{ assetId: 11, x: 6, y: 5 },
		{ assetId: 11, x: 0, y: 1 },
		{ assetId: 11, x: 0, y: 3 },
		{ assetId: 11, x: 0, y: 5 },
	],
	[
		{ assetId: 3, x: 3, y: 3 },
		{ assetId: 0, x: 4, y: 3 },
		{ assetId: 0, x: 2, y: 3 },
		{ assetId: 0, x: 3, y: 4 },
		{ assetId: 0, x: 3, y: 2 },
		{ assetId: 8, x: 7, y: 0 },
		{ assetId: 8, x: 7, y: 7 },
		{ assetId: 8, x: 0, y: 7 },
		{ assetId: 8, x: 0, y: 0 },
	],
	[
		{ assetId: 1, x: 0, y: 3 },
		{ assetId: 1, x: 0, y: 4 },
		{ assetId: 8, x: 7, y: 0 },
		{ assetId: 9, x: 7, y: 1 },
		{ assetId: 9, x: 7, y: 2 },
		{ assetId: 8, x: 7, y: 3 },
		{ assetId: 8, x: 7, y: 4 },
		{ assetId: 9, x: 7, y: 5 },
		{ assetId: 9, x: 7, y: 6 },
		{ assetId: 8, x: 7, y: 7 },
	],
	[
		{ assetId: 4, x: 1, y: 3 },
		{ assetId: 4, x: 2, y: 3 },
		{ assetId: 4, x: 3, y: 3 },
		{ assetId: 7, x: 0, y: 0 },
		{ assetId: 7, x: 1, y: 0 },
		{ assetId: 9, x: 1, y: 0 },
		{ assetId: 9, x: 1, y: 0 },
		{ assetId: 6, x: 0, y: 0 },
		{ assetId: 6, x: 1, y: 0 },
		{ assetId: 6, x: 0, y: 0 },
		{ assetId: 6, x: 1, y: 0 },
		{ assetId: 6, x: 0, y: 0 },
		{ assetId: 6, x: 1, y: 0 },
		{ assetId: 11, x: 0, y: 0 },
		{ assetId: 11, x: 1, y: 0 },
		{ assetId: 11, x: 1, y: 0 },
		{ assetId: 8, x: 2, y: 0 },
		{ assetId: 8, x: 2, y: 0 },
		{ assetId: 8, x: 3, y: 0 },
	],
];

export const TYPE_BY_ASSET = [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5];
export const TEAM_BY_ASSET = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1];
