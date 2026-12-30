import assert from 'assert';
import { execFile } from 'child_process';
import fs from 'fs';
import NodeVersions from 'node-semvers';
import os from 'os';
import path from 'path';
import url from 'url';
import { mkdirRecursive, rmRecursive, tmpdir } from '../lib/compat.ts';

// `node -e` defines require and __filename as globals, which a dual build must not mistake for its own CJS module scope
const __dirname = path.dirname(typeof __filename !== 'undefined' ? __filename : url.fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..', '..');
const [nodeMajor, nodeMinor] = process.versions.node.split('.').map(Number);
// import() of a file or package needs 12.17 or 13.2; below that the build cannot be loaded as ES modules at all
const canImportESM = nodeMajor > 13 || (nodeMajor === 13 && nodeMinor >= 2) || (nodeMajor === 12 && nodeMinor >= 17);
const expected = String(NodeVersions.loadSync()?.resolve('>=20 <21', { range: 'major' }));

// an empty home folder leaves only the cache shipped in the package to answer
const home = path.join(tmpdir(), 'node-eval-home');
mkdirRecursive(home);
const env = { ...process.env, HOME: home, USERPROFILE: home };

function evalScript(script: string, cwd: string, callback: (err?: Error) => void, cleanup?: () => void) {
  execFile(process.execPath, ['-e', script], { cwd, env, encoding: 'utf8' }, (err, stdout, stderr) => {
    try {
      if (err) return callback(new Error(`${err.message}\n${stderr}`));
      assert.equal(String(stdout).trim(), expected);
      callback();
    } finally {
      if (cleanup) cleanup();
    }
  });
}

const body = "var d = m.default || m; out(String(d.loadSync().resolve('>=20 <21', { range: 'major' })));";

describe('node -e', () => {
  after(() => rmRecursive(home));

  it('cjs build by name', (done) => {
    evalScript(`var m = require('node-semvers'); var out = console.log; ${body}`, root, done);
  });

  if (!canImportESM) return;

  it('esm build by name', (done) => {
    evalScript(`import('node-semvers').then(function (m) { var out = console.log; ${body} })`, root, done);
  });

  it('esm build from a directory with no node_modules above it', (done) => {
    // the eval's global require resolves from the cwd, so the cwd must be outside this repository
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'node-semvers-'));
    const specifier = url.pathToFileURL(path.join(root, 'dist', 'esm', 'index.js')).href;
    evalScript(`import(${JSON.stringify(specifier)}).then(function (m) { var out = console.log; ${body} })`, cwd, done, () => {
      fs.rmdirSync(cwd);
    });
  });
});
