const SoundFX = (() => {
  let ctx = null;

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playBounce() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  function playShoot() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.11);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  function playPop(index = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + index * 0.035;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    const baseFreq = 460 + index * 55;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.09);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  function playDrop() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.22);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  function playSquelch() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.07);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  return { playBounce, playShoot, playPop, playDrop, playSquelch };
})();

const BgMusic = (() => {
  const AUTHOR = "DJ_Vinograd";
  const TRACKS = [
    { title: "Беляк", url: "tracks/DJ_Vinograd - Беляк.mp3" },
    { title: "Разблюдовка", url: "tracks/DJ_Vinograd - Разблюдовка.mp3" },
    { title: "Синяя Бумажка", url: "tracks/DJ_Vinograd - Синяя Бумажка.mp3" },
    { title: "Склянка", url: "tracks/DJ_Vinograd - Склянка.mp3" },
    { title: "Фрукты", url: "tracks/DJ_Vinograd - Фрукты.mp3" }
  ];

  const MAX_VOL = 0.35;
  const FADE_MS = 950;

  let isOn = false;
  let isLooping = false;
  let currentIndex = 0;
  let activeAudio = null;
  let fadeTimer = null;
  let onStateChange = null;

  function createAudio(url) {
    const a = new Audio(url);
    a.preload = "auto";
    a.volume = 0;
    a.loop = isLooping;
    a.addEventListener("ended", () => {
      if (!isOn) return;
      if (isLooping) {
        a.currentTime = 0;
        a.play().catch(() => {});
      } else {
        nextTrack(true);
      }
    });
    return a;
  }

  function fadeVolume(audio, fromVol, toVol, duration, done) {
    if (!audio) {
      if (done) done();
      return;
    }
    const start = performance.now();
    function step(now) {
      const p = Math.min(1, (now - start) / duration);
      audio.volume = Math.max(0, Math.min(1, fromVol + (toVol - fromVol) * p));
      if (p < 1) {
        fadeTimer = requestAnimationFrame(step);
      } else if (done) {
        done();
      }
    }
    fadeTimer = requestAnimationFrame(step);
  }

  function startTrack(index, crossfade = true) {
    currentIndex = ((index % TRACKS.length) + TRACKS.length) % TRACKS.length;
    const track = TRACKS[currentIndex];

    if (fadeTimer) {
      cancelAnimationFrame(fadeTimer);
      fadeTimer = null;
    }

    const oldAudio = activeAudio;
    const nextAudio = createAudio(track.url);
    activeAudio = nextAudio;

    nextAudio.play().then(() => {
      const dur = crossfade && oldAudio ? FADE_MS : 450;
      fadeVolume(nextAudio, 0, MAX_VOL, dur);
    }).catch(() => {});

    if (oldAudio) {
      const dur = crossfade ? FADE_MS : 250;
      fadeVolume(oldAudio, oldAudio.volume, 0, dur, () => {
        oldAudio.pause();
        oldAudio.src = "";
      });
    }

    notifyChange();
  }

  function notifyChange() {
    if (typeof onStateChange === "function") {
      onStateChange({
        isOn,
        isLooping,
        title: TRACKS[currentIndex]?.title || "Трек",
        author: AUTHOR
      });
    }
  }

  async function toggle() {
    if (!isOn) {
      isOn = true;
      startTrack(currentIndex, false);
      notifyChange();
      return true;
    } else {
      isOn = false;
      const toStop = activeAudio;
      activeAudio = null;
      if (toStop) {
        fadeVolume(toStop, toStop.volume, 0, 350, () => {
          toStop.pause();
          toStop.src = "";
        });
      }
      notifyChange();
      return false;
    }
  }

  function nextTrack(autoAdvance = false) {
    if (!autoAdvance && !isOn) {
      isOn = true;
    }
    startTrack(currentIndex + 1, true);
  }

  function toggleLoop() {
    isLooping = !isLooping;
    if (activeAudio) {
      activeAudio.loop = isLooping;
    }
    notifyChange();
    return isLooping;
  }

  function setListener(fn) {
    onStateChange = fn;
    notifyChange();
  }

  return { toggle, nextTrack, toggleLoop, setListener };
})();
