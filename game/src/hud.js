/* Cloudrunner HUD: top flight data, mission objective, and the bottom strip of
   lit instruments — artificial horizon, altimeter, airspeed, compass, fuel and
   throttle. Everything is drawn on the canvas so it is in every screenshot. */

function drawHUD(ctx, W, H) {
  drawTopBar(ctx, W, H);
  drawInstrumentStrip(ctx, W, H);
  drawFlashMessage(ctx, W, H);
  drawWarnings(ctx, W, H);
}

function drawTopBar(ctx, W, H) {
  ctx.fillStyle = 'rgba(8, 20, 36, 0.95)';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#37e08a';
  ctx.fillRect(0, 64, W, 3);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Altitude
  hudNumber(ctx, 24, 'ALT', Math.round(G.altitude) + ' ft', '#ffffff');
  // Speed
  hudNumber(ctx, 210, 'SPD', Math.round(G.speed) + ' kt', '#ffffff');
  // Heading
  hudNumber(ctx, 396, 'HDG', pad3(Math.round(((G.heading % 360) + 360) % 360)) + '°', '#ffffff');
  // Vertical speed
  hudNumber(ctx, 582, 'V/S', (G.vspeed >= 0 ? '+' : '') + Math.round(G.vspeed) + ' fpm', G.vspeed >= 0 ? '#7fd8ff' : '#ffb52e');
  // Score / objective / timer on the right
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9db8d4';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.fillText('SCORE', W - 250, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText(String(G.score), W - 250, 50);
  ctx.fillStyle = '#9db8d4';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.fillText('TIME', W - 120, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText(formatTime(G.elapsed), W - 120, 50);
  ctx.textAlign = 'left';
  // Objective line under the bar
  ctx.fillStyle = 'rgba(8, 20, 36, 0.88)';
  ctx.fillRect(0, 67, W, 26);
  ctx.fillStyle = '#ffe98a';
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillText('▸ ' + missionObjective(), 24, 85);
  ctx.fillStyle = '#9db8d4';
  ctx.font = '12px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(missionName() + '  ·  BEST ' + G.best, W - 24, 85);
  ctx.textAlign = 'left';
}

function hudNumber(ctx, x, label, value, color) {
  ctx.fillStyle = '#9db8d4';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.fillText(label, x, 22);
  ctx.fillStyle = color;
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText(value, x, 52);
}

function pad3(n) {
  return ('00' + n).slice(-3);
}

function formatTime(sec) {
  var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m + ':' + ('0' + s).slice(-2);
}

function drawInstrumentStrip(ctx, W, H) {
  var y = H - 108, h = 100;
  ctx.fillStyle = 'rgba(8, 20, 36, 0.82)';
  ctx.fillRect(0, y, W, h);
  ctx.fillStyle = '#37e08a';
  ctx.fillRect(0, y, W, 2);
  var cx = 90;
  drawArtificialHorizon(ctx, cx, y + h / 2, 40);
  drawAltimeterDial(ctx, cx + 170, y + h / 2, 40);
  drawAirspeedDial(ctx, cx + 330, y + h / 2, 40);
  drawCompass(ctx, cx + 490, y + h / 2, 40);
  drawFuelGauge(ctx, 760, y + 16, 150, h - 32);
  drawThrottleGauge(ctx, 940, y + 16, 150, h - 32);
  drawDamageGauge(ctx, 1120, y + 16, 130, h - 32);
}

function instrumentLabel(ctx, x, y, text) {
  ctx.fillStyle = '#9db8d4';
  ctx.font = 'bold 10px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

function drawArtificialHorizon(ctx, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-G.roll * 0.8);
  var pitchOff = Math.max(-r, Math.min(r, G.pitch * 0.35));
  ctx.fillStyle = '#2f7fc4';
  ctx.fillRect(-r - 2, -r - 2 - pitchOff, r * 2 + 4, r + 2 + pitchOff);
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(-r - 2, pitchOff, r * 2 + 4, r + 2 - pitchOff);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-r, pitchOff - 1, r * 2, 2);
  ctx.restore();
  ctx.strokeStyle = '#dfe6ee';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  // Fixed wings marker
  ctx.strokeStyle = '#ffe98a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - r + 4, cy);
  ctx.lineTo(cx - 8, cy);
  ctx.moveTo(cx + 8, cy);
  ctx.lineTo(cx + r - 4, cy);
  ctx.stroke();
  ctx.fillStyle = '#ffe98a';
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();
  instrumentLabel(ctx, cx, cy + r + 14, 'ATTITUDE');
}

function drawAltimeterDial(ctx, cx, cy, r) {
  dialFace(ctx, cx, cy, r);
  var frac = (G.altitude % 1000) / 1000;
  needle(ctx, cx, cy, r - 8, frac * Math.PI * 2 - Math.PI / 2, '#ffffff', 2);
  needle(ctx, cx, cy, r * 0.55, (G.altitude / 10000) * Math.PI * 2 - Math.PI / 2, '#37e08a', 3);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(G.altitude / 100) + '', cx, cy + 5);
  instrumentLabel(ctx, cx, cy + r + 14, 'ALTIMETER · FT');
}

function drawAirspeedDial(ctx, cx, cy, r) {
  dialFace(ctx, cx, cy, r);
  var frac = Math.max(0, Math.min(1, G.speed / 400));
  needle(ctx, cx, cy, r - 8, -Math.PI * 0.75 + frac * Math.PI * 1.5, '#ffffff', 2);
  // Red line at 380 kt
  var rl = -Math.PI * 0.75 + (380 / 400) * Math.PI * 1.5;
  ctx.strokeStyle = '#ff5a4e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(rl) * (r - 4), cy + Math.sin(rl) * (r - 4));
  ctx.lineTo(cx + Math.cos(rl) * (r - 12), cy + Math.sin(rl) * (r - 12));
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(G.speed) + '', cx, cy + 5);
  instrumentLabel(ctx, cx, cy + r + 14, 'AIRSPEED · KT');
}

function dialFace(ctx, cx, cy, r) {
  ctx.fillStyle = '#0e2233';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5f7fa3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#9db8d4';
  ctx.lineWidth = 1;
  for (var i = 0; i < 12; i++) {
    var a = i * Math.PI / 6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
    ctx.lineTo(cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1));
    ctx.stroke();
  }
}

function needle(ctx, cx, cy, len, angle, color, w) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * len, cy + Math.sin(angle) * len);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawCompass(ctx, cx, cy, r) {
  dialFace(ctx, cx, cy, r);
  var hdg = ((G.heading % 360) + 360) % 360;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-hdg * Math.PI / 180);
  var pts = ['N', 'E', 'S', 'W'];
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (var i = 0; i < 4; i++) {
    var a = i * Math.PI / 2 - Math.PI / 2;
    ctx.fillText(pts[i], Math.cos(a) * (r - 12), Math.sin(a) * (r - 12) + 5);
  }
  ctx.restore();
  // Lubber line
  ctx.strokeStyle = '#ffe98a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r + 2);
  ctx.lineTo(cx, cy - r + 12);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(pad3(Math.round(hdg)), cx, cy + 5);
  instrumentLabel(ctx, cx, cy + r + 14, 'HEADING');
}

function drawFuelGauge(ctx, x, y, w, h) {
  gaugeBox(ctx, x, y, w, h, 'FUEL', G.fuel, '#37e08a', '#ff5a4e', 25);
  gaugeValue(ctx, x, y, w, Math.round(G.fuel) + '%');
}

function drawThrottleGauge(ctx, x, y, w, h) {
  gaugeBox(ctx, x, y, w, h, 'THROTTLE', G.throttle * 100, '#7fd8ff', '#7fd8ff', 0);
  gaugeValue(ctx, x, y, w, Math.round(G.throttle * 100) + '%');
}

function drawDamageGauge(ctx, x, y, w, h) {
  gaugeBox(ctx, x, y, w, h, 'DAMAGE', G.damage, '#ffb52e', '#ff5a4e', 70);
  gaugeValue(ctx, x, y, w, Math.round(G.damage) + '%');
}

function gaugeValue(ctx, x, y, w, text) {
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 8, y + 14);
  ctx.textAlign = 'left';
}

function gaugeBox(ctx, x, y, w, h, label, pct, color, warnColor, warnAt) {
  ctx.fillStyle = '#0e2233';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#5f7fa3';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#9db8d4';
  ctx.font = 'bold 10px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + 14);
  var barY = y + 22, barH = h - 34;
  ctx.fillStyle = '#16283a';
  ctx.fillRect(x + 8, barY, w - 16, barH);
  var frac = Math.max(0, Math.min(1, pct / 100));
  ctx.fillStyle = (warnAt && pct <= warnAt) || (label === 'DAMAGE' && pct >= warnAt) ? warnColor : color;
  ctx.fillRect(x + 8, barY + barH * (1 - frac), w - 16, barH * frac);
  // Lit segments
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (var i = 1; i < 5; i++) {
    ctx.fillRect(x + 8, barY + barH * i / 5 - 1, w - 16, 2);
  }
}

function drawFlashMessage(ctx, W, H) {
  if (!G.flash || G.flashT <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, G.flashT / 0.6);
  ctx.font = 'bold 34px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 6;
  ctx.strokeText(G.flash, W / 2, 170);
  ctx.fillStyle = G.flashColor || '#ffffff';
  ctx.fillText(G.flash, W / 2, 170);
  ctx.restore();
}

function drawWarnings(ctx, W, H) {
  var warns = [];
  if (G.fuel < 25 && G.mode === 'fly') warns.push('LOW FUEL — ' + Math.round(G.fuel) + '%');
  if (G.damage >= 70 && G.mode === 'fly') warns.push('HEAVY DAMAGE — LAND NOW');
  if (G.altitude < 250 && G.mode === 'fly' && G.mission !== 'landing') warns.push('PULL UP — TERRAIN');
  if (G.windGust > 0.55 && G.mode === 'fly') warns.push('WIND GUST ' + Math.round(G.windGust * 40) + ' KT');
  if (!warns.length) return;
  ctx.save();
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.textAlign = 'center';
  var blink = Math.floor(G.now * 3) % 2 === 0;
  ctx.fillStyle = blink ? '#ff5a4e' : '#ffb52e';
  for (var i = 0; i < warns.length; i++) {
    ctx.fillText('⚠ ' + warns[i], W / 2, 210 + i * 26);
  }
  ctx.restore();
}
