/* Sound Arsenal · native audio, with a local waveform for uploaded previews. */
(() => {
  'use strict';

  const clock = seconds => {
    if (!Number.isFinite(seconds) || seconds < 0) return '–:––';
    const whole = Math.floor(seconds);
    return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
  };

  // Summarize the real signal in constant space. Silence stays close to zero.
  function envelope(buffer) {
    const bins = new Float32Array(512);
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      const samples = buffer.getChannelData(channel);
      for (let i = 0; i < bins.length; i++) {
        const start = Math.floor(i * samples.length / bins.length);
        const end = Math.floor((i + 1) * samples.length / bins.length);
        let power = 0;
        for (let j = start; j < end; j++) power += samples[j] * samples[j];
        bins[i] += power / Math.max(1, end - start);
      }
    }
    const peak = Math.max(0.000001, ...bins);
    return bins.map(value => Math.sqrt(value / peak));
  }

  // Decoding is optional. Keep the seek bar available on slow connections,
  // large files, cross-origin sources and browsers without OfflineAudioContext.
  async function waveform(audio) {
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!Offline || navigator.connection?.saveData || audio.duration > 240) return null;
    const src = new URL(audio.currentSrc || audio.src, location.href);
    if (src.protocol !== 'blob:' && src.origin !== location.origin) return null;
    const response = await fetch(src.href, {mode:'same-origin', cache:'force-cache'});
    if (!response.ok) return null;
    const max = 10 * 1024 * 1024;
    if (Number(response.headers.get('content-length')) > max) {
      await response.body?.cancel();
      return null;
    }
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > max) return null;
    const offline = new Offline(1, 1, 16000);
    const buffer = await new Promise((resolve, reject) => {
      offline.decodeAudioData(bytes, resolve, reject);
    });
    return envelope(buffer);
  }

  function connectPlayer(audio, title) {
    const template = document.getElementById('pack-preview');
    if (!template?.content || typeof audio.play !== 'function') return;
    const ui = template.content.firstElementChild.cloneNode(true);
    const find = selector => ui.querySelector(selector);
    const play = find('.pp-play');
    const mute = find('.pp-mute');
    const seek = find('input');
    const track = find('.pp-track');
    const current = find('.pp-now');
    const total = find('.pp-total');
    const message = find('.pp-message');
    const canvas = find('canvas');
    const ctx = canvas.getContext('2d');
    let requested = false;
    let samples = null;
    let bars = [];
    let fraction = 0;
    let accent = '#53f5d4';
    let rest = '#607974';
    let lastBar = -1;
    let visible = false;

    const name = title || 'Sample pack';
    ui.setAttribute('aria-label', name + ' audio preview');
    seek.setAttribute('aria-label', 'Seek in ' + name);
    const label = (button, action) => {
      button.setAttribute('aria-label', action + ' ' + name + ' preview');
      button.title = action;
    };

    function paint() {
      if (!ctx || !bars.length) return;
      const cursor = Math.round(bars.length * fraction);
      if (cursor === lastBar) return;
      lastBar = cursor;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const pitch = canvas.width / bars.length;
      const width = Math.max(1, Math.round(pitch * 0.58));
      for (let i = 0; i < bars.length; i++) {
        const height = bars[i];
        ctx.fillStyle = i < cursor ? accent : rest;
        ctx.fillRect(Math.round((i + 0.5) * pitch - width / 2),
                     Math.round((canvas.height - height) / 2), width, height);
      }
    }

    function resize() {
      if (!ctx || !samples || !track.clientWidth || !track.clientHeight) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.round(track.clientWidth * dpr);
      canvas.height = Math.round(track.clientHeight * dpr);
      const css = getComputedStyle(ui);
      accent = css.getPropertyValue('--pp-color').trim() || accent;
      rest = css.getPropertyValue('--pp-rest').trim() || rest;
      const count = Math.max(1, Math.min(samples.length, Math.floor(track.clientWidth / 4)));
      const levels = Array.from({length:count}, (_, i) => {
        const start = Math.floor(samples.length * i / count);
        const end = Math.floor(samples.length * (i + 1) / count);
        let sum = 0;
        for (let j = start; j < end; j++) sum += samples[j];
        return sum / (end - start);
      });
      // Use more of the available height for densely mastered bass previews.
      const sorted = levels.slice().sort((a,b) => a-b);
      const loud = Math.max(.001, sorted[Math.floor(count * .99)]);
      const median = sorted[Math.floor(count / 2)];
      const contrast = Math.min(5, Math.max(1, 1 + (median / loud - .60) * 13));
      bars = levels.map(level => {
        const amplitude = Math.min(1, level / loud) ** contrast;
        return Math.max(2, Math.round(dpr * 2 + amplitude * canvas.height * 0.77));
      });
      lastBar = -1;
      paint();
      track.classList.add('has-wave');
    }

    const hasDuration = () => Number.isFinite(audio.duration) && audio.duration > 0;
    function syncTime() {
      const t = audio.currentTime || 0;
      const ready = hasDuration();
      fraction = ready ? Math.min(1, Math.max(0, t / audio.duration)) : 0;
      current.textContent = clock(t);
      total.textContent = ready ? clock(audio.duration) : '–:––';
      seek.disabled = !ready || !!audio.error;
      if (ready) {
        seek.max = String(audio.duration);
        seek.value = String(t);
        seek.setAttribute('aria-valuetext', clock(t) + ' of ' + clock(audio.duration));
      }
      track.style.setProperty('--pp-pct', (fraction * 100).toFixed(3) + '%');
      track.classList.toggle('at-start', fraction === 0);
      paint();
    }

    function metadata() {
      syncTime();
      if (!requested && ctx && visible && hasDuration()) {
        requested = true;
        waveform(audio).then(data => {
          if (!data || !ui.isConnected) return;
          samples = data;
          resize();
        }).catch(() => { /* HTML audio and the plain timeline still work. */ });
      }
    }
    function activate() {
      if (visible) return;
      visible = true;
      audio.preload = 'metadata';
      metadata();
    }
    function syncState() {
      const playing = !audio.paused && !audio.ended && !audio.error;
      play.classList.toggle('is-playing', playing);
      label(play, playing ? 'Pause' : (audio.error ? 'Retry' : 'Play'));
      mute.setAttribute('aria-pressed', String(audio.muted));
      label(mute, audio.muted ? 'Unmute' : 'Mute');
    }
    function fail() {
      syncState();
      syncTime();
      message.textContent = 'Preview unavailable. Press play to retry.';
    }
    function chooseTime(value) {
      if (!hasDuration() || audio.error) return;
      audio.currentTime = Math.max(0, Math.min(audio.duration, value));
      syncTime();
    }
    seek.addEventListener('input', () => chooseTime(Number(seek.value)));
    seek.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        chooseTime(audio.currentTime + (event.key === 'ArrowLeft' ? -5 : 5));
      }
    });
    mute.addEventListener('click', () => {
      audio.muted = !audio.muted;
      syncState();
    });
    play.addEventListener('click', async () => {
      if (!audio.paused && !audio.error && !audio.ended) {
        audio.pause();
        return;
      }
      message.textContent = '';
      activate();
      if (audio.error) {
        requested = false;
        audio.load();
      }
      if (audio.ended) chooseTime(0);
      // Keep play() inside the tap handler, including on mobile Safari.
      try { await audio.play(); }
      catch (error) { if (error.name !== 'AbortError') fail(); }
    });
    audio.addEventListener('play', () => {
      if (audio.paused) return;
      document.querySelectorAll('#pack-grid audio').forEach(other => {
        if (other !== audio && !other.paused) other.pause();
      });
      document.querySelectorAll('#pack-grid details.pp-alternate[open]').forEach(panel => {
        panel.open = false;
      });
      activate();
      syncState();
    });
    audio.addEventListener('playing', () => {
      message.textContent = '';
      syncState();
    });
    audio.addEventListener('error', fail);
    for (const event of ['loadedmetadata', 'durationchange']) audio.addEventListener(event, metadata);
    for (const event of ['timeupdate', 'seeked']) audio.addEventListener(event, syncTime);
    for (const event of ['pause', 'volumechange', 'ended']) audio.addEventListener(event, () => {
      syncState();
      syncTime();
    });

    syncTime();
    syncState();
    audio.after(ui);
    audio.hidden = true;
    audio.controls = false;
    if (window.ResizeObserver) new ResizeObserver(resize).observe(track);
    else window.addEventListener('resize', resize);
    if (window.IntersectionObserver) {
      const watcher = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          watcher.disconnect();
          activate();
        }
      }, {rootMargin:'180px 0px'});
      watcher.observe(ui);
    } else activate();
  }

  window.BCRPackPlayer = connectPlayer;
})();
