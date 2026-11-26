/* Cloudrunner screens: title menu with three mission cards, pause overlay,
   and mission-complete / crash / landed result screens. Drawn on the canvas. */

function menuCardRects() {
  return [
    { x: 140, y: 380, w: 320, h: 190, mission: 'rings' },
    { x: 480, y: 380, w: 320, h: 190, mission: 'canyon' },
    { x: 820, y: 380, w: 320, h: 190, mission: 'landing' }
  ];
}

function drawMenu(ctx, W, H) {
  // Dim the flying backdrop so the title reads.
  ctx.fillStyle = 'rgba(8, 20, 36, 0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe98a';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillText('A VALLEY FLIGHT GAME  ·  THREE SORTIES  ·  ONE SKY', W / 2, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 92px Verdana, sans-serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 8;
  ctx.strokeText('CLOUDRUNNER', W / 2, 190);
  ctx.fillText('CLOUDRUNNER', W / 2, 190);
  ctx.fillStyle = '#7fd8ff';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText('Fly the valley. Thread the rings. Bring her home.', W / 2, 228);
  // Mission cards
  var cards = menuCardRects();
  var names = ['1 · RING RUN', '2 · CANYON GATES', '3 · RUNWAY LANDING'];
  var descs = [
    'Fly through all 8 rings\nover the green valley.\nSmooth throttle wins.',
    'Eight low gates through\nthe canyon walls.\nStay low. Stay alive.',
    'Line up on Runway 27\nand land before the\nfuel runs out.'
  ];
  var kinds = ['rings', 'canyon', 'landing'];
  for (var i = 0; i < cards.length; i++) {
    var c = cards[i];
    var sel = (G.selectedMission || 'rings') === kinds[i];
    ctx.fillStyle = sel ? 'rgba(55,224,138,0.28)' : 'rgba(8, 20, 36, 0.78)';
    ctx.strokeStyle = sel ? '#37e08a' : '#5f7fa3';
    ctx.lineWidth = sel ? 3 : 2;
    roundRect(ctx, c.x, c.y, c.w, c.h, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = sel ? '#37e08a' : '#ffffff';
    ctx.font = 'bold 20px Verdana, sans-serif';
    ctx.fillText(names[i], c.x + c.w / 2, c.y + 38);
    ctx.fillStyle = '#dfe6ee';
    ctx.font = '14px Verdana, sans-serif';
    var lines = descs[i].split('\n');
    for (var l = 0; l < lines.length; l++) {
      ctx.fillText(lines[l], c.x + c.w / 2, c.y + 74 + l * 22);
    }
    var best = loadBest(kinds[i]);
    ctx.fillStyle = '#ffe98a';
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText(best > 0 ? 'BEST  ' + best + ' PTS' : 'NOT FLOWN YET', c.x + c.w / 2, c.y + c.h - 18);
  }
  // Controls
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillText('CLICK A MISSION  ·  OR PRESS 1 / 2 / 3  ·  ENTER TO FLY', W / 2, 620);
  ctx.fillStyle = '#9db8d4';
  ctx.font = '14px Verdana, sans-serif';
  ctx.fillText('← → / A D  bank & turn      ↑ ↓ / W S  climb & descend      SHIFT throttle up      CTRL throttle down', W / 2, 652);
  ctx.fillText('SPACE airbrake      G landing gear      P pause      M mute      MOUSE DRAG steers too', W / 2, 678);
  ctx.fillStyle = '#5f7fa3';
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillText('Fuel burns with throttle. Ring edges and canyon rock cost damage. Landings need gear down and under 175 kt.', W / 2, 712);
  ctx.fillText('Cloudrunner — an original game. No network, no downloads, just sky.', W / 2, 736);
}

function drawPause(ctx, W, H) {
  ctx.fillStyle = 'rgba(8, 20, 36, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px Verdana, sans-serif';
  ctx.fillText('PAUSED', W / 2, 260);
  ctx.fillStyle = '#ffe98a';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText(missionName() + '  ·  SCORE ' + G.score + '  ·  FUEL ' + Math.round(G.fuel) + '%', W / 2, 306);
  drawButton(ctx, 440, 470, 400, 60, 'RESUME  (P)');
  drawButton(ctx, 440, 546, 400, 60, 'QUIT TO MENU');
  ctx.fillStyle = '#9db8d4';
  ctx.font = '14px Verdana, sans-serif';
  ctx.fillText('← → / A D bank · ↑ ↓ / W S pitch · SHIFT throttle · SPACE airbrake · G gear · M mute', W / 2, 660);
}

function drawResult(ctx, W, H) {
  var won = G.mode === 'complete';
  ctx.fillStyle = won ? 'rgba(10, 40, 24, 0.72)' : 'rgba(40, 10, 10, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#37e08a' : '#ff5a4e';
  ctx.font = 'bold 58px Verdana, sans-serif';
  ctx.fillText(won ? 'MISSION COMPLETE' : 'SORTIE OVER', W / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText(G.endReason, W / 2, 268);
  ctx.fillStyle = '#ffe98a';
  ctx.font = 'bold 34px Verdana, sans-serif';
  ctx.fillText('SCORE  ' + G.score, W / 2, 330);
  ctx.fillStyle = '#dfe6ee';
  ctx.font = '16px Verdana, sans-serif';
  var stats = 'TIME ' + formatTime(G.elapsed) + '   ·   FUEL LEFT ' + Math.round(G.fuel) + '%   ·   DAMAGE ' + Math.round(G.damage) + '%';
  if (G.mission !== 'landing') stats += '   ·   RINGS ' + G.ringsHit + ' / ' + G.rings.length;
  ctx.fillText(stats, W / 2, 372);
  if (G.score >= G.best && G.score > 0) {
    ctx.fillStyle = '#37e08a';
    ctx.font = 'bold 20px Verdana, sans-serif';
    ctx.fillText('★ NEW BEST FOR ' + missionName() + ' ★', W / 2, 412);
  } else {
    ctx.fillStyle = '#9db8d4';
    ctx.font = '16px Verdana, sans-serif';
    ctx.fillText('BEST FOR ' + missionName() + ':  ' + G.best + ' PTS', W / 2, 412);
  }
  ctx.fillStyle = '#9db8d4';
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillText(won
    ? 'Clean flying. The valley remembers pilots like you.'
    : 'The valley is patient. Fly it again — throttle discipline wins.', W / 2, 470);
  drawButton(ctx, 440, 560, 400, 60, 'FLY AGAIN  (ENTER)');
  drawButton(ctx, 440, 636, 400, 60, 'CHANGE MISSION');
}

function drawButton(ctx, x, y, w, h, label) {
  ctx.fillStyle = 'rgba(55,224,138,0.16)';
  ctx.strokeStyle = '#37e08a';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
