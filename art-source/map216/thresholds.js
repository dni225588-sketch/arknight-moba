// Draw on the city's shared floor atlas, in X/Z world coordinates.
function crownThresholds216(ctx, map) {
  const walls = new Map(map.walls23.map(wall => [wall.id, wall.points]));
  const blue = {enamel:'#388f98', shade:'#315e68', light:'#96ded6'};
  const red = {enamel:'#ca7256', shade:'#824e46', light:'#ffd0a1'};
  const gates = [
    {wall:'sr-wall-015', rim:'sr-wall-044', direction:[0,-1], colours:blue},
    {wall:'sr-wall-004', rim:'sr-wall-044', direction:[-1,0], colours:blue},
    {wall:'sr-wall-085', rim:'sr-wall-045', direction:[1,0], colours:red},
    {wall:'sr-wall-075', rim:'sr-wall-045', direction:[0,1], colours:red}
  ];

  // Find the outer face of the wall and the near face of the rim on the same
  // cross-lane line. This keeps the two ends aligned with their own doorway.
  function thresholdSpan(wall, rim, ux, uz) {
    if (!wall || !rim) return null;
    const along = p => p.x * ux + p.z * uz;
    const across = p => -p.x * uz + p.z * ux;
    const tip = Math.max(...wall.map(along));
    const nose = wall.filter(p => along(p) >= tip - 0.85);
    const axis = nose.reduce((sum, p) => sum + across(p), 0) / nose.length;

    function crossings(polygon) {
      const cuts = [];
      for (let index = 0; index < polygon.length; index++) {
        const a = polygon[index], b = polygon[(index + 1) % polygon.length];
        const v = across(a), w = across(b);
        if ((v > axis) === (w > axis)) continue;
        cuts.push(along(a) + (along(b) - along(a)) * (axis - v) / (w - v));
      }
      return cuts;
    }
    const start = Math.max(...crossings(wall));
    const end = Math.min(...crossings(rim).filter(distance => distance > start));
    if (!Number.isFinite(start) || !Number.isFinite(end) || end - start < 5) return null;
    return {x: ux * start - uz * axis, z: uz * start + ux * axis, length: end - start};
  }

  function polygon(points, fill, edge, width) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  function diamond(x, a, b, colour, edge, width) {
    polygon([[x-a,0],[x,-b],[x+a,0],[x,b]], colour, edge, width);
  }

  function paint(length, palette) {
    const end = length - 0.34;
    const seal = end - 2.05;
    const granite = ctx.createLinearGradient(0,-1.03,0,1.03);
    granite.addColorStop(0,'#c9c9b5');
    granite.addColorStop(0.19,'#9eacaa');
    granite.addColorStop(0.72,'#879895');
    granite.addColorStop(1,'#647578');
    ctx.fillStyle = '#505c5c';
    ctx.fillRect(-0.08,-1.08,end+0.08,2.16);
    ctx.fillStyle = granite;
    ctx.fillRect(0,-0.94,end,1.88);
    ctx.fillStyle = '#e9dcaf';
    ctx.fillRect(0,-0.84,end,0.16);
    ctx.fillRect(0,0.64,end,0.16);

    const tileCount = Math.round(seal / 2.6);
    const spacing = seal / tileCount;
    for (let index = 0; index < tileCount; index++) {
      const left = index * spacing, right = left + spacing;
      ctx.fillStyle = '#718381';
      ctx.fillRect(left,-0.91,0.09,1.82);
      polygon([[left+0.15,0],[left+0.56,-0.43],[right-0.52,-0.43],
        [right-0.16,0],[right-0.52,0.43],[left+0.56,0.43]],
        index % 2 ? palette.shade : palette.enamel, '#dbc590', 0.10);
    }

    // A low, inset ceramic seal on the forest side faces the standing wall end.
    const shoulders = [[-1.75,-0.68],[-0.84,-1.56],[0.84,-1.56],[1.75,-0.68],
      [1.75,0.68],[0.84,1.56],[-0.84,1.56],[-1.75,0.68]];
    polygon(shoulders.map(([x,y]) => [seal+x,y]), '#aeb7ae', '#596a69', 0.18);
    diamond(seal,1.63,1.36,palette.shade,'#f4dc9e',0.19);
    diamond(seal,1.12,0.93,palette.enamel,'#8f845e',0.12);
    const star = [[-0.83,0],[-0.21,-0.18],[0,-0.69],[0.21,-0.18],
      [0.83,0],[0.21,0.18],[0,0.69],[-0.21,0.18]];
    polygon(star.map(([x,y]) => [seal+x,y]),palette.light);
  }

  let count = 0;
  for (const gate of gates) {
    const [ux, uz] = gate.direction;
    const span = thresholdSpan(walls.get(gate.wall), walls.get(gate.rim), ux, uz);
    if (!span) continue;
    ctx.save();
    ctx.transform(ux,uz,-uz,ux,span.x,span.z);
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineJoin = 'round';
    paint(span.length,gate.colours);
    ctx.restore();
    count++;
  }
  return count;
}
