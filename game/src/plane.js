/* Cloudrunner aircraft: the player's jet drawn centre-frame in chase view,
   banking with roll and pitching with the controls, plus its ground shadow. */

function drawPlaneShadow(ctx, W, H) {
  // Shadow on the ground below the aircraft, shrinking and fading with altitude.
  if (G.altitude > 4000) return;
  var z = 200; // shadow sits just ahead on the ground plane
  var p = projectGround(G.lateral * 0.2, z);
  var k = Math.max(0.15, 1 - G.altitude / 4000);
  ctx.fillStyle = 'rgba(0,0,0,' + (0.28 * k).toFixed(2) + ')';
  ctx.beginPath();
  ctx.ellipse(p.x, Math.min(H - 40, p.y + 30), 90 * k + 20, 14 * k + 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlane(ctx, W, H) {
  var cx = W / 2;
  var cy = H * 0.52 + G.pitch * 1.1; // pitch moves the jet up/down in frame
  var roll = G.roll;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(roll * 0.9);
  drawJetBody(ctx);
  ctx.restore();
  drawWingtipTrails(ctx, cx, cy, roll);
}

function drawJetBody(ctx) {
  // Fuselage: a sleek twin-tail jet, nose pointing up (into the screen).
  // Nose
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(14, -70, 16, -20);
  ctx.lineTo(16, 34);
  ctx.lineTo(-16, 34);
  ctx.lineTo(-16, -20);
  ctx.quadraticCurveTo(-14, -70, 0, -118);
  ctx.closePath();
  ctx.fill();
  // Belly shading
  ctx.fillStyle = '#b8c4d2';
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(8, -70, 9, -20);
  ctx.lineTo(9, 34);
  ctx.lineTo(-9, 34);
  ctx.lineTo(-9, -20);
  ctx.quadraticCurveTo(-8, -70, 0, -118);
  ctx.closePath();
  ctx.fill();
  // Canopy
  ctx.fillStyle = '#17324e';
  ctx.beginPath();
  ctx.ellipse(0, -58, 9, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(140,200,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(-2, -66, 4, 12, -0.15, 0, Math.PI * 2);
  ctx.fill();
  // Red cheatline stripe down the fuselage
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(0, 34);
  ctx.stroke();
  // Main wings (swept back)
  ctx.fillStyle = '#aeb9c6';
  ctx.beginPath();
  ctx.moveTo(-12, -6);
  ctx.lineTo(-148, 52);
  ctx.lineTo(-148, 66);
  ctx.lineTo(-12, 34);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, -6);
  ctx.lineTo(148, 52);
  ctx.lineTo(148, 66);
  ctx.lineTo(12, 34);
  ctx.closePath();
  ctx.fill();
  // Wing tips, red
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(-148, 52); ctx.lineTo(-136, 48); ctx.lineTo(-136, 66); ctx.lineTo(-148, 66);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(148, 52); ctx.lineTo(136, 48); ctx.lineTo(136, 66); ctx.lineTo(148, 66);
  ctx.closePath();
  ctx.fill();
  // Twin tail fins
  ctx.fillStyle = '#8b98a8';
  ctx.beginPath();
  ctx.moveTo(-12, 22); ctx.lineTo(-34, 66); ctx.lineTo(-22, 66); ctx.lineTo(-6, 34);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, 22); ctx.lineTo(34, 66); ctx.lineTo(22, 66); ctx.lineTo(6, 34);
  ctx.closePath();
  ctx.fill();
  // Tailplane
  ctx.fillStyle = '#aeb9c6';
  ctx.beginPath();
  ctx.moveTo(-10, 28); ctx.lineTo(-64, 62); ctx.lineTo(-64, 70); ctx.lineTo(-10, 40);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, 28); ctx.lineTo(64, 62); ctx.lineTo(64, 70); ctx.lineTo(10, 40);
  ctx.closePath();
  ctx.fill();
  // Engine nozzles + exhaust glow (brighter with throttle)
  var glow = G.throttle;
  ctx.fillStyle = '#2c3540';
  ctx.beginPath(); ctx.arc(-8, 36, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(8, 36, 6, 0, Math.PI * 2); ctx.fill();
  var eg = ctx.createRadialGradient(0, 52, 2, 0, 52, 26 + glow * 22);
  eg.addColorStop(0, 'rgba(255,190,80,' + (0.55 + glow * 0.4).toFixed(2) + ')');
  eg.addColorStop(0.5, 'rgba(255,120,40,' + (0.3 + glow * 0.3).toFixed(2) + ')');
  eg.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = eg;
  ctx.beginPath();
  ctx.ellipse(0, 52, 16, 22 + glow * 18, 0, 0, Math.PI * 2);
  ctx.fill();
  // Landing gear (landing mission / gear down)
  if (G.gearDown) {
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 30); ctx.lineTo(-16, 58);
    ctx.moveTo(10, 30); ctx.lineTo(16, 58);
    ctx.moveTo(0, 34); ctx.lineTo(0, 60);
    ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(-16, 60, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, 60, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 62, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Registration on the wing, readable in screenshots
  ctx.fillStyle = '#33414f';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CR-27', -70, 52);
  ctx.fillText('CR-27', 70, 52);
}

function drawWingtipTrails(ctx, cx, cy, roll) {
  // Faint vapour trails from the wingtips when banked hard or fast.
  if (Math.abs(roll) < 0.25 && G.speed < 260) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 148, cy + 60);
  ctx.quadraticCurveTo(cx - 190, cy + 110, cx - 210, cy + 170);
  ctx.moveTo(cx + 148, cy + 60);
  ctx.quadraticCurveTo(cx + 190, cy + 110, cx + 210, cy + 170);
  ctx.stroke();
  ctx.restore();
}
