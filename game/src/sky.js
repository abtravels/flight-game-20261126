/* Cloudrunner sky: gradient sky, sun, drifting clouds and layered mountain ridges.
   Everything is drawn on the canvas; no image files. */

function drawSky(ctx, W, H) {
  var horizonY = G.horizonY;
  var sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  var tod = G.timeOfDay; // 0..1, fixed golden-afternoon light
  if (tod < 0.5) {
    sky.addColorStop(0, '#2f6fb8');
    sky.addColorStop(0.55, '#7fb2dd');
    sky.addColorStop(1, '#cfe6f2');
  } else {
    sky.addColorStop(0, '#3a6fb0');
    sky.addColorStop(0.55, '#8fb8dd');
    sky.addColorStop(1, '#e8d9b0');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizonY + 2);

  drawSun(ctx, W, H);
  drawClouds(ctx, W, H);
  drawRidges(ctx, W, H);
}

function drawSun(ctx, W, H) {
  // Sun sits up-left of the horizon; it slides slightly with heading so turns feel real.
  var sx = W * 0.78 - G.heading * 1.6;
  var sy = G.horizonY - 150 + G.pitch * 0.4;
  var glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
  glow.addColorStop(0, 'rgba(255, 246, 200, 0.95)');
  glow.addColorStop(0.25, 'rgba(255, 224, 130, 0.55)');
  glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6c8';
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe98a';
  ctx.beginPath();
  ctx.arc(sx, sy, 26, 0, Math.PI * 2);
  ctx.fill();
}

function cloudSeed(i) {
  // Deterministic pseudo-random 0..1 from an integer seed.
  var x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function drawClouds(ctx, W, H) {
  // Clouds drift with distance flown and parallax with heading; they wrap around.
  ctx.save();
  for (var i = 0; i < 14; i++) {
    var depth = 0.25 + cloudSeed(i) * 0.75; // 0 far, 1 near
    var speed = 26 + depth * 60;
    var span = W + 500;
    var cx = (((cloudSeed(i + 40) * span + G.distance * speed * 0.02) % span) + span) % span - 250;
    var cy = 40 + cloudSeed(i + 80) * (G.horizonY - 140) * (0.4 + depth * 0.6);
    var cw = (90 + cloudSeed(i + 120) * 150) * (0.5 + depth * 0.7);
    var ch = cw * 0.32;
    // Heading shifts near clouds more than far ones.
    cx -= (G.heading - G.heading0) * depth * 2.2;
    ctx.fillStyle = 'rgba(255,255,255,' + (0.55 + depth * 0.35).toFixed(2) + ')';
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw * 0.5, ch * 0.5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - cw * 0.28, cy + ch * 0.18, cw * 0.32, ch * 0.34, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.3, cy + ch * 0.2, cw * 0.34, ch * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRidges(ctx, W, H) {
  // Three layered ridges: far (pale), mid (blue), near (dark green). Peaks are a
  // fixed function of world x so the same valley is there every run.
  var layers = [
    { color: '#8fa8c4', base: 0, amp: 74, step: 90, alpha: 0.85 },
    { color: '#5f7fa3', base: 16, amp: 96, step: 64, alpha: 0.95 },
    { color: '#3d5c46', base: 34, amp: 70, step: 44, alpha: 1.0 }
  ];
  for (var l = 0; l < layers.length; l++) {
    var L = layers[l];
    var par = (l + 1) * 0.9; // nearer ridges move more with heading
    ctx.fillStyle = L.color;
    ctx.globalAlpha = L.alpha;
    ctx.beginPath();
    ctx.moveTo(-4, G.horizonY + 2);
    for (var x = -4; x <= W + 4; x += 8) {
      var wx = x + (G.heading - G.heading0) * par * 6 + G.distance * par * 0.35;
      var peak = ridgeHeight(wx, L.step, L.amp);
      ctx.lineTo(x, G.horizonY - L.base - peak + G.pitch * 0.25);
    }
    ctx.lineTo(W + 4, G.horizonY + 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Snow caps on the far ridge peaks.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (var x = 0; x < W; x += 90) {
    var wx = x + (G.heading - G.heading0) * 0.9 * 6 + G.distance * 0.9 * 0.35;
    var peak = ridgeHeight(wx, 90, 74);
    if (peak > 52) {
      var py = G.horizonY - peak + G.pitch * 0.25;
      ctx.beginPath();
      ctx.moveTo(x - 14, py + 16);
      ctx.lineTo(x, py - 2);
      ctx.lineTo(x + 14, py + 16);
      ctx.lineTo(x + 6, py + 10);
      ctx.lineTo(x, py + 16);
      ctx.lineTo(x - 6, py + 10);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function ridgeHeight(wx, step, amp) {
  // Smooth-ish peaks from a couple of sine waves keyed to world position.
  var a = Math.sin(wx / step) * 0.6 + Math.sin(wx / (step * 0.37) + 1.7) * 0.4;
  var b = Math.sin(wx / (step * 2.3) + 4.2) * 0.5 + 0.5;
  return Math.max(0, a) * amp * (0.55 + b * 0.45) + 8;
}
