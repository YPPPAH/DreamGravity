import { rollSource } from './drops.js';
onmessage = (e) => postMessage({ key: e.data.key, ...rollSource(e.data.id, e.data.o, e.data.base, e.data.n) });
