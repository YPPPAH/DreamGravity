import { fairRun } from './fair.js';
onmessage = (e) => postMessage({ job: e.data, part: fairRun(e.data) });
