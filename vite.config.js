import { cp } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const publicRoot = resolve(projectRoot, 'public');

export default defineConfig(({ command }) => ({
	root: command === 'serve' ? projectRoot : publicRoot,
	publicDir: false,
	base: './',
	plugins: [
		{
			name: 'copy-game-images',
			apply: 'build',
			async closeBundle() {
				await cp(
					resolve(projectRoot, 'public/images'),
					resolve(projectRoot, 'dist/images'),
					{ recursive: true },
				);
			},
		},
	],
	build: {
		outDir: resolve(projectRoot, 'dist'),
		emptyOutDir: true,
	},
}));
