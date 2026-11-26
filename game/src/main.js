/* Cloudrunner main: game state, boot, the frame loop, rendering order and the
   ?shot= staging used for screenshots (real renders of the live game). */

// ---- Game state (single object; every module reads and writes G) ----
var G = {
  mode: 'menu',            // menu | fly | pause | over | complete
  mission: 'rings',
  selectedMission: 'rings',
  altitude: 1500,          // feet
  speed: 210,              // knots
  vspeed: 0,               // feet per minute
  heading: 0,              // degrees, 0 = north up the valley
  heading0: 0,
  pitch: 0,                // -1 climb .. +1 descend
  roll: 0,                 // -1 .. 1 bank
  lateral: 0,              // metres left/right of the valley centreline
  distance: 0,             // metres flown along the course
  throttle: 0.72,
  fuel: 100,
  damage: 0,
  score: 0,
  ringsHit: 0,
  rings: [],
  elapsed: 0,
  gearDown: false,
  windGust: 0,
  flash: '',
  flashColor: '#ffffff',
  flashT: 0,
  endReason: '',
  best: 0,
  horizonY: 330,
  timeOfDay: 0.3,
  runwayZ: 9000,
  runwayX: 0,
  now: 0,
  attract: true,           // menu backdrop flies itself
  autofly: true,
  _auto: null,
  shot: null               // cover | rings | landing | menu
};

var canvas, ctx;
var lastT = 0;

function boot() {
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  setupInput(canvas);
  var params = new URLSearchParams(window.location.search);
  G.shot = params.get('shot');
  if (G.shot) stageShot(G.shot);
  else stageAttract();
  G.best = loadBest(G.mission);
  window.addEventListener('resize', fitCanvas);
  fitCanvas();
  requestAnimationFrame(frame);
}

function fitCanvas() {
  // Canvas backing store stays 1280x800; CSS scales it (see style.css).
}

function stageAttract() {
  // Menu backdrop: a live flight that never ends, for the title screen.
  G.mission = G.selectedMission || 'rings';
  G.mode = 'menu';
  G.attract = true;
  G.autofly = true;
  resetFlightState('rings');
}

function resetFlightState(kind) {
  var m = MISSIONS[kind];
  G.altitude = m.startAlt;
  G.speed = m.startSpeed;
  G.throttle = 0.72;
  G.pitch = 0;
  G.roll = 0;
  G.heading = 0;
  G.heading0 = 0;
  G.lateral = 0;
  G.distance = 0;
  G.vspeed = 0;
  G.fuel = 100;
  G.damage = 0;
  G.score = 0;
  G.ringsHit = 0;
  G.elapsed = 0;
  G.gearDown = false;
  G.windGust = 0;
  G.flash = '';
  G.flashT = 0;
  G.endReason = '';
  G.rings = makeRingCourse(kind);
  G.runwayZ = kind === 'landing' ? 5200 : 9000;
  G.runwayX = 0;
}

function stageShot(kind) {
  // Deterministic staged scenes for screenshots. The game is live: the
  // attract pilot flies, terrain scrolls, rings approach, HUD is lit.
  G.attract = true;
  G.autofly = true;
  if (kind === 'menu') {
    stageAttract();
    return;
  }
  if (kind === 'cover') {
    G.mission = 'rings';
    G.mode = 'fly';
    resetFlightState('rings');
    // Mid-flight: two rings already behind, a bright ring and the runway ahead.
    G.distance = 900;
    G.altitude = 1480;
    G.speed = 248;
    G.score = 1240;
    G.elapsed = 34;
    G.fuel = 82;
    G.runwayZ = G.distance + 1200;
    G.rings[0].passed = true;
    G.ringsHit = 1;
    return;
  }
  if (kind === 'rings') {
    G.mission = 'rings';
    G.mode = 'fly';
    resetFlightState('rings');
    // A ring is right in front of the nose, big and glowing.
    G.distance = 700;
    G.rings[0].z = 1250;
    G.rings[0].x = 20;
    G.rings[0].alt = 1500;
    G.altitude = 1480;
    G.speed = 262;
    G.score = 860;
    G.elapsed = 22;
    G.fuel = 88;
    return;
  }
  if (kind === 'landing') {
    G.mission = 'landing';
    G.mode = 'fly';
    resetFlightState('landing');
    // Short final: low over the threshold, gear down, runway filling the view.
    G.distance = 4700;
    G.runwayZ = 5200;
    G.altitude = 320;
    G.speed = 158;
    G.throttle = 0.42;
    G.gearDown = true;
    G.score = 2100;
    G.elapsed = 61;
    G.fuel = 31;
    return;
  }
  stageAttract();
}

function frame(t) {
  requestAnimationFrame(frame);
  var dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
  lastT = t;
  G.now = t / 1000;
  update(dt);
  render();
  updateEngineSound();
}

function update(dt) {
  if (G.mode === 'pause') return;
  if (G.mode === 'menu') {
    // Backdrop flight: attract pilot, no scoring, no ending.
    G.elapsed += dt;
    autoFly(dt);
    updateFlight(dt);
    if (G.mode === 'complete' || G.mode === 'over') {
      // A backdrop flight never ends: restart the course and keep flying.
      var keep = G.mission;
      resetFlightState(keep);
      G.mode = 'menu';
    }
    G.score = 0;
    G.fuel = 100;
    G.damage = 0;
    if (G.flashT > 0) G.flashT -= dt;
    return;
  }
  if (G.mode === 'fly') {
    G.elapsed += dt;
    if (G.autofly) autoFly(dt);
    updateFlight(dt);
    // Staged screenshots keep flying forever: recycle the course.
    if (G.shot && (G.mode === 'complete' || G.mode === 'over')) {
      stageShot(G.shot);
    }
    return;
  }
  // over / complete: world idles, instruments stay lit.
  if (G.flashT > 0) G.flashT -= dt;
}

function render() {
  var W = 1280, H = 800;
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, W, H);
  drawTerrain(ctx, W, H);
  drawRings(ctx, W, H);
  drawPlaneShadow(ctx, W, H);
  if (G.mode !== 'menu') drawPlane(ctx, W, H);
  else drawPlane(ctx, W, H);
  if (G.mode === 'menu') {
    drawMenu(ctx, W, H);
  } else {
    drawHUD(ctx, W, H);
    if (G.mode === 'pause') drawPause(ctx, W, H);
    else if (G.mode === 'over' || G.mode === 'complete') drawResult(ctx, W, H);
  }
}

// Boot once the document is ready (scripts load at the end of body).
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
