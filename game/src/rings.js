/* Cloudrunner rings and gates: the targets you fly through. Rings live in world
   coordinates (distance ahead, lateral offset, altitude) and are projected with
   the same perspective as the terrain. */

function makeRingCourse(kind) {
  // Build a course of rings/gates ahead of the aircraft.
  var rings = [];
  if (kind === 'rings') {
    for (var i = 0; i < 8; i++) {
      rings.push({
        z: 900 + i * 1100,
        x: Math.sin(i * 1.3) * 260 + (i % 2 === 0 ? 60 : -60),
        alt: 1400 + Math.sin(i * 0.9) * 500,
        r: 90,
        passed: false,
        kind: 'ring'
      });
    }
  } else if (kind === 'canyon') {
    for (var j = 0; j < 8; j++) {
      rings.push({
        z: 900 + j * 1000,
        x: Math.sin(j * 0.8) * 130,
        alt: 320 + Math.sin(j * 1.1) * 90,
        r: 80,
        passed: false,
        kind: 'gate'
      });
    }
  }
  return rings;
}

function nextRing() {
  for (var i = 0; i < G.rings.length; i++) {
    if (!G.rings[i].passed) return G.rings[i];
  }
  return null;
}

function ringsRemaining() {
  var n = 0;
  for (var i = 0; i < G.rings.length; i++) if (!G.rings[i].passed) n++;
  return n;
}

function projectRing(ring) {
  var zRel = ring.z - G.distance;
  var scale = 1100 / (zRel + 260);
  return {
    zRel: zRel,
    x: 640 + (ring.x - G.lateral) * scale * 0.55,
    y: G.horizonY - (ring.alt - G.altitude) * scale * 0.16 + G.pitch * 0.35,
    r: Math.max(4, ring.r * scale * 0.55),
    scale: scale
  };
}

function drawRings(ctx, W, H) {
  // Far rings first so near ones draw over them.
  for (var i = G.rings.length - 1; i >= 0; i--) {
    var ring = G.rings[i];
    if (ring.passed) continue;
    var p = projectRing(ring);
    if (p.zRel < -120 || p.zRel > 5200) continue;
    drawOneRing(ctx, ring, p);
  }
  // A soft beacon line from the aircraft toward the next ring helps aiming.
  var next = nextRing();
  if (next) {
    var pn = projectRing(next);
    if (pn.zRel > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 10]);
      ctx.beginPath();
      ctx.moveTo(640, H * 0.52);
      ctx.lineTo(pn.x, pn.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function drawOneRing(ctx, ring, p) {
  var isNext = ring === nextRing();
  var base = ring.kind === 'gate' ? '#ff9f2e' : (isNext ? '#37e08a' : '#2fb8ff');
  var glow = isNext ? 0.95 : 0.55;
  ctx.save();
  ctx.globalAlpha = Math.min(1, glow + 0.2);
  ctx.lineWidth = Math.max(2, p.r * 0.14);
  ctx.strokeStyle = base;
  ctx.shadowColor = base;
  ctx.shadowBlur = isNext ? 18 : 8;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Inner chevrons point the way through.
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#ffffff';
  var cr = p.r * 0.45;
  ctx.beginPath();
  ctx.moveTo(p.x - cr * 0.4, p.y - cr * 0.3);
  ctx.lineTo(p.x + cr * 0.3, p.y);
  ctx.lineTo(p.x - cr * 0.4, p.y + cr * 0.3);
  ctx.closePath();
  ctx.fill();
  // Distance + altitude label under the ring (hidden when the ring is right
  // on the nose, where it would sit on top of the aircraft).
  if (p.zRel > 0 && p.r > 26 && p.r <= 130) {
    ctx.globalAlpha = 0.95;
    ctx.font = 'bold ' + Math.max(11, Math.min(18, p.r * 0.28)) + 'px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 3;
    var label = (ring.kind === 'gate' ? 'GATE ' : 'RING ') + Math.round(p.zRel) + ' m';
    ctx.strokeText(label, p.x, p.y + p.r + 22);
    ctx.fillText(label, p.x, p.y + p.r + 22);
  }
  ctx.restore();
}

function checkRingPassing() {
  // A ring counts when its plane crosses the aircraft's distance and the
  // aircraft is inside the ring's circle in lateral/altitude space.
  for (var i = 0; i < G.rings.length; i++) {
    var ring = G.rings[i];
    if (ring.passed) continue;
    var zRel = ring.z - G.distance;
    if (zRel <= 0 && zRel > -G.speed * 0.35) {
      var dx = G.lateral - ring.x;
      var dy = G.altitude - ring.alt;
      var dist = Math.sqrt(dx * dx + dy * dy * 0.55);
      if (dist < ring.r) {
        ring.passed = true;
        onRingPassed(ring);
      } else if (dist < ring.r + 55) {
        // Clipped the edge: damage, no point, keep flying.
        ring.passed = true;
        G.damage = Math.min(100, G.damage + 12);
        G.score = Math.max(0, G.score - 50);
        flashMessage('RING EDGE! -50  ·  DAMAGE +12%', '#ff5a4e');
        playThud();
      } else {
        ring.passed = true;
        flashMessage('RING MISSED', '#ffb52e');
      }
    }
  }
}

function onRingPassed(ring) {
  var bonus = 100 + Math.round(G.speed / 10);
  G.score += bonus;
  G.ringsHit++;
  flashMessage('RING CLEAR! +' + bonus, '#37e08a');
  playChime();
  if (ringsRemaining() === 0) completeMission();
}
