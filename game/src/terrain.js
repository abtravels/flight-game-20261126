/* Cloudrunner terrain: perspective ground plane with patchwork fields, a winding
   river, a road, the runway and canyon walls. All procedural, seeded by world
   position so the valley is the same every run. */

function groundY(z) {
  // Screen y of a ground point z metres ahead: horizon at z=0, bottom at z->inf.
  return G.horizonY + (800 - G.horizonY) * (1 - 320 / (z + 320));
}

function groundScale(z) {
  return 900 / (z + 320);
}

function projectGround(wx, z) {
  return {
    x: 640 + (wx - G.lateral) * groundScale(z),
    y: groundY(z)
  };
}

function segHash(n) {
  var x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function drawTerrain(ctx, W, H) {
  // Base ground: warm green gradient below the horizon.
  var g = ctx.createLinearGradient(0, G.horizonY, 0, H);
  g.addColorStop(0, '#7da95c');
  g.addColorStop(0.5, '#6b9a4e');
  g.addColorStop(1, '#4f7d38');
  ctx.fillStyle = g;
  ctx.fillRect(0, G.horizonY, W, H - G.horizonY);

  drawFieldStrips(ctx, W, H);
  drawRiver(ctx, W, H);
  drawRoad(ctx, W, H);
  if (G.mission === 'landing' || G.shot === 'cover' || G.shot === 'landing') drawRunway(ctx, W, H);
  if (G.mission === 'canyon') drawCanyonWalls(ctx, W, H);
}

var FIELD_COLORS = ['#6b9a4e', '#7fae57', '#8fae4a', '#5d8a48', '#a8a05a', '#7a9a52', '#94a854'];

function drawFieldStrips(ctx, W, H) {
  var N = 26;
  for (var i = 0; i < N; i++) {
    var t0 = i / N, t1 = (i + 1) / N;
    var z0 = t0 * t0 * 2600, z1 = t1 * t1 * 2600;
    var y0 = groundY(z0), y1 = groundY(z1);
    if (y1 - y0 < 0.5) continue;
    var seg = Math.floor((G.distance + (z0 + z1) / 2) / 130);
    var c = FIELD_COLORS[Math.floor(segHash(seg) * FIELD_COLORS.length)];
    ctx.fillStyle = c;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, y0, W, y1 - y0 + 1);
    ctx.globalAlpha = 1;
    // Field seams: vertical boundaries that slide with lateral position and
    // spread apart as they come nearer, giving the perspective.
    ctx.strokeStyle = 'rgba(40,70,30,0.35)';
    ctx.lineWidth = 1;
    for (var k = -5; k <= 5; k++) {
      var wx = k * 260 + Math.floor(segHash(seg * 7 + k) * 120);
      var p0 = projectGround(wx, z0), p1 = projectGround(wx, z1);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    // A hedgerow / tree line across some strips.
    if (segHash(seg * 3 + 5) > 0.72) {
      ctx.fillStyle = 'rgba(30,60,28,0.22)';
      ctx.fillRect(0, y0, W, Math.max(1, (y1 - y0) * 0.25));
    }
  }
}

function drawRiver(ctx, W, H) {
  // The river winds through the valley; its centre is a fixed function of world z.
  var left = [], right = [];
  for (var z = 60; z <= 2600; z += 60) {
    var wz = G.distance + z;
    var rx = Math.sin(wz * 0.0038) * 300 + Math.sin(wz * 0.0013 + 2.0) * 150;
    var w = 16 + 6 * Math.sin(wz * 0.002);
    var pl = projectGround(rx - w, z), pr = projectGround(rx + w, z);
    left.push(pl);
    right.push(pr);
  }
  ctx.fillStyle = '#4f8fc4';
  ctx.beginPath();
  ctx.moveTo(left[0].x, left[0].y);
  for (var i = 1; i < left.length; i++) ctx.lineTo(left[i].x, left[i].y);
  for (var j = right.length - 1; j >= 0; j--) ctx.lineTo(right[j].x, right[j].y);
  ctx.closePath();
  ctx.fill();
  // Sun glints on the water.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (var s = 0; s < left.length; s += 3) {
    ctx.fillRect((left[s].x + right[s].x) / 2 - 6, left[s].y, 12, 2);
  }
}

function drawRoad(ctx, W, H) {
  // A pale road running down the valley beside the river.
  ctx.strokeStyle = '#c9bfa5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  var started = false;
  for (var z = 60; z <= 2600; z += 110) {
    var wz = G.distance + z;
    var rx = Math.sin(wz * 0.0022) * 300 + 260;
    var p = projectGround(rx, z);
    if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  started = false;
  for (var z2 = 60; z2 <= 2600; z2 += 110) {
    var wz2 = G.distance + z2;
    var rx2 = Math.sin(wz2 * 0.0022) * 300 + 260;
    var p2 = projectGround(rx2, z2);
    if (!started) { ctx.moveTo(p2.x, p2.y); started = true; } else ctx.lineTo(p2.x, p2.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawRunway(ctx, W, H) {
  // Runway 27L: a fixed strip in the world. zRel is how far ahead it starts.
  var zRel = G.runwayZ - G.distance;
  if (zRel < -400 || zRel > 3200) return;
  var zFar = Math.max(0, zRel);
  var zNear = zRel + 900; // runway is 900 m long, extending away from us
  var half = 24; // half-width in metres
  var a = projectGround(G.runwayX - half, zFar);
  var b = projectGround(G.runwayX + half, zFar);
  var c = projectGround(G.runwayX + half, zNear);
  var d = projectGround(G.runwayX - half, zNear);
  ctx.fillStyle = '#3c3f45';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
  ctx.closePath();
  ctx.fill();
  // Centreline dashes and threshold bars.
  ctx.fillStyle = '#f5f5f5';
  var n = 8;
  for (var i = 0; i < n; i++) {
    var z0 = zFar + (zNear - zFar) * (i / n) + 20;
    var z1 = z0 + (zNear - zFar) / n * 0.45;
    var p0 = projectGround(G.runwayX, z0), p1 = projectGround(G.runwayX, z1);
    var w = Math.max(1, groundScale(z0) * 1.2);
    ctx.fillRect(p0.x - w / 2, p0.y, w, Math.max(1, p1.y - p0.y));
  }
  // Runway number "27" near the threshold, drawn as a big label that scales.
  var tp = projectGround(G.runwayX, zFar + 60);
  var fs = Math.max(10, Math.min(64, groundScale(zFar) * 22));
  ctx.font = 'bold ' + Math.round(fs) + 'px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('27', tp.x, tp.y + fs * 0.4);
  // Approach lights: two rows of amber dots flanking the threshold.
  ctx.fillStyle = '#ffb52e';
  for (var s = -2; s <= 2; s++) {
    var lp = projectGround(G.runwayX + s * 14, Math.max(0, zFar - 40));
    ctx.beginPath();
    ctx.arc(lp.x, lp.y, Math.max(1.5, groundScale(Math.max(0, zFar)) * 1.6), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCanyonWalls(ctx, W, H) {
  // Steep rock walls close in on both sides; the gap narrows toward the horizon,
  // leaving a flyable slot down the middle of the canyon.
  var poly = function (side) {
    ctx.beginPath();
    if (side < 0) {
      ctx.moveTo(0, G.horizonY);
      ctx.lineTo(W * 0.36, G.horizonY + 8);
      ctx.lineTo(W * 0.10, H);
      ctx.lineTo(0, H);
    } else {
      ctx.moveTo(W, G.horizonY);
      ctx.lineTo(W * 0.64, G.horizonY + 8);
      ctx.lineTo(W * 0.90, H);
      ctx.lineTo(W, H);
    }
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = '#6b4a38';
  poly(-1);
  ctx.fillStyle = '#5d4032';
  poly(1);
  // Rock strata lines on the walls.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (var r = 0; r < 5; r++) {
    var y = G.horizonY + 60 + r * 110;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W * 0.36 - r * 26, y - 30);
    ctx.moveTo(W, y);
    ctx.lineTo(W * 0.64 + r * 26, y - 30);
    ctx.stroke();
  }
  // Wall shadows creeping from the edges.
  var sh = ctx.createLinearGradient(0, 0, 180, 0);
  sh.addColorStop(0, 'rgba(0,0,0,0.35)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(0, G.horizonY, 180, H - G.horizonY);
  var sh2 = ctx.createLinearGradient(W, 0, W - 180, 0);
  sh2.addColorStop(0, 'rgba(0,0,0,0.35)');
  sh2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh2;
  ctx.fillRect(W - 180, G.horizonY, 180, H - G.horizonY);
}
