import { cp } from 'node:fs/promises';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const publicRoot = resolve(projectRoot, 'public');
const legacyGameModule = 'virtual:legacy-game';
const resolvedLegacyGameModule = `\0${legacyGameModule}`;
const legacyScriptOrder = [
	'lib/quintus.js',
	'lib/quintus_sprites.js',
	'lib/quintus_input.js',
	'lib/quintus_touch.js',
	'lib/quintus_scenes.js',
	'lib/quintus_anim.js',
	'lib/quintus_ui.js',
	'mvcs/model/gamemodel.js',
	'mvcs/model/unitsInfo.js',
	'mvcs/model/localisationInfo.js',
	'mvcs/model/levelsList.js',
	'mvcs/view/gameView.js',
	'mvcs/view/hudView.js',
	'mvcs/view/uiButton.js',
	'mvcs/view/tileButton.js',
	'mvcs/view/tileManager.js',
	'mvcs/view/tileUnitManager.js',
	'mvcs/view/tileSelectionManager.js',
	'mvcs/view/unitMonitorView.js',
	'mvcs/view/window/missionSelectWindow.js',
	'mvcs/view/window/infoWindow.js',
	'mvcs/controller/commands/clickOnTileCommand.js',
	'mvcs/controller/commands/setCursorCommand.js',
	'mvcs/controller/commands/cpuMoveCommand.js',
	'mvcs/controller/commands/levelStartCommand.js',
	'mvcs/service/calculateCpuMove.js',
	'mvcs/service/ai/calculateMoveCells.js',
	'mvcs/service/ai/calculateMoveDiagonals.js',
	'mvcs/service/ai/calculateMoveLines.js',
	'mvcs/service/calculateHighlightArea.js',
	'mvcs/service/calculateHighlightCells.js',
	'mvcs/service/calculateHighlightDiagonals.js',
	'mvcs/service/calculateHighlightLines.js',
	'mvcs/service/defineHudState.js',
	'mvcs/facade.js',
];

export default defineConfig(({ command }) => ({
	root: command === 'serve' ? projectRoot : publicRoot,
	publicDir: false,
	base: './',
	plugins: [
		{
			name: 'legacy-game-bundle',
			resolveId(id) {
				if (id === legacyGameModule) {
					return resolvedLegacyGameModule;
				}
			},
			async load(id) {
				if (id !== resolvedLegacyGameModule) {
					return;
				}

				const scripts = await Promise.all(
					legacyScriptOrder.map(async (path) => {
						const filename = resolve(projectRoot, 'src', path);
						this.addWatchFile(filename);
						return readFile(filename, 'utf8');
					}),
				);

				return `export default ${JSON.stringify(scripts.join('\n'))};`;
			},
		},
		{
			name: 'copy-game-images',
			apply: 'build',
			async closeBundle() {
				for (const folder of ['images', 'spritesheets']) {
					await cp(
						resolve(publicRoot, folder),
						resolve(projectRoot, 'dist', folder),
						{ recursive: true },
					);
				}
			},
		},
	],
	build: {
		outDir: resolve(projectRoot, 'dist'),
		emptyOutDir: true,
	},
}));
