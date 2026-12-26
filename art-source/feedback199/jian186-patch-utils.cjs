'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');

const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
function uniqueIndex(source, needle, label = needle) {
  const at = source.indexOf(needle);
  if (at < 0 || source.indexOf(needle, at + needle.length) >= 0) throw Error(label + ': expected exactly one anchor');
  return at;
}
function linkedRuntime(html) {
  const names = [...new Set([...html.matchAll(/\bsrc\s*=\s*["'](?:\.\/)?assets\/(runtime-05-[a-f\d]+\.js)(?:\?[^"']*)?["']/gi)].map(m => m[1]))];
  // Resource-optimized releases load 04/05 serially after their external JSON.
  // Accept only the explicit runtime metadata on that script tag; never guess
  // from a changelog, an arbitrary string, or the directory's newest file.
  if (!names.length) {
    const tags = [...html.matchAll(/<script\b[^>]*>/gi)].map(m => m[0]);
    const serial = tags.filter(tag => /\bsrc\s*=\s*["'](?:\.\/)?assets\/(?:android-bootstrap1954|pc-bootstrap1955|bootstrap196|bootstrap197|bootstrap198|bootstrap199)-[a-f\d]+\.js["']/i.test(tag));
    const linked = serial.flatMap(tag => [...tag.matchAll(/\bdata-runtime-05\s*=\s*["']assets\/(runtime-05-[a-f\d]+\.js)["']/gi)].map(m => m[1]));
    if (serial.length === 1 && linked.length === 1) names.push(linked[0]);
  }
  if (names.length !== 1) throw Error('HTML must link exactly one runtime-05 script');
  return names[0];
}
function syntax(source, filename) { new vm.Script(source, { filename }); return source; }

// Old installers have no end marker. Their own named function and full call line
// delimit the block; never use end-of-file or CORE23's end as a substitute.
function installerRange(source, name) {
  const marker = '/* ' + name + ' */', at = source.indexOf(marker);
  if (at < 0) return null;
  uniqueIndex(source, marker);
  const rest = source.slice(at + marker.length);
  if (!/^\s*\(function installJian186\(Match,\s*SYSTEMS,\s*FOUNTAIN18\)\s*\{/.test(rest)) throw Error(name + ': unrecognized installer start');
  const tail = /^\}\)\(Match,SYSTEMS,FOUNTAIN18\);[ \t]*(?:\r?\n|$)/m.exec(rest);
  if (!tail) throw Error(name + ': installer call end missing');
  let end = at + marker.length + tail.index + tail[0].length;
  const endMarker = '/* ' + name + '_END */';
  if (source.startsWith(endMarker, end)) {
    uniqueIndex(source, endMarker);
    end += endMarker.length;
    if (source.startsWith('\r\n', end)) end += 2;
    else if (source[end] === '\n') end++;
  } else if (source.includes(endMarker)) throw Error(name + ': misplaced end marker');
  return { at, end };
}
function installerBlock(name, install) {
  return '/* ' + name + ' */\n(' + install.toString() + ')(Match,SYSTEMS,FOUNTAIN18);\n/* ' + name + '_END */\n';
}
function replaceInstaller(source, name, block) {
  const range = installerRange(source, name);
  return range ? source.slice(0, range.at) + block + source.slice(range.end) : null;
}

// Find only direct properties of a JSON object while preserving all other bytes.
function jsonProperty(source, objectAt, wanted) {
  const ws = at => { while (/\s/.test(source[at] || '') && at < source.length) at++; return at; };
  function stringEnd(at) {
    if (source[at] !== '"') throw Error('Expected JSON string');
    for (let i = at + 1; i < source.length; i++) {
      if (source[i] === '\\') i++;
      else if (source[i] === '"') return i + 1;
    }
    throw Error('Unterminated JSON string');
  }
  function valueEnd(at) {
    at = ws(at);
    if (source[at] === '"') return stringEnd(at);
    if (source[at] === '{' || source[at] === '[') {
      const close = source[at] === '{' ? '}' : ']';
      for (let i = at + 1; i < source.length;) {
        i = ws(i);
        if (source[i] === close) return i + 1;
        if (source[i] === ',' || source[i] === ':') { i++; continue; }
        i = valueEnd(i);
      }
      throw Error('Unterminated JSON composite');
    }
    let end = at;
    while (end < source.length && !/[\s,}\]]/.test(source[end])) end++;
    if (end === at) throw Error('Invalid JSON value');
    return end;
  }
  let at = ws(objectAt), found = null;
  if (source[at++] !== '{') throw Error('Expected JSON object');
  while ((at = ws(at)), source[at] !== '}') {
    const keyAt = at, keyEnd = stringEnd(at), key = JSON.parse(source.slice(at, keyEnd));
    at = ws(keyEnd);
    if (source[at++] !== ':') throw Error('Expected JSON colon');
    const start = ws(at), end = valueEnd(start);
    if (key === wanted) {
      if (found) throw Error('Duplicate JSON property: ' + wanted);
      found = { keyAt, start, end };
    }
    at = ws(end);
    if (source[at] === '}') break;
    if (source[at++] !== ',') throw Error('Expected JSON comma');
  }
  return found;
}

// All content is prepared and validated before committing. Restore originals if
// a filesystem write/rename fails; unrelated files are never enumerated/deleted.
function commitFiles(changes, removals = []) {
  const entries = changes.filter(([file, content]) => !fs.existsSync(file) || !fs.readFileSync(file).equals(Buffer.from(content)));
  const targets = [...new Set([...entries.map(([file]) => file), ...removals])];
  const before = new Map(targets.map(file => [file, fs.existsSync(file) ? fs.readFileSync(file) : null]));
  const temp = [];
  try {
    for (const [file, content] of entries) {
      const staged = file + '.jian186-' + process.pid + '-' + temp.length + '.tmp';
      fs.writeFileSync(staged, content); temp.push([staged, file]);
    }
    for (const [staged, file] of temp) fs.renameSync(staged, file);
    for (const file of removals) if (fs.existsSync(file)) fs.unlinkSync(file);
  } catch (error) {
    for (const [file, content] of before) {
      try { if (content === null) { if (fs.existsSync(file)) fs.unlinkSync(file); } else fs.writeFileSync(file, content); }
      catch (rollbackError) { error.message += '\nRollback failed for ' + file + ': ' + rollbackError.message; }
    }
    throw error;
  } finally {
    for (const [staged] of temp) if (fs.existsSync(staged)) fs.unlinkSync(staged);
  }
  return entries.length + removals.filter(file => before.get(file) !== null).length;
}
function validateAssets(root, meta, manifest) {
  for (const key of ['skel', 'atlas', 'png', 'portrait', 'walk.skel', 'walk.atlas', 'walk.png']) {
    const entry = key.startsWith('walk.') ? meta.walk?.[key.slice(5)] : meta[key];
    if (!entry || !/^[a-f\d]{64}\.[a-z\d]+$/.test(entry.file)) throw Error('Missing/invalid jian asset: ' + key);
    const content = fs.readFileSync(path.join(root, 'game', 'assets', entry.file));
    if (sha256(content) !== entry.file.split('.')[0]) throw Error('Jian asset hash mismatch: ' + key);
    if (!manifest[entry.file] || manifest[entry.file].bytes !== content.length || entry.bytes !== content.length) throw Error('Jian asset bytes/manifest mismatch: ' + key);
  }
}
module.exports = { sha256, uniqueIndex, linkedRuntime, syntax, installerRange, installerBlock, replaceInstaller, jsonProperty, commitFiles, validateAssets };
