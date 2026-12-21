'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { captureDetails } = require('./detail-crown216.cjs');
const { fileHash, sha } = require('./workflow.cjs');

const root = path.resolve(__dirname, '..');
const readJson = filename => JSON.parse(fs.readFileSync(filename, 'utf8'));
const views = [
  { file: '蓝方中路.png', target: [-77.2, 1.2, -77.8], span: 53, elevation: 43, yaw: 36 },
  { file: '蓝方上路.png', target: [-63, 1, -121], span: 50, elevation: 45, yaw: 12 },
  { file: '红方中路.png', target: [77.8, 1.2, 77.2], span: 53, elevation: 43, yaw: 216 },
  { file: '红方下路.png', target: [64, 1, 121], span: 50, elevation: 45, yaw: 192 },
  { file: '蓝方全墙.png', target: [-87, 1, -87], span: 117, elevation: 51, yaw: 45 },
  { file: '红方全墙.png', target: [87, 1, 87], span: 117, elevation: 51, yaw: 225 },
  { file: '墙体近景.png', target: [-96, 1.55, -65.4], span: 38, elevation: 28, yaw: 79 }
].map(view => ({ ...view, width: 2160, height: 1296 }));

// The side openings lie between a highland wall and the outer island solid.
// Middle openings lie between the two highland wall ends.
const gateWalls = [
  ['蓝方上路', '015', '044'], ['蓝方中路', '013', '008'], ['蓝方下路', '004', '044'],
  ['红方上路', '085', '045'], ['红方中路', '076', '081'], ['红方下路', '075', '045']
];

function distanceToSegment(point, a, b) {
  const x = b.x - a.x, z = b.z - a.z;
  const projection = ((point.x - a.x) * x + (point.z - a.z) * z) / (x * x + z * z || 1);
  const t = Math.max(0, Math.min(1, projection));
  return Math.hypot(point.x - a.x - t * x, point.z - a.z - t * z);
}

function distanceToOutline(vertices, outline) {
  let nearest = Infinity;
  for (const vertex of vertices) {
    for (const [index, a] of outline.entries()) {
      nearest = Math.min(nearest, distanceToSegment(vertex, a, outline[(index + 1) % outline.length]));
    }
  }
  return nearest;
}

function inspectGeometry(info) {
  const configFile = path.join(root, info.game, 'lan-config.json');
  assert.equal(fileHash(configFile), info.fingerprint.configSHA256);
  assert.equal(fileHash(path.join(root, info.game, 'lan-core.cjs')), info.fingerprint.coreSHA256);
  const map = readJson(configFile).map;
  assert.equal(sha(JSON.stringify(map)), info.fingerprint.mapSHA256);
  const walls = new Map(map.walls23.map(wall => [wall.id, wall]));
  return gateWalls.map(([name, a, b]) => {
    const first = walls.get('sr-wall-' + a), second = walls.get('sr-wall-' + b);
    assert(first.collision && second.collision);
    const width = Math.min(distanceToOutline(first.points, second.points), distanceToOutline(second.points, first.points));
    assert(width > 15 && width < 18, name + ' unexpected gap');
    return { name, walls: [first.id, second.id], width };
  });
}

function validateHighland(scene) {
  const walls = scene.crown.highland;
  assert.equal(walls.walls, 8);
  assert.equal(walls.seals, 4);
  assert.equal(walls.midPosts, 4);
  assert.equal(walls.sidePosts, 4);
  assert(walls.triangles > 0);
  assert.equal(scene.crown.thresholds, 4);
}

async function main() {
  const previous = readJson(path.join(root, '.local/crown216/c10.json'));
  const current = readJson(path.join(root, '.local/crown216/current.json'));
  assert.equal(previous.tag, 'c10');
  if (process.argv.includes('--reference')) {
    return captureDetails({info:previous, directory:path.join(root,'reports/crown216/c10/wall-reference'),
      cameras:views,validateScene:validateHighland});
  }
  assert.notEqual(current.tag, previous.tag);
  const directory = path.join(root, 'reports/crown216', current.tag);
  fs.mkdirSync(directory, { recursive: true });
  const receipt = {
    schema: 1, task: 'MAP-216', tag: current.tag, previousTag: previous.tag,
    fingerprint: current.fingerprint, scriptSHA256: fileHash(__filename),
    captureScriptSHA256: fileHash(require.resolve('./detail-crown216.cjs')),
    passed: false
  };
  try {
    for (const key of ['mapSHA256', 'solidsSHA256', 'configSHA256', 'coreSHA256']) {
      assert.equal(current.fingerprint[key], previous.fingerprint[key], key);
    }
    receipt.gates = inspectGeometry(current);
    assert.deepEqual(receipt.gates, inspectGeometry(previous));
    for (const [label, info] of [['current', current], ['previous', previous]]) {
      const subfolder = label === 'previous' ? '../c10/wall-reference' : 'highland/' + label;
      const result = label === 'previous' ? readJson(path.join(directory,subfolder,'details.json')) : await captureDetails({
        info, directory: path.join(directory, subfolder), cameras: views,
        validateScene: label === 'current' ? validateHighland : undefined
      });
      assert(result.passed);
      assert.equal(result.runtimeSHA256, info.fingerprint.runtimeSHA256);
      assert.deepEqual(result.fingerprint,info.fingerprint);
      assert.equal(result.shots.length,views.length);
      for(const shot of result.shots) assert.equal(fileHash(path.join(directory,subfolder,shot.file)),shot.sha256);
      receipt[label] = {
        tag: info.tag, runtimeSHA256: info.fingerprint.runtimeSHA256,
        report: subfolder + '/details.json', reportSHA256: fileHash(path.join(directory, subfolder, 'details.json')),
        shots: result.shots.map(shot => ({ ...shot, file: subfolder + '/' + shot.file }))
      };
      if (label === 'current') {
        receipt.highland = result.scene.crown.highland;
        receipt.thresholds = result.scene.crown.thresholds;
      }
    }
    for (let index = 0; index < views.length; index++) {
      const a = receipt.previous.shots[index], b = receipt.current.shots[index];
      assert.deepEqual(a.from, b.from);
      assert.deepEqual(a.target, b.target);
      assert.notEqual(a.sha256, b.sha256);
    }
    receipt.passed = true;
  } catch (error) {
    receipt.failure = error.stack;
    throw error;
  } finally {
    fs.writeFileSync(path.join(directory, 'highland.json'), JSON.stringify(receipt, null, 2) + '\n');
  }
}

if (require.main === module) main().catch(error => {
  console.error(error.stack);
  process.exitCode = 1;
});
