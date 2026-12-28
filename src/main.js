import $ from 'jquery';
import legacyGameSource from 'virtual:legacy-game';

window.$ = window.jQuery = $;

const legacyScript = document.createElement('script');
legacyScript.textContent = legacyGameSource;
document.head.appendChild(legacyScript);
legacyScript.remove();
