function performanceCullMap167(cam) {
  cam.updateMatrixWorld();
  mapProjection167.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  mapFrustum167.setFromProjectionMatrix(mapProjection167);
  let visible = 0;
  for (const batch of mapBatches167) {
    if (!batch.source.visible) continue;
    let count = 0, dirtyStart = -1;
    for (const cell of batch.cells) {
      const on = mapFrustum167.intersectsBox(cell.box);
      // The visible prefix before the first changed cell is already on the GPU.
      if (dirtyStart < 0 && (batch.fullMode || on !== cell.visible)) dirtyStart = count;
      cell.visible = on;
      if (on) {
        if (dirtyStart >= 0) batch.attribute.array.set(cell.ids, count);
        count += cell.ids.length;
      }
    }
    if (dirtyStart >= 0) {
      batch.geometry.setDrawRange(0, count);
      if (count > dirtyStart) {
        // Three r150 resets count to -1 after a partial upload. A still pending
        // update (including a full-shadow restore) must survive skipped draws.
        const range = batch.attribute.updateRange;
        const start = range.count > 0 ? Math.min(range.offset, dirtyStart) : dirtyStart;
        const end = range.count > 0 ? Math.max(range.offset + range.count, count) : count;
        range.offset = start;
        range.count = end - start;
        batch.attribute.needsUpdate = true;
      }
      batch.fullMode = false;
      MAP_PERFORMANCE167.indexUpdates++;
    }
    visible += count / 3;
  }
  MAP_PERFORMANCE167.visibleTriangles = visible;
}
