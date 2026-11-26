/* Cloudrunner input: keyboard primary (arrows / WASD, Shift throttle, Ctrl
   throttle down, Space airbrake, G gear, P pause, M mute) plus mouse drag to
   steer. Input is read once per frame by readFlightInput(). */

var keys = {};
var drag = { active: false, x: 0, y: 0, dx: 0, dy: 0 };

function setupInput(canvas) {
  window.addEventListener('keydown', function (e) {
    if (e.key === ' ' || e.key.indexOf('Arrow') === 0) e.preventDefault();
    keys[e.key.toLowerCase()] = true;
    keys[e.code] = true;
    if (e.key === 'p' || e.key === 'P') togglePause();
    if (e.key === 'm' || e.key === 'M') {
      var m = toggleMute();
      flashMessage(m ? 'SOUND OFF' : 'SOUND ON', '#9db8d4');
    }
    if ((e.key === 'g' || e.key === 'G') && G.mode === 'fly') {
      G.gearDown = !G.gearDown;
      flashMessage(G.gearDown ? 'GEAR DOWN' : 'GEAR UP', '#ffe98a');
    }
    if ((e.key === 'Enter' || e.key === ' ') && (G.mode === 'menu' || G.mode === 'over' || G.mode === 'complete')) {
      if (G.mode === 'menu') startMission(G.selectedMission || 'rings');
      else startMission(G.mission);
    }
    if (G.mode === 'menu') {
      if (e.key === '1') startMission('rings');
      if (e.key === '2') startMission('canyon');
      if (e.key === '3') startMission('landing');
      if (e.key === 'ArrowUp' || e.key === 'w') cycleMission(-1);
      if (e.key === 'ArrowDown' || e.key === 's') cycleMission(1);
    }
    if (e.key === 'Escape' && G.mode === 'fly') togglePause();
  });
  window.addEventListener('keyup', function (e) {
    keys[e.key.toLowerCase()] = false;
    keys[e.code] = false;
  });
  canvas.addEventListener('mousedown', function (e) {
    ensureAudio();
    drag.active = true;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.dx = 0;
    drag.dy = 0;
    handleCanvasClick(e);
  });
  window.addEventListener('mousemove', function (e) {
    if (!drag.active) return;
    drag.dx = e.clientX - drag.x;
    drag.dy = e.clientY - drag.y;
  });
  window.addEventListener('mouseup', function () {
    drag.active = false;
    drag.dx = 0;
    drag.dy = 0;
  });
  canvas.addEventListener('touchstart', function (e) {
    ensureAudio();
    var t = e.touches[0];
    drag.active = true;
    drag.x = t.clientX;
    drag.y = t.clientY;
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchmove', function (e) {
    var t = e.touches[0];
    drag.dx = t.clientX - drag.x;
    drag.dy = t.clientY - drag.y;
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchend', function () {
    drag.active = false;
    drag.dx = 0;
    drag.dy = 0;
  });
}

function cycleMission(dir) {
  var order = ['rings', 'canyon', 'landing'];
  var i = order.indexOf(G.selectedMission || 'rings');
  i = (i + dir + order.length) % order.length;
  G.selectedMission = order[i];
}

function togglePause() {
  if (G.mode === 'fly') {
    G.mode = 'pause';
  } else if (G.mode === 'pause') {
    G.mode = 'fly';
  }
}

function readFlightInput() {
  // Attract / screenshot staging drives the aircraft itself.
  if (G.autofly && G._auto) return { roll: G._auto.roll, pitch: G._auto.pitch, throttle: 0, brake: false };
  var left = keys['arrowleft'] || keys['a'];
  var right = keys['arrowright'] || keys['d'];
  var up = keys['arrowup'] || keys['w'];
  var down = keys['arrowdown'] || keys['s'];
  var roll = (right ? 1 : 0) - (left ? 1 : 0);
  var pitch = (up ? -1 : 0) + (down ? 1 : 0); // up = climb (negative pitch value)
  if (drag.active) {
    roll += Math.max(-1, Math.min(1, drag.dx / 160));
    pitch += Math.max(-1, Math.min(1, drag.dy / 160));
  }
  var throttle = 0;
  if (keys['shift']) throttle += 1;
  if (keys['control']) throttle -= 1;
  return {
    roll: Math.max(-1, Math.min(1, roll)),
    pitch: Math.max(-1, Math.min(1, pitch)),
    throttle: throttle,
    brake: !!keys[' ']
  };
}

function handleCanvasClick(e) {
  // Clickable mission cards on the menu, and buttons on result screens.
  var rect = e.target.getBoundingClientRect();
  var sx = (e.clientX - rect.left) * (1280 / rect.width);
  var sy = (e.clientY - rect.top) * (800 / rect.height);
  if (G.mode === 'menu') {
    var cards = menuCardRects();
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (sx >= c.x && sx <= c.x + c.w && sy >= c.y && sy <= c.y + c.h) {
        startMission(c.mission);
        return;
      }
    }
  } else if (G.mode === 'over' || G.mode === 'complete') {
    if (sx >= 440 && sx <= 840 && sy >= 560 && sy <= 620) startMission(G.mission);
    if (sx >= 440 && sx <= 840 && sy >= 636 && sy <= 696) backToMenu();
  } else if (G.mode === 'pause') {
    if (sx >= 440 && sx <= 840 && sy >= 470 && sy <= 530) togglePause();
    if (sx >= 440 && sx <= 840 && sy >= 546 && sy <= 606) backToMenu();
  }
}

function backToMenu() {
  G.mode = 'menu';
  G.attract = true;
  G.autofly = true;
  stageAttract();
}
