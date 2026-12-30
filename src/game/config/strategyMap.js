export const STRATEGY_BUILDING_COLORS = [
	'blue',
	'red',
	'green',
	'purple',
	'gray',
];

export const STRATEGY_LORD_TURN_ORDER = [
	'purple',
	'red',
	'blue',
	'green',
];

export const STRATEGY_LORD_FLAG_SCALES = {
	active: 0.3,
	inactive: 0.25,
};

export const STRATEGY_LORD_FLAGS_LAYOUT = {
	top: -90,
	blockY: 132,
	horizontalCoverage: 0.9,
};

export const STRATEGY_MAP = {
	columns: 4,
	rows: 4,
	tileWidth: 129,
	tileHeight: 74.25,
	originX: 272,
	originY: 310,
	structures: [
		{ type: 'huge-castle', color: 'purple', x: 1, y: 4 },
		{ type: 'medium-castle', color: 'blue', x: 1, y: 1 },
		{ type: 'medium-castle', color: 'red', x: 4, y: 4 },
		{ type: 'small-castle', color: 'green', x: 4, y: 1 },

		{ type: 'gold-mine', color: 'purple', x: 2, y: 4 },
		{ type: 'lumberjack', color: 'purple', x: 1, y: 3 },
		{ type: 'farm', color: 'purple', x: 2, y: 3 },

		{ type: 'gold-mine', color: 'blue', x: 2, y: 1 },
		{ type: 'lumberjack', color: 'blue', x: 1, y: 2 },
		{ type: 'farm', color: 'blue', x: 2, y: 2 },

		{ type: 'gold-mine', color: 'red', x: 3, y: 4 },
		{ type: 'lumberjack', color: 'red', x: 4, y: 3 },
		{ type: 'farm', color: 'red', x: 3, y: 3 },

    { type: 'gold-mine', color: 'green', x: 4, y: 2 },
		{ type: 'lumberjack', color: 'green', x: 3, y: 1 },
		{ type: 'farm', color: 'green', x: 3, y: 2 },
	],
};
