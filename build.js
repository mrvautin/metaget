// Bundles parse5, which is ESM-only, so that require('metaget') works everywhere
const { readFileSync, writeFileSync } = require('node:fs');
const { buildSync } = require('esbuild');

buildSync({
    entryPoints: ['src/index.ts'],
    outfile: 'dist/index.js',
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18'
});

// Both licences require their notice to ship with the bundled code
const licences = ['parse5', 'entities'].map((name) => `${name}\n\n${readFileSync(`node_modules/${name}/LICENSE`, 'utf8')}`);
writeFileSync('dist/THIRD_PARTY_LICENSES', licences.join('\n---\n\n'));
