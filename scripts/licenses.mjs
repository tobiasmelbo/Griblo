/**
 * Collects the license text of every package that ends up in the built game
 * (the npm "dependencies", not the dev tools) into
 * public/THIRD_PARTY_LICENSES.txt. Runs before every build.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const out = [
  "Griblo's Greed - third-party licenses",
  '=====================================',
  '',
  'Bundled into the game (from npm):',
  '',
];

const entries = Object.entries(lock.packages)
  .filter(([path, meta]) => path && !meta.dev)
  .map(([path, meta]) => ({ path, name: path.replace(/^.*node_modules\//, ''), version: meta.version }))
  .sort((a, b) => a.name.localeCompare(b.name));

for (const { path, name, version } of entries) {
  const pkg = JSON.parse(readFileSync(join(path, 'package.json'), 'utf8'));
  const file = readdirSync(path).find((f) => /^(licen[sc]e|copying)(\.|$)/i.test(f));
  out.push('-'.repeat(72), `${name} ${version} (${pkg.license ?? 'UNKNOWN'})`, '-'.repeat(72));
  out.push(file ? readFileSync(join(path, file), 'utf8').trim() : `No license file shipped. Declared license: ${pkg.license}`);
  out.push('');
}

out.push(
  '='.repeat(72),
  'Loaded at runtime from cdn.jsdelivr.net (not bundled):',
  '',
  'Pyodide 0.27.7 - Mozilla Public License 2.0',
  '  https://github.com/pyodide/pyodide/blob/main/LICENSE',
  'CPython 3.12.7 (inside Pyodide) - Python Software Foundation License 2.0',
  '  https://docs.python.org/3.12/license.html',
  'Jedi 0.19.1 - MIT License',
  '  https://github.com/davidhalter/jedi/blob/master/LICENSE.txt',
  'parso 0.8.4 - MIT License',
  '  https://github.com/davidhalter/parso/blob/master/LICENSE.txt',
  '',
  'Pyodide also contains other open-source libraries compiled to WebAssembly;',
  'see the Pyodide license link above for the full list.',
  '',
);

const target = 'public/THIRD_PARTY_LICENSES.txt';
const text = out.join('\n');
if (!existsSync(target) || readFileSync(target, 'utf8') !== text) writeFileSync(target, text);
console.log(`licenses: ${entries.length} bundled packages -> ${target}`);
