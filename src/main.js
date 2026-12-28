import $ from 'jquery';

window.$ = window.jQuery = $;

const legacyScriptUrls = {
	...import.meta.glob('./lib/**/*.js', {
		eager: true,
		import: 'default',
		query: '?url',
	}),
	...import.meta.glob('./mvcs/**/*.js', {
		eager: true,
		import: 'default',
		query: '?url',
	}),
};

const legacyScriptOrder = [
	'./lib/quintus.js',
	'./lib/quintus_sprites.js',
	'./lib/quintus_input.js',
	'./lib/quintus_touch.js',
	'./lib/quintus_scenes.js',
	'./lib/quintus_anim.js',
	'./lib/quintus_ui.js',
	'./mvcs/model/gamemodel.js',
	'./mvcs/model/unitsInfo.js',
	'./mvcs/model/localisationInfo.js',
	'./mvcs/model/levelsList.js',
	'./mvcs/view/gameView.js',
	'./mvcs/view/hudView.js',
	'./mvcs/view/uiButton.js',
	'./mvcs/view/tileButton.js',
	'./mvcs/view/tileManager.js',
	'./mvcs/view/tileUnitManager.js',
	'./mvcs/view/tileSelectionManager.js',
	'./mvcs/view/unitMonitorView.js',
	'./mvcs/view/window/missionSelectWindow.js',
	'./mvcs/view/window/infoWindow.js',
	'./mvcs/controller/commands/clickOnTileCommand.js',
	'./mvcs/controller/commands/setCursorCommand.js',
	'./mvcs/controller/commands/cpuMoveCommand.js',
	'./mvcs/controller/commands/levelStartCommand.js',
	'./mvcs/service/calculateCpuMove.js',
	'./mvcs/service/ai/calculateMoveCells.js',
	'./mvcs/service/ai/calculateMoveDiagonals.js',
	'./mvcs/service/ai/calculateMoveLines.js',
	'./mvcs/service/calculateHighlightArea.js',
	'./mvcs/service/calculateHighlightCells.js',
	'./mvcs/service/calculateHighlightDiagonals.js',
	'./mvcs/service/calculateHighlightLines.js',
	'./mvcs/service/defineHudState.js',
	'./mvcs/facade.js',
];

function loadLegacyScript(path) {
	const src = legacyScriptUrls[path];

	if (!src) {
		return Promise.reject(new Error(`Missing legacy script: ${path}`));
	}

	return new Promise((resolve, reject) => {
		const script = document.createElement('script');
		script.src = src;
		script.onload = resolve;
		script.onerror = () => reject(new Error(`Failed to load legacy script: ${path}`));
		document.head.appendChild(script);
	});
}

async function loadGame() {
	for (const path of legacyScriptOrder) {
		await loadLegacyScript(path);
	}
}

loadGame().catch((error) => {
	console.error('Failed to start Mercenary Guild.', error);
});
