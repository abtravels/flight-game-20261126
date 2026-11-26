/* Cloudrunner sound: WebAudio synthesis only — engine hum tied to throttle,
   ring chime, wind, landing fanfare and crash thud. No audio files. */

var AC = null;      // AudioContext, created on first user gesture
var engineOsc = null, engineOsc2 = null, engineGain = null, windGain = null;
var muted = false;

function ensureAudio() {
  if (AC) {
    if (AC.state === 'suspended') AC.resume();
    return;
  }
  try {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    AC = new Ctx();
    // Engine: two detuned sawtooth oscillators through a low-pass filter.
    engineOsc = AC.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 55;
    engineOsc2 = AC.createOscillator();
    engineOsc2.type = 'sawtooth';
    engineOsc2.frequency.value = 82;
    var filt = AC.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 420;
    engineGain = AC.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(filt);
    engineOsc2.connect(filt);
    filt.connect(engineGain);
    engineGain.connect(AC.destination);
    engineOsc.start();
    engineOsc2.start();
    // Wind: looped noise buffer through a band-pass filter.
    var len = AC.sampleRate * 2;
    var buf = AC.createBuffer(1, len, AC.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var noise = AC.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    var bp = AC.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 700;
    bp.Q.value = 0.6;
    windGain = AC.createGain();
    windGain.gain.value = 0;
    noise.connect(bp);
    bp.connect(windGain);
    windGain.connect(AC.destination);
    noise.start();
  } catch (e) { AC = null; }
}

function updateEngineSound() {
  if (!AC || muted) return;
  var t = G.throttle || 0;
  var flying = G.mode === 'fly' || G.mode === 'menu' || G.shot;
  try {
    engineGain.gain.setTargetAtTime(flying ? 0.02 + t * 0.05 : 0, AC.currentTime, 0.2);
    engineOsc.frequency.setTargetAtTime(48 + t * 70 + G.speed * 0.08, AC.currentTime, 0.15);
    engineOsc2.frequency.setTargetAtTime(72 + t * 105 + G.speed * 0.12, AC.currentTime, 0.15);
    windGain.gain.setTargetAtTime(flying ? Math.min(0.05, G.speed * 0.00012 + G.windGust * 0.02) : 0, AC.currentTime, 0.3);
  } catch (e) {}
}

function tone(freq, dur, type, vol, when) {
  if (!AC || muted) return;
  try {
    var o = AC.createOscillator();
    var g = AC.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    var t0 = AC.currentTime + (when || 0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol || 0.18, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g);
    g.connect(AC.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  } catch (e) {}
}

function playChime() {
  ensureAudio();
  tone(880, 0.35, 'sine', 0.22);
  tone(1318, 0.5, 'sine', 0.18, 0.09);
}

function playThud() {
  ensureAudio();
  tone(90, 0.4, 'triangle', 0.3);
  tone(55, 0.5, 'sine', 0.28, 0.02);
}

function playCrash() {
  ensureAudio();
  tone(70, 0.9, 'sawtooth', 0.25);
  tone(45, 1.2, 'sine', 0.3, 0.1);
  if (AC && !muted) {
    try {
      var len = AC.sampleRate * 0.5;
      var buf = AC.createBuffer(1, len, AC.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = AC.createBufferSource();
      src.buffer = buf;
      var g = AC.createGain();
      g.gain.value = 0.35;
      src.connect(g);
      g.connect(AC.destination);
      src.start();
    } catch (e) {}
  }
}

function playFanfareNote() {
  tone(660, 0.18, 'triangle', 0.15);
}

function playFanfare() {
  ensureAudio();
  var notes = [523, 659, 784, 1046];
  for (var i = 0; i < notes.length; i++) tone(notes[i], 0.45, 'triangle', 0.2, i * 0.16);
}

function toggleMute() {
  muted = !muted;
  if (AC && engineGain) {
    try { engineGain.gain.value = muted ? 0 : 0.05; if (windGain) windGain.gain.value = 0; } catch (e) {}
  }
  return muted;
}
