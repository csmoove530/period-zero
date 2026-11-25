import { startStaticServer, ROOT } from './chrome.mjs';

const { origin } = await startStaticServer();
console.log(`Period Zero at ${origin}  (root ${ROOT})`);
console.log('Review still: ' + origin + '/index.html?review=1&seed=period-zero-review&time=0');
