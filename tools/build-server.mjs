// Bundles the server (server/edge.js and the rules it uses) into the one file Supabase deploys:
// supabase/functions/play/index.ts. Run it after any change to js/game, js/data or server/.
//   DG_NODE_MODULES=<folder with esbuild> node tools/build-server.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { stampOf } from './server-stamp.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
if (!process.env.DG_NODE_MODULES) throw new Error('Set DG_NODE_MODULES to a node_modules folder that has esbuild.');
const esbuild = await import(pathToFileURL(join(process.env.DG_NODE_MODULES, 'esbuild', 'lib', 'main.js')).href);
const out = await esbuild.build({
    entryPoints: ['server/edge.js'], absWorkingDir: root, bundle: true, format: 'esm', platform: 'neutral', target: 'es2022',
    external: ['npm:*'], write: false, legalComments: 'none', metafile: true,
});
// every file that went in, and one fingerprint over them: a test compares it with the files as they are now
const files = Object.keys(out.metafile.inputs).sort();
const sources = JSON.stringify({ sha256: stampOf(root, files), files });
const file = join(root, 'supabase', 'functions', 'play', 'index.ts');
writeFileSync(file, `// @ts-nocheck\n// Built by tools/build-server.mjs from server/edge.js. Do not edit: change the sources and build again.\n// sources: ${sources}\n${out.outputFiles[0].text}`);
console.log(`${file}: ${Math.round(out.outputFiles[0].text.length / 1024)} KB from ${files.length} files`);
