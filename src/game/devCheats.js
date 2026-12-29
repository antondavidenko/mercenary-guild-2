export function registerDevCheats(game, target = globalThis) {
	Object.defineProperty(target, 'win', {
		configurable: true,
		get() {
			const scene = game.scene.getScene('game');
			if (!scene) return 'Game scene is not ready yet.';

			scene.showWin();
			return 'Victory window shown.';
		},
	});
}
