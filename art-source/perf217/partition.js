// Map decorations call this once, after their final geometry and transform are set.
const stationaryArt217 = new Set([
  '云冠 / 高地拱廊墙与八角门灯', '拉特兰 / 双圣堂与泉水回廊',
  'Laterano / arcades, cornices and cupolas', 'Laterano / parterres and cypresses',
  'Laterano / riverside sanctuaries and rose windows'
]);

function performanceBatchMesh167(source, cellSize = MAP_PERFORMANCE167.cellSize) {
  const geometry = source.geometry, material = source.material;
  const position = geometry?.getAttribute('position');
  if (!source.isMesh || source.isInstancedMesh || source.children.length || source.userData.mapCull167 ||
      !(source.name.startsWith('Arena / ') || stationaryArt217.has(source.name)) || !position ||
      material?.transparent || material?.depthWrite === false || Array.isArray(material) ||
      geometry.groups.length || geometry.morphAttributes?.position?.length) return null;

  const original = geometry.index, draw = geometry.drawRange;
  const count = original ? original.count : position.count;
  if (count < 3000 || count % 3 || draw.start !== 0 || draw.count < count) return null;

  const rows = new Map(), cells = [];
  const faceCell = new Uint32Array(count / 3);
  // 65535 is reserved for primitive restart on a 16-bit element buffer.
  const Index = position.count <= 65535 ? Uint16Array : Uint32Array;
  const full = new Index(count);
  let lastX, lastZ, cell;
  for (let i = 0; i < count; i += 3) {
    const a = full[i] = original ? original.getX(i) : i;
    const b = full[i + 1] = original ? original.getX(i + 1) : i + 1;
    const c = full[i + 2] = original ? original.getX(i + 2) : i + 2;
    const ax = position.getX(a), ay = position.getY(a), az = position.getZ(a);
    const bx = position.getX(b), by = position.getY(b), bz = position.getZ(b);
    const cx = position.getX(c), cy = position.getY(c), cz = position.getZ(c);
    const x = Math.floor((ax + bx + cx) / 3 / cellSize);
    const z = Math.floor((az + bz + cz) / 3 / cellSize);
    if (x !== lastX || z !== lastZ) {
      let row = rows.get(x);
      if (!row) rows.set(x, row = new Map());
      cell = row.get(z);
      if (!cell) {
        cell = {index: cells.length, count: 0, box: new THREE.Box3(), visible: false};
        row.set(z, cell);
        cells.push(cell);
      }
      lastX = x;
      lastZ = z;
    }
    faceCell[i / 3] = cell.index;
    cell.count += 3;
    // Bounds include all three vertices, even when a triangle crosses several cells.
    const lo = cell.box.min, hi = cell.box.max;
    lo.x = Math.min(lo.x, ax, bx, cx); hi.x = Math.max(hi.x, ax, bx, cx);
    lo.y = Math.min(lo.y, ay, by, cy); hi.y = Math.max(hi.y, ay, by, cy);
    lo.z = Math.min(lo.z, az, bz, cz); hi.z = Math.max(hi.z, az, bz, cz);
  }
  if (cells.length < 2) return null;
  source.updateWorldMatrix(true, false);
  const packed = new Index(count);
  let offset = 0;
  for (const entry of cells) {
    entry.box.applyMatrix4(source.matrixWorld);
    entry.ids = packed.subarray(offset, offset + entry.count);
    entry.cursor = offset;
    offset += entry.count;
  }
  for (let i = 0; i < count; i += 3) {
    const entry = cells[faceCell[i / 3]], start = entry.cursor;
    packed[start] = full[i];
    packed[start + 1] = full[i + 1];
    packed[start + 2] = full[i + 2];
    entry.cursor += 3;
  }
  const attribute = new THREE.BufferAttribute(full.slice(), 1);
  attribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setIndex(attribute);
  source.userData.mapCull167 = true;
  mapBatches167.push({source, geometry, full, attribute, cells, fullMode: true});
  return {source: source.name, triangles: count / 3, cells: cells.length};
}
