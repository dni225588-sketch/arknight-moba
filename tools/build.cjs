'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { check } = require('./check.cjs');

try {
  check();
  const root = path.resolve(__dirname, '..');
  const output = path.join(root, 'dist');
  if (fs.existsSync(output)) throw Error('dist/ already exists. Move or remove the previous build before rebuilding.');
  fs.mkdirSync(path.join(output, 'tools'), { recursive: true });
  fs.cpSync(path.join(root, 'game'), path.join(output, 'game'), { recursive: true });
  fs.cpSync(path.join(root, 'tools'), path.join(output, 'tools'), { recursive: true });
  // Hero installers and their bounded client patches are part of the source
  // build, so the packaged tools remain reproducible after extraction.
  if (fs.existsSync(path.join(root, 'heroes'))) {
    fs.cpSync(path.join(root, 'heroes'), path.join(output, 'heroes'), { recursive: true });
  }
  if (fs.existsSync(path.join(root, 'art-source'))) {
    fs.cpSync(path.join(root, 'art-source'), path.join(output, 'art-source'), { recursive: true });
  }
  // Release identity checks and native preparation are part of the portable
  // source tree; keep their relative paths valid outside the Git checkout.
  for (const name of ['docs', 'native', 'frozen']) {
    if (fs.existsSync(path.join(root, name))) {
      fs.cpSync(path.join(root, name), path.join(output, name), { recursive: true });
    }
  }
  for (const name of ['AGENTS.md', 'package.json', 'README.md', 'CHANGELOG.md', '.gitignore', '.gitattributes']) {
    fs.copyFileSync(path.join(root, name), path.join(output, name));
  }
  console.log('Portable source build created at dist/. Run npm start inside it.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
