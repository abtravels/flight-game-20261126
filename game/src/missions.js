/* Cloudrunner missions: three sorties with different goals, plus the flight
   model — throttle, pitch, roll, wind gusts, fuel burn and damage. */

var MISSIONS = {
  rings: {
    name: 'RING RUN',
    tag: 'Fly through all 8 rings over the valley',
    fuel: 100,
    startAlt: 1500,
    startSpeed: 210
  },
  canyon: {
    name: 'CANYON GATES',
    tag: 'Thread 8 low gates through the canyon — stay low, stay alive',
    fuel: 100,
    startAlt: 380,
    startSpeed: 230
  },
  landing: {
    name: 'RUNWAY LANDING',
    tag: 'Line up on Runway 27 and land before the fuel runs out',
    fuel: 100,
    startAlt: 1200,
    startSpeed: 190
  }
};

function missionName() {
  return MISSIONS[G.mission].name;
}

function missionObjective() {
  if (G.mode === 'complete') return 'MISSION COMPLETE — ' + G.score + ' PTS';
  if (G.mode === 'over') return 'SORTIE OVER — ' + G.endReason;
  if (G.mission === 'landing') {
    var d = Math.max(0, Math.round(G.runwayZ - G.distance));
    return 'LAND ON RUNWAY 27  ·  ' + d + ' m TO THRESHOLD  ·  GEAR ' + (G.gearDown ? 'DOWN (G)' : 'UP — PRESS G');
  }
  return 'RINGS ' + G.ringsHit + ' / ' + G.rings.length + '  ·  NEXT: ' + Math.max(0, Math.round(nextRingDistance())) + ' m';
}

function nextRingDistance() {
  var n = nextRing();
  return n ? n.z - G.distance : 0;
}

function startMission(kind) {
  G.mission = kind;
  var m = MISSIONS[kind];
  G.mode = 'fly';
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
  G.fuel = m.fuel;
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
  G.autofly = false;
  flashMessage(m.name + ' — GO!', '#37e08a');
  playFanfareNote();
}

function flashMessage(text, color) {
  G.flash = text;
  G.flashColor = color || '#ffffff';
  G.flashT = 2.2;
}

function updateFlight(dt) {
  // --- Controls: roll steers, pitch climbs/descends ---
  var input = readFlightInput();
  var rollTarget = input.roll * 0.85;
  G.roll += (rollTarget - G.roll) * Math.min(1, dt * 4);
  var pitchTarget = input.pitch * 0.5;
  G.pitch += (pitchTarget - G.pitch) * Math.min(1, dt * 3.5);

  // Throttle
  G.throttle = Math.max(0, Math.min(1, G.throttle + input.throttle * dt * 0.45));
  if (input.brake) G.throttle = Math.max(0.15, G.throttle - dt * 0.8);

  // --- Wind gusts: slow sine swell with a gusty edge ---
  var t = G.elapsed;
  G.windGust = Math.max(0, Math.sin(t * 0.35) * 0.6 + Math.sin(t * 1.13 + 2) * 0.35);
  var gustPush = G.windGust * Math.sin(t * 2.1) * 26;

  // --- Speed: throttle pulls toward its target, drag and pitch bleed it ---
  var targetSpeed = 60 + G.throttle * 300 - Math.max(0, G.pitch) * 160;
  if (input.brake) targetSpeed = 90;
  G.speed += (targetSpeed - G.speed) * Math.min(1, dt * 0.55);
  if (G.speed < 55) G.speed = 55;

  // --- Heading: bank turns the aircraft ---
  G.heading += G.roll * G.speed * 0.028 * dt;
  G.heading = ((G.heading + 180) % 360 + 360) % 360 - 180;

  // --- Altitude: pitch sets vertical speed; low speed sinks ---
  var climb = -G.pitch * G.speed * 0.55;
  if (G.speed < 110) climb -= (110 - G.speed) * 1.6;
  G.vspeed = climb * 3.2;
  G.altitude += climb * dt;
  G.altitude = Math.max(0, Math.min(9000, G.altitude));

  // --- Position: forward along the course, lateral from heading ---
  var forward = G.speed * 0.514 * dt; // knots -> m/s
  G.distance += forward;
  G.lateral += Math.sin(G.heading * Math.PI / 180) * forward + gustPush * dt;
  G.lateral = Math.max(-900, Math.min(900, G.lateral));

  // --- Fuel burn: throttle and speed cost fuel; landing mission is tight ---
  var burn = (0.22 + G.throttle * 0.85) * dt;
  if (G.mission === 'landing') burn *= 1.25;
  G.fuel = Math.max(0, G.fuel - burn);
  if (G.fuel <= 0) {
    G.throttle = Math.max(0, G.throttle - dt);
    if (G.speed < 80 && G.altitude < 60) endSortie('OUT OF FUEL — DITCHED IN THE VALLEY');
  }

  // --- Canyon walls: straying wide at low altitude scrapes rock ---
  if (G.mission === 'canyon' && Math.abs(G.lateral) > 430 && G.altitude < 900) {
    G.damage = Math.min(100, G.damage + 22 * dt);
    if (Math.floor(G.elapsed * 2) !== Math.floor((G.elapsed - dt) * 2)) {
      flashMessage('ROCK STRIKE! DAMAGE RISING', '#ff5a4e');
      playThud();
    }
  }

  // --- Terrain: hitting the ground is a crash (unless landing on the runway) ---
  if (G.altitude <= 0) {
    if (G.attract) {
      // Attract mode never crashes: bounce back up and keep flying.
      G.altitude = 260;
      G.pitch = -0.2;
    } else if (G.mission === 'landing' && Math.abs(G.lateral - G.runwayX) < 60 &&
        G.distance >= G.runwayZ - 100 && G.distance <= G.runwayZ + 950 &&
        G.speed < 175 && G.gearDown) {
      landSuccess();
    } else if (G.mission === 'landing' && Math.abs(G.lateral - G.runwayX) < 90 &&
        G.distance >= G.runwayZ - 100 && G.distance <= G.runwayZ + 950 &&
        G.speed < 175 && !G.gearDown) {
      endSortie('BELLY LANDING — GEAR WAS UP');
    } else if (G.mission === 'landing' && G.distance >= G.runwayZ - 100 &&
        G.distance <= G.runwayZ + 950 && Math.abs(G.lateral - G.runwayX) < 90) {
      endSortie('TOO FAST FOR RUNWAY 27 — OVERRAN');
    } else {
      endSortie('TERRAIN IMPACT — CRASHED IN THE VALLEY');
    }
  }

  // --- Damage: at 100% the aircraft comes apart ---
  if (G.damage >= 100) endSortie('AIRCRAFT BROKE APART — TOO MUCH DAMAGE');

  // --- Rings / gates ---
  if (G.mission === 'rings' || G.mission === 'canyon') checkRingPassing();

  // --- Landing mission: running out of runway past the strip ---
  if (G.mission === 'landing' && G.distance > G.runwayZ + 1000 && G.altitude < 40) {
    endSortie('OVERSHOT RUNWAY 27');
  }

  // --- Score trickle: smooth, fast, on-course flying pays ---
  if (G.mode === 'fly') {
    G.score += Math.round(G.speed * dt * 0.06);
  }

  if (G.flashT > 0) G.flashT -= dt;
}

function landSuccess() {
  G.mode = 'complete';
  G.endReason = 'LANDED ON RUNWAY 27';
  var timeBonus = Math.max(0, 1500 - Math.round(G.elapsed * 8));
  var fuelBonus = Math.round(G.fuel * 10);
  G.score += timeBonus + fuelBonus;
  saveBest();
  playFanfare();
}

function completeMission() {
  G.mode = 'complete';
  G.endReason = 'ALL ' + G.rings.length + ' ' + (G.mission === 'canyon' ? 'GATES' : 'RINGS') + ' CLEARED';
  var timeBonus = Math.max(0, 2000 - Math.round(G.elapsed * 10));
  var fuelBonus = Math.round(G.fuel * 8);
  G.score += timeBonus + fuelBonus;
  saveBest();
  playFanfare();
}

function endSortie(reason) {
  if (G.mode !== 'fly') return;
  G.mode = 'over';
  G.endReason = reason;
  G.altitude = 0;
  saveBest();
  playCrash();
}

function saveBest() {
  try {
    var key = 'cloudrunner-best-' + G.mission;
    var prev = 0;
    try { prev = parseInt(window.localStorage.getItem(key) || '0', 10) || 0; } catch (e) { prev = 0; }
    if (G.score > prev) {
      try { window.localStorage.setItem(key, String(G.score)); } catch (e) {}
      G.best = G.score;
    } else {
      G.best = prev;
    }
  } catch (e) { G.best = G.score; }
}

function loadBest(kind) {
  try {
    return parseInt(window.localStorage.getItem('cloudrunner-best-' + kind) || '0', 10) || 0;
  } catch (e) { return 0; }
}

function autoFly(dt) {
  // Attract mode: steer gently toward the next ring or the runway centreline.
  var target = nextRing();
  var wantRoll = 0, wantPitch = 0;
  if (G.mission === 'landing') {
    var d = G.runwayZ - G.distance;
    wantRoll = Math.max(-0.5, Math.min(0.5, -G.lateral * 0.0012));
    var wantAlt = d > 2000 ? 1100 : Math.max(60, d * 0.28);
    wantPitch = Math.max(-0.45, Math.min(0.45, (G.altitude - wantAlt) * 0.0012));
    G.gearDown = d < 2600;
    G.throttle = 0.55;
  } else if (target) {
    wantRoll = Math.max(-0.5, Math.min(0.5, (target.x - G.lateral) * 0.0022));
    wantPitch = Math.max(-0.45, Math.min(0.45, (G.altitude - target.alt) * 0.0011));
    G.throttle = 0.72;
  }
  G.roll += (wantRoll - G.roll) * Math.min(1, dt * 2.2);
  G.pitch += (wantPitch - G.pitch) * Math.min(1, dt * 2.0);
  // Reuse the physics with a scripted input by temporarily overriding.
  G._auto = { roll: G.roll / 0.85, pitch: G.pitch / 0.5 };
}
