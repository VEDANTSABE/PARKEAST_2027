/* ==========================================================================
   ParkEasy — 35s Vertical (9:16, 1080x1920) Motion Graphics & Sound Engine
   Original vector canvas graphics + procedural Web Audio beat/clicks/whooshes
   ========================================================================== */

(function (global) {
  "use strict";

  const W = 1080;
  const H = 1920;
  const DURATION = 35.0;

  const NAVY = "#070B14";
  const NAVY_ALT = "#0D1528";
  const INK = "#111315";
  const MUTED = "#4B5563";
  const WHITE = "#FFFFFF";
  const SURFACE = "#F8FAFC";
  const BORDER = "#E5E7EB";
  const GREEN = "#86EF8A";
  const GREEN_DARK = "#14532D";
  const RED = "#EF4444";

  /* ---------- Math & Easing Helpers ---------- */
  function clamp(v, a = 0, b = 1) {
    return Math.max(a, Math.min(b, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seg(t, t0, t1) {
    if (t1 <= t0) return t >= t1 ? 1 : 0;
    return clamp((t - t0) / (t1 - t0), 0, 1);
  }

  function easeOutCubic(x) {
    const t = clamp(x);
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutCubic(x) {
    const t = clamp(x);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutBack(x) {
    const t = clamp(x);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function hexToRgba(hex, alpha) {
    const h = hex.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /* ---------- Procedural Web Audio Engine (No Voiceover) ---------- */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.recordDest = null;
      this.noiseBuffer = null;
      this.muted = false;
      this.lastStep = -1;
      this.firedCues = new Set();
      this.bpm = 112;
    }

    init() {
      if (this.ctx) return;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.75;
      this.master.connect(this.ctx.destination);

      if (typeof this.ctx.createMediaStreamDestination === "function") {
        this.recordDest = this.ctx.createMediaStreamDestination();
        this.master.connect(this.recordDest);
      }

      // 1-second white noise buffer for filtered whooshes & hi-hats
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < sr; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    resume() {
      this.init();
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.75, this.ctx.currentTime, 0.03);
      }
    }

    resetCues(fromTime = 0) {
      this.firedCues.clear();
      const stepSec = 60 / this.bpm / 4;
      this.lastStep = Math.floor(fromTime / stepSec) - 1;
    }

    playKick(when, gainAmt = 0.45) {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(132, when);
      osc.frequency.exponentialRampToValueAtTime(42, when + 0.14);
      g.gain.setValueAtTime(gainAmt, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.24);
      osc.connect(g);
      g.connect(this.master);
      osc.start(when);
      osc.stop(when + 0.25);
    }

    playHat(when, gainAmt = 0.08, dur = 0.045) {
      if (!this.ctx || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(6500, when);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gainAmt, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + dur);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.master);
      src.start(when);
      src.stop(when + dur + 0.01);
    }

    playSnareSnap(when, gainAmt = 0.14) {
      if (!this.ctx || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1900, when);
      bp.Q.value = 1.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gainAmt, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.11);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(when);
      src.stop(when + 0.12);
    }

    playTone(when, freq, dur = 0.22, type = "triangle", gainAmt = 0.12, slideTo = null) {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, when);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, when + dur);
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(2800, when);
      g.gain.setValueAtTime(0.001, when);
      g.gain.linearRampToValueAtTime(gainAmt, when + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, when + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.master);
      osc.start(when);
      osc.stop(when + dur + 0.02);
    }

    playClick(when, pitch = 1150, gainAmt = 0.12) {
      if (!this.ctx) return;
      this.playTone(when, pitch, 0.045, "sine", gainAmt, pitch * 0.65);
    }

    playWhoosh(when, dur = 0.45, gainAmt = 0.18) {
      if (!this.ctx || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 1.5;
      bp.frequency.setValueAtTime(280, when);
      bp.frequency.exponentialRampToValueAtTime(2400, when + dur * 0.55);
      bp.frequency.exponentialRampToValueAtTime(420, when + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, when);
      g.gain.linearRampToValueAtTime(gainAmt, when + dur * 0.4);
      g.gain.exponentialRampToValueAtTime(0.001, when + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(when);
      src.stop(when + dur + 0.02);
    }

    playChord(when, freqs, dur = 1.1, gainAmt = 0.07) {
      freqs.forEach((f) => this.playTone(when, f, dur, "sine", gainAmt));
    }

    update(t) {
      if (!this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime + 0.02;

      // 112 BPM 16th-note beat engine that builds across the 35s arc
      const stepSec = 60 / this.bpm / 4;
      const currentStep = Math.floor(t / stepSec);

      if (currentStep > this.lastStep) {
        this.lastStep = currentStep;
        const stepInBar = currentStep % 16;
        const fadeOut = t > 33.2 ? clamp(1 - (t - 33.2) / 1.8, 0, 1) : 1;

        // 0-5s: subtle low sub pulse + soft clock tick
        if (t < 5) {
          if (stepInBar === 0) this.playKick(now, 0.25);
          if (stepInBar % 4 === 0) this.playHat(now, 0.035, 0.025);
        }
        // 5-9s: soft pulse + arpeggio build
        else if (t < 9) {
          if (stepInBar % 4 === 0) this.playKick(now, 0.3);
          if (stepInBar % 2 === 0) this.playHat(now, 0.045);
          const arp = [261.63, 311.13, 392.0, 466.16];
          if (stepInBar % 2 === 0) {
            this.playTone(now, arp[(currentStep / 2) % arp.length], 0.16, "triangle", 0.06);
          }
        }
        // 9-12s: swell & warm green-ring drop
        else if (t < 12) {
          if (stepInBar % 4 === 0) this.playKick(now, 0.36);
          if (stepInBar === 4 || stepInBar === 12) this.playSnareSnap(now, 0.09);
          this.playHat(now, stepInBar % 2 === 0 ? 0.065 : 0.03);
        }
        // 12-31s: crisp soft electronic groove
        else if (t < 31) {
          if (stepInBar === 0 || stepInBar === 6 || stepInBar === 8 || stepInBar === 14) {
            this.playKick(now, 0.42);
          }
          if (stepInBar === 4 || stepInBar === 12) {
            this.playSnareSnap(now, 0.13);
          }
          this.playHat(now, stepInBar % 2 === 0 ? 0.075 : 0.035);
          const bassNotes = [130.81, 130.81, 164.81, 146.83];
          if (stepInBar % 4 === 0) {
            const note = bassNotes[Math.floor(currentStep / 16) % bassNotes.length];
            this.playTone(now, note, 0.24, "triangle", 0.14);
          }
          const pluck = [523.25, 659.25, 783.99, 659.25];
          if (t >= 17 && stepInBar % 4 === 2) {
            this.playTone(now, pluck[Math.floor(currentStep / 4) % pluck.length], 0.16, "sine", 0.065);
          }
        }
        // 31-35s: uplifting resolve
        else {
          if (stepInBar % 4 === 0 && t < 33.4) this.playKick(now, 0.34 * fadeOut);
          if (stepInBar % 2 === 0 && t < 33.6) this.playHat(now, 0.05 * fadeOut);
        }
      }

      // Scene-specific SFX cues (whooshes, clicks, chimes)
      const cues = [
        [0.3, () => this.playClick(now, 880, 0.1)],
        [1.8, () => this.playClick(now, 960, 0.1)],
        [3.3, () => this.playClick(now, 1080, 0.11)],
        [4.9, () => this.playWhoosh(now, 0.45, 0.16)],
        [6.6, () => this.playWhoosh(now, 0.4, 0.13)],
        [7.0, () => this.playClick(now, 1240, 0.09)],
        [7.4, () => this.playClick(now, 1380, 0.09)],
        [7.8, () => this.playClick(now, 1520, 0.09)],
        [8.2, () => this.playClick(now, 1660, 0.09)],
        [9.0, () => this.playWhoosh(now, 0.55, 0.18)],
        [10.4, () => {
          this.playWhoosh(now, 0.6, 0.22);
          this.playChord(now, [261.63, 329.63, 392.0, 493.88], 1.4, 0.085);
        }],
        [12.8, () => this.playClick(now, 1300, 0.11)],
        [13.0, () => this.playClick(now, 1340, 0.11)],
        [13.2, () => this.playClick(now, 1380, 0.11)],
        [13.4, () => this.playClick(now, 1420, 0.11)],
        [13.6, () => this.playClick(now, 1460, 0.11)],
        [13.8, () => this.playClick(now, 1500, 0.11)],
        [14.7, () => this.playClick(now, 920, 0.16)],
        [15.2, () => this.playTone(now, 784, 0.15, "sine", 0.1)],
        [15.45, () => this.playTone(now, 880, 0.15, "sine", 0.1)],
        [15.7, () => this.playTone(now, 1046.5, 0.18, "sine", 0.1)],
        [16.9, () => this.playWhoosh(now, 0.45, 0.16)],
        [17.8, () => this.playClick(now, 1280, 0.13)],
        [20.1, () => this.playTone(now, 240, 0.16, "sawtooth", 0.08, 190)],
        [21.2, () => {
          this.playClick(now, 1480, 0.15);
          this.playChord(now, [523.25, 659.25, 783.99], 0.45, 0.075);
        }],
        [22.9, () => this.playWhoosh(now, 0.48, 0.17)],
        [25.0, () => this.playTone(now, 660, 0.4, "sine", 0.08, 1180)],
        [25.9, () => this.playChord(now, [523.25, 659.25, 783.99, 1046.5], 0.7, 0.08)],
        [26.9, () => this.playWhoosh(now, 0.45, 0.16)],
        [28.6, () => this.playChord(now, [392.0, 493.88, 587.33, 783.99], 0.9, 0.07)],
        [30.9, () => this.playWhoosh(now, 0.45, 0.15)],
        [32.8, () => this.playChord(now, [261.63, 329.63, 392.0, 523.25, 659.25], 2.0, 0.085)],
      ];

      cues.forEach(([cueTime, fn]) => {
        if (t >= cueTime && t - cueTime < 0.2 && !this.firedCues.has(cueTime)) {
          this.firedCues.add(cueTime);
          fn();
        }
      });
    }
  }

  /* ---------- Canvas Drawing Primitives ---------- */
  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawLogoMark(ctx, cx, cy, size, strokeColor = INK, fillColor = GREEN) {
    const r = size / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.lineWidth = Math.max(3, size * 0.055);
    ctx.strokeStyle = strokeColor;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Inner P letter
    ctx.beginPath();
    const s = size * 0.22;
    ctx.moveTo(-s * 0.65, s * 1.05);
    ctx.lineTo(-s * 0.65, -s * 1.05);
    ctx.lineTo(s * 0.25, -s * 1.05);
    ctx.arc(s * 0.25, -s * 0.4, s * 0.65, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(-s * 0.65, s * 0.25);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(4, size * 0.075);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    // Dot
    ctx.beginPath();
    ctx.arc(s * 1.15, s * 1.0, Math.max(3, size * 0.055), 0, Math.PI * 2);
    ctx.fillStyle = strokeColor;
    ctx.fill();
    ctx.restore();
  }

  function drawGuideLines(ctx, t, isDark) {
    ctx.save();
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.07)" : "rgba(17,19,21,0.055)";
    ctx.lineWidth = 1.5;

    // Vertical thirds + center
    [W * 0.14, W * 0.5, W * 0.86].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    });

    // Horizontal lines
    [H * 0.18, H * 0.5, H * 0.82].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    });

    // Subtle moving coordinate ticks
    ctx.fillStyle = isDark ? "rgba(134,239,138,0.45)" : "rgba(17,19,21,0.22)";
    ctx.font = '600 20px "Inter", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText(`09:16 // ${t.toFixed(1)}S`, 76, 86);
    ctx.restore();
  }

  function drawPrototypeBadge(ctx, isDark) {
    ctx.save();
    roundRectPath(ctx, W - 270, 54, 198, 46, 23);
    ctx.fillStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(17,19,21,0.06)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.2)" : "rgba(17,19,21,0.16)";
    ctx.stroke();

    ctx.fillStyle = isDark ? "rgba(255,255,255,0.78)" : MUTED;
    ctx.font = '700 21px "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Prototype demo", W - 171, 78);
    ctx.restore();
  }

  function drawGlitchText(ctx, text, cx, cy, progress, fontSize = 96) {
    const enter = easeOutCubic(seg(progress, 0, 0.25));
    const exit = seg(progress, 0.82, 1.0);
    const alpha = enter * (1 - exit);
    if (alpha <= 0.01) return;

    const glitchBurst = progress < 0.24 ? (1 - progress / 0.24) : 0;
    const jitterX = glitchBurst * Math.sin(progress * 95) * 18;
    const yOff = (1 - enter) * 28 - exit * 20;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${fontSize}px "Inter", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (glitchBurst > 0.05) {
      ctx.fillStyle = "rgba(134, 239, 138, 0.75)";
      ctx.fillText(text, cx - jitterX * 1.2 - 5, cy + yOff - 2);
      ctx.fillStyle = "rgba(56, 189, 248, 0.7)";
      ctx.fillText(text, cx + jitterX + 5, cy + yOff + 2);
    }

    ctx.fillStyle = WHITE;
    ctx.fillText(text, cx + (glitchBurst > 0.15 ? jitterX * 0.25 : 0), cy + yOff);
    ctx.restore();
  }

  /* ---------- Original Vector Icons for Scene 2 ---------- */
  function drawIcon(ctx, type, cx, cy, scale = 1, stroke = INK) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (type === "car") {
      roundRectPath(ctx, -28, -4, 56, 20, 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-20, -4);
      ctx.lineTo(-12, -20);
      ctx.lineTo(12, -20);
      ctx.lineTo(20, -4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-16, 18, 6, 0, Math.PI * 2);
      ctx.arc(16, 18, 6, 0, Math.PI * 2);
      ctx.fillStyle = GREEN;
      ctx.fill();
      ctx.stroke();
    } else if (type === "bike") {
      ctx.beginPath();
      ctx.arc(-18, 12, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(18, 12, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-18, 12);
      ctx.lineTo(-2, -6);
      ctx.lineTo(14, -6);
      ctx.lineTo(18, 12);
      ctx.moveTo(-2, -6);
      ctx.lineTo(-6, -14);
      ctx.moveTo(10, -14);
      ctx.lineTo(18, -14);
      ctx.stroke();
    } else if (type === "pin") {
      ctx.beginPath();
      ctx.moveTo(0, 26);
      ctx.bezierCurveTo(-24, 4, -22, -24, 0, -24);
      ctx.bezierCurveTo(22, -24, 24, 4, 0, 26);
      ctx.closePath();
      ctx.fillStyle = "rgba(134, 239, 138, 0.28)";
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -4, 7, 0, Math.PI * 2);
      ctx.stroke();
    } else if (type === "clock") {
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 2);
      ctx.lineTo(11, 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawQrMatrix(ctx, x, y, size) {
    const cells = 15;
    const cellSize = size / cells;
    const isFinder = (r, c) =>
      (r < 5 && c < 5) || (r < 5 && c >= cells - 5) || (r >= cells - 5 && c < 5);

    ctx.save();
    for (let r = 0; r < cells; r += 1) {
      for (let c = 0; c < cells; c += 1) {
        if (isFinder(r, c)) continue;
        const hash = Math.imul(r * 73 + c * 31 + 19, 2654435761) >>> 0;
        if ((hash & 1) === 1) {
          roundRectPath(ctx, x + c * cellSize + 1, y + r * cellSize + 1, cellSize - 2, cellSize - 2, 3);
          ctx.fillStyle = INK;
          ctx.fill();
        }
      }
    }

    const drawFinder = (ox, oy) => {
      const fx = x + ox * cellSize;
      const fy = y + oy * cellSize;
      const fs = 5 * cellSize;
      roundRectPath(ctx, fx, fy, fs, fs, 8);
      ctx.fillStyle = INK;
      ctx.fill();
      roundRectPath(ctx, fx + cellSize, fy + cellSize, 3 * cellSize, 3 * cellSize, 4);
      ctx.fillStyle = WHITE;
      ctx.fill();
      roundRectPath(ctx, fx + 1.6 * cellSize, fy + 1.6 * cellSize, 1.8 * cellSize, 1.8 * cellSize, 3);
      ctx.fillStyle = GREEN;
      ctx.fill();
    };
    drawFinder(0, 0);
    drawFinder(cells - 5, 0);
    drawFinder(0, cells - 5);
    ctx.restore();
  }

  /* ---------- Scene Renderers ---------- */
  function renderScene1(ctx, t) {
    // 0-5s: Dark navy opening, thin guide lines, glitch text
    const p = seg(t, 0, 5);
    const zoom = lerp(1.0, 1.07, easeInOutCubic(p));

    ctx.save();
    ctx.fillStyle = NAVY;
    ctx.fillRect(0, 0, W, H);

    ctx.translate(W / 2, H / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -H / 2);

    drawGuideLines(ctx, t, true);

    // Subtle circling rings during "Too much circling."
    if (t >= 3.0) {
      const cp = easeOutCubic(seg(t, 3.0, 4.9));
      ctx.save();
      ctx.strokeStyle = `rgba(134, 239, 138, ${0.22 * (1 - seg(t, 4.6, 5.0))})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 14]);
      ctx.lineDashOffset = -t * 140;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 290, 0, Math.PI * 2 * cp);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 370, Math.PI, Math.PI + Math.PI * 2 * cp);
      ctx.stroke();
      ctx.restore();
    }

    if (t < 1.8) drawGlitchText(ctx, "Too many cars.", W / 2, H / 2, seg(t, 0.2, 1.8), 96);
    else if (t < 3.35) drawGlitchText(ctx, "Too few spots.", W / 2, H / 2, seg(t, 1.75, 3.35), 96);
    else drawGlitchText(ctx, "Too much circling.", W / 2, H / 2, seg(t, 3.3, 5.0), 92);

    ctx.restore();
  }

  function renderScene2(ctx, t) {
    // 5-9s: Tangled lost route splits into 4 paths with icons: car, bike, map pin, clock
    ctx.fillStyle = NAVY;
    ctx.fillRect(0, 0, W, H);
    drawGuideLines(ctx, t, true);

    const tangleP = seg(t, 5.0, 6.6);
    const splitP = easeInOutCubic(seg(t, 6.4, 8.8));

    // Tangled lost route that fades as it splits
    if (splitP < 0.95) {
      ctx.save();
      ctx.globalAlpha = 1 - splitP;
      ctx.strokeStyle = "rgba(134, 239, 138, 0.78)";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.shadowColor = GREEN;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      const maxSteps = Math.floor(140 * easeOutCubic(tangleP));
      for (let i = 0; i <= maxSteps; i += 1) {
        const u = i / 140;
        const angle = u * Math.PI * 7.5;
        const rad = 60 + Math.sin(u * Math.PI * 3) * 190;
        const x = W / 2 + Math.cos(angle) * rad * 0.9;
        const y = H / 2 + Math.sin(angle * 1.25) * rad * 1.15;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Split into 4 clean glowing paths + icons
    if (t >= 6.35) {
      const targets = [
        { x: W * 0.27, y: H * 0.37, icon: "car", label: "Car & SUV", delay: 0.0 },
        { x: W * 0.73, y: H * 0.37, icon: "bike", label: "Bike / EV", delay: 0.12 },
        { x: W * 0.27, y: H * 0.63, icon: "pin", label: "Local PIN", delay: 0.24 },
        { x: W * 0.73, y: H * 0.63, icon: "clock", label: "Hourly", delay: 0.36 },
      ];

      targets.forEach((node) => {
        const np = easeOutBack(seg(t, 6.4 + node.delay * 2.2, 7.6 + node.delay * 2.2));
        const cx = lerp(W / 2, node.x, splitP);
        const cy = lerp(H / 2, node.y, splitP);

        ctx.save();
        ctx.strokeStyle = hexToRgba(GREEN, 0.72 * np);
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(W / 2, H / 2);
        ctx.quadraticCurveTo(W / 2, cy, cx, cy);
        ctx.stroke();

        // Node circle
        ctx.translate(cx, cy);
        ctx.scale(np, np);
        ctx.beginPath();
        ctx.arc(0, 0, 94, 0, Math.PI * 2);
        ctx.fillStyle = NAVY_ALT;
        ctx.shadowColor = GREEN;
        ctx.shadowBlur = 24;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = GREEN;
        ctx.stroke();
        ctx.shadowBlur = 0;

        drawIcon(ctx, node.icon, 0, -6, 1.35, WHITE);
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.font = '700 24px "Inter", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(node.label, 0, 56);
        ctx.restore();
      });
    }
  }

  function renderScene3(ctx, t) {
    // 9-12s: Merge into glowing green ring -> "Connected." -> white shift & ParkEasy wordmark
    const mergeP = easeInOutCubic(seg(t, 9.0, 10.2));
    const waveP = easeInOutCubic(seg(t, 10.35, 11.45));

    ctx.fillStyle = NAVY;
    ctx.fillRect(0, 0, W, H);

    // Expanding light shift from ring to bright white
    if (waveP > 0) {
      ctx.save();
      const maxR = Math.hypot(W, H) * 0.75;
      const rad = waveP * maxR;
      const grad = ctx.createRadialGradient(W / 2, H / 2, Math.max(1, rad * 0.55), W / 2, H / 2, Math.max(2, rad));
      grad.addColorStop(0, WHITE);
      grad.addColorStop(0.82, "#ECFDf0");
      grad.addColorStop(0.95, GREEN);
      grad.addColorStop(1, "rgba(134,239,138,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (waveP > 0.75) {
      ctx.fillStyle = WHITE;
      ctx.fillRect(0, 0, W, H);
      drawGuideLines(ctx, t, false);
    } else {
      drawGuideLines(ctx, t, true);
    }

    // Converging particles
    if (mergeP < 1) {
      const starts = [
        [W * 0.27, H * 0.37],
        [W * 0.73, H * 0.37],
        [W * 0.27, H * 0.63],
        [W * 0.73, H * 0.63],
      ];
      starts.forEach(([sx, sy]) => {
        const px = lerp(sx, W / 2, mergeP);
        const py = lerp(sy, H / 2, mergeP);
        ctx.save();
        ctx.fillStyle = GREEN;
        ctx.shadowColor = GREEN;
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(px, py, lerp(28, 12, mergeP), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    // Glowing green ring + "Connected."
    if (t < 10.85) {
      const ringAlpha = easeOutCubic(seg(t, 9.5, 10.1)) * (1 - seg(t, 10.35, 10.85));
      if (ringAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = ringAlpha;
        ctx.strokeStyle = GREEN;
        ctx.lineWidth = 14;
        ctx.shadowColor = GREEN;
        ctx.shadowBlur = 42;
        ctx.beginPath();
        ctx.arc(W / 2, H / 2 - 60, 145, 0, Math.PI * 2);
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = WHITE;
        ctx.font = '800 84px "Inter", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("Connected.", W / 2, H / 2 + 190);
        ctx.restore();
      }
    }

    // ParkEasy wordmark reveal on bright white
    if (t >= 10.65) {
      const revealP = easeOutBack(seg(t, 10.75, 11.55));
      ctx.save();
      ctx.globalAlpha = clamp(seg(t, 10.7, 11.15));
      ctx.translate(W / 2, H / 2);
      ctx.scale(lerp(0.86, 1.0, revealP), lerp(0.86, 1.0, revealP));
      drawLogoMark(ctx, 0, -100, 150, INK, GREEN);
      ctx.fillStyle = INK;
      ctx.font = '900 112px "Inter", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("ParkEasy", 0, 75);
      ctx.fillStyle = MUTED;
      ctx.font = '600 34px "Inter", sans-serif';
      ctx.fillText("Smart parking marketplace", 0, 140);
      ctx.restore();
    }
  }

  function renderScene4(ctx, t) {
    // 12-17s: "Where will you park?" + PIN typing + camera zoom into Search + pins burst
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, 0, W, H);

    const enter = easeOutCubic(seg(t, 12.0, 12.55));
    const zoomIn = easeInOutCubic(seg(t, 14.1, 15.0));
    const zoomOut = easeInOutCubic(seg(t, 15.1, 16.0));
    const camZoom = 1 + zoomIn * 0.42 - zoomOut * 0.42;
    const camPanY = (zoomIn - zoomOut) * -170;

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-W / 2, -H / 2 + camPanY);

    drawGuideLines(ctx, t, false);

    // Headline
    ctx.save();
    ctx.globalAlpha = enter * (1 - seg(t, 16.6, 17.0));
    ctx.fillStyle = INK;
    ctx.font = '800 84px "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("Where will", W / 2, 330 + (1 - enter) * 30);
    ctx.fillText("you park?", W / 2, 424 + (1 - enter) * 30);
    ctx.restore();

    // Search Card
    const cardY = lerp(560, 490, zoomOut);
    ctx.save();
    ctx.shadowColor = "rgba(17,19,21,0.09)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 18;
    roundRectPath(ctx, 110, cardY, 860, 290, 34);
    ctx.fillStyle = WHITE;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = BORDER;
    ctx.stroke();

    // Label
    ctx.fillStyle = MUTED;
    ctx.font = '700 26px "Inter", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText("INDIAN PIN CODE", 156, cardY + 62);

    // PIN input box
    roundRectPath(ctx, 152, cardY + 86, 510, 108, 22);
    ctx.fillStyle = SURFACE;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = t >= 12.6 ? INK : BORDER;
    ctx.stroke();

    // Typing sample PIN "560038"
    const samplePin = "560038";
    const typedCount = Math.floor(seg(t, 12.7, 14.0) * samplePin.length);
    const typed = samplePin.slice(0, typedCount);
    ctx.fillStyle = INK;
    ctx.font = '800 48px "Inter", sans-serif';
    ctx.fillText(typed || "Enter PIN...", 186, cardY + 156);
    if (t >= 12.5 && t <= 14.4 && Math.floor(t * 3) % 2 === 0) {
      const tw = ctx.measureText(typed).width;
      ctx.fillStyle = GREEN_DARK;
      ctx.fillRect(190 + tw, cardY + 114, 4, 50);
    }

    // Search button (with tap compression around 14.7s)
    const tap = seg(t, 14.65, 14.95);
    const btnScale = tap > 0 && tap < 1 ? 1 - Math.sin(tap * Math.PI) * 0.08 : 1;
    ctx.save();
    ctx.translate(812, cardY + 140);
    ctx.scale(btnScale, btnScale);
    roundRectPath(ctx, -124, -54, 248, 108, 24);
    ctx.fillStyle = GREEN;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '800 34px "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Search", 0, 2);
    ctx.restore();

    ctx.fillStyle = MUTED;
    ctx.font = '600 24px "Inter", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText("Indiranagar · 3 km radius · Demo area", 156, cardY + 244);
    ctx.restore();

    // Map grid + bursting pins after search tap
    if (t >= 15.05) {
      const mapP = easeOutCubic(seg(t, 15.05, 15.65));
      ctx.save();
      ctx.globalAlpha = mapP;
      roundRectPath(ctx, 110, 830, 860, 740, 36);
      ctx.fillStyle = "#F9FAFB";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = BORDER;
      ctx.stroke();

      // Clean minimal roads
      ctx.strokeStyle = WHITE;
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(110, 1080);
      ctx.lineTo(970, 1080);
      ctx.moveTo(110, 1340);
      ctx.lineTo(970, 1340);
      ctx.moveTo(410, 830);
      ctx.lineTo(410, 1570);
      ctx.moveTo(710, 830);
      ctx.lineTo(710, 1570);
      ctx.stroke();

      const pins = [
        { x: 280, y: 1000, label: "₹30/hr · Open", d: 0.0 },
        { x: 560, y: 1170, label: "₹40/hr · EV ⚡", d: 0.15 },
        { x: 820, y: 980, label: "₹20/hr · Free", d: 0.28 },
        { x: 320, y: 1410, label: "₹45/hr · Open", d: 0.4 },
        { x: 740, y: 1440, label: "₹25/hr · Bike", d: 0.52 },
      ];

      pins.forEach((pin) => {
        const pp = easeOutBack(seg(t, 15.2 + pin.d, 15.8 + pin.d));
        if (pp <= 0.01) return;
        ctx.save();
        ctx.translate(pin.x, pin.y);
        ctx.scale(pp, pp);
        ctx.shadowColor = "rgba(134, 239, 138, 0.5)";
        ctx.shadowBlur = 18;
        roundRectPath(ctx, -110, -34, 220, 64, 32);
        ctx.fillStyle = GREEN;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = '800 24px "Inter", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(pin.label, 0, 0);
        ctx.restore();
      });

      ctx.restore();
    }

    ctx.restore();
  }

  function renderScene5(ctx, t) {
    // 17-23s: Choose vehicle, then movie-seat style slot map. Booked slot flashes red; tap free slot -> green
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, 0, W, H);
    drawGuideLines(ctx, t, false);

    const enter = easeOutCubic(seg(t, 17.0, 17.5));
    const mapZoom = easeInOutCubic(seg(t, 18.6, 19.6));

    ctx.save();
    ctx.globalAlpha = enter;

    // Step label
    ctx.fillStyle = INK;
    ctx.font = '800 66px "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("Choose vehicle & slot", W / 2, 230);

    // Vehicle Tabs
    const vehicles = ["Bike", "Car", "SUV", "Auto", "EV"];
    const selectedIdx = t >= 17.7 ? 1 : 0;
    const tabW = 164;
    const gap = 16;
    const startX = (W - (vehicles.length * tabW + (vehicles.length - 1) * gap)) / 2;
    vehicles.forEach((v, i) => {
      const x = startX + i * (tabW + gap);
      const isActive = i === selectedIdx;
      roundRectPath(ctx, x, 290, tabW, 74, 37);
      ctx.fillStyle = isActive ? GREEN : SURFACE;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = isActive ? INK : BORDER;
      ctx.stroke();
      ctx.fillStyle = isActive ? INK : MUTED;
      ctx.font = '700 27px "Inter", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(v, x + tabW / 2, 327);
    });

    // Movie-seat style slot map card
    const cardScale = lerp(0.92, 1.0, mapZoom);
    ctx.save();
    ctx.translate(W / 2, 1020);
    ctx.scale(cardScale, cardScale);

    roundRectPath(ctx, -450, -560, 900, 1120, 36);
    ctx.fillStyle = SURFACE;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = BORDER;
    ctx.stroke();

    // Entry & Exit badges
    roundRectPath(ctx, -390, -510, 210, 56, 28);
    ctx.fillStyle = "#ECFDF0";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '800 22px "Inter", sans-serif';
    ctx.fillText("↓ ENTRY", -285, -482);

    roundRectPath(ctx, 180, -510, 210, 56, 28);
    ctx.fillStyle = WHITE;
    ctx.fill();
    ctx.stroke();
    ctx.fillText("EXIT ↑", 285, -482);

    // Legend
    const leg = [
      { label: "Free", color: WHITE },
      { label: "Booked", color: "#D1D5DB" },
      { label: "Selected", color: GREEN },
    ];
    leg.forEach((l, idx) => {
      const lx = -310 + idx * 240;
      roundRectPath(ctx, lx, -415, 32, 32, 8);
      ctx.fillStyle = l.color;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = MUTED;
      ctx.font = '700 24px "Inter", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText(l.label, lx + 44, -398);
    });

    // Slots Grid (Row A, Lane, Row B)
    const redFlash = t >= 19.7 && t < 21.1 ? Math.abs(Math.sin((t - 19.7) * Math.PI * 3.5)) : 0;
    const b1Selected = t >= 21.25;

    const slots = [
      { code: "A1", x: -340, y: -270, state: "free" },
      { code: "A2", x: -105, y: -270, state: "booked" },
      { code: "A3", x: 130, y: -270, state: "free" },
      { code: "B1", x: -340, y: 40, state: b1Selected ? "selected" : "free" },
      { code: "B2", x: -105, y: 40, state: "closed" },
      { code: "B3", x: 130, y: 40, state: "free" },
    ];

    // Driveway lane strip
    roundRectPath(ctx, -370, -65, 740, 58, 12);
    ctx.fillStyle = WHITE;
    ctx.fill();
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = "#9CA3AF";
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = MUTED;
    ctx.font = '700 22px "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("DRIVEWAY LANE →", 0, -35);

    slots.forEach((sl) => {
      const sw = 210;
      const sh = 170;
      roundRectPath(ctx, sl.x, sl.y, sw, sh, 22);

      if (sl.state === "selected") {
        ctx.fillStyle = GREEN;
        ctx.shadowColor = GREEN;
        ctx.shadowBlur = 26;
      } else if (sl.state === "booked") {
        ctx.fillStyle = redFlash > 0 ? `rgba(239, 68, 68, ${0.22 + redFlash * 0.55})` : "#E5E7EB";
      } else if (sl.state === "closed") {
        ctx.fillStyle = "#F3F4F6";
      } else {
        ctx.fillStyle = WHITE;
      }
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.lineWidth = sl.state === "selected" ? 4 : 2.5;
      ctx.strokeStyle = sl.state === "booked" && redFlash > 0.2 ? RED : sl.state === "booked" || sl.state === "closed" ? "#9CA3AF" : INK;
      ctx.stroke();

      ctx.fillStyle = sl.state === "booked" && redFlash > 0.2 ? "#991B1B" : INK;
      ctx.font = '800 40px "Inter", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(sl.code, sl.x + sw / 2, sl.y + 74);

      ctx.font = '700 22px "Inter", sans-serif';
      ctx.fillStyle = sl.state === "booked" && redFlash > 0.2 ? "#991B1B" : MUTED;
      const sub =
        sl.state === "selected"
          ? "SELECTED ✓"
          : sl.state === "booked"
          ? "BOOKED"
          : sl.state === "closed"
          ? "CLOSED"
          : "AVAILABLE";
      ctx.fillText(sub, sl.x + sw / 2, sl.y + 122);
    });

    // Tap ripple on B1
    if (t >= 21.05 && t <= 21.9) {
      const rp = seg(t, 21.05, 21.9);
      ctx.save();
      ctx.strokeStyle = `rgba(17, 19, 21, ${1 - rp})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-235, 125, 20 + rp * 85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Bottom bar
    const barSlide = easeOutCubic(seg(t, 21.25, 21.9));
    roundRectPath(ctx, -400, lerp(410, 320, barSlide), 800, 140, 26);
    ctx.fillStyle = WHITE;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '800 32px "Inter", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText(b1Selected ? "Slot B1 · Ground Floor" : "Tap an available slot", -360, lerp(468, 378, barSlide));
    ctx.fillStyle = MUTED;
    ctx.font = '600 24px "Inter", sans-serif';
    ctx.fillText("10:00 – 12:00 · Car · Demo", -360, lerp(512, 422, barSlide));

    roundRectPath(ctx, 130, lerp(436, 346, barSlide), 236, 86, 43);
    ctx.fillStyle = b1Selected ? GREEN : "#E5E7EB";
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '800 26px "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("Proceed", 248, lerp(480, 390, barSlide));

    ctx.restore();
    ctx.restore();
  }

  function renderScene6(ctx, t) {
    // 23-27s: Booking card turns into a QR ticket, then "Check-in"
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, 0, W, H);
    drawGuideLines(ctx, t, false);

    const morph = easeInOutCubic(seg(t, 23.0, 24.3));
    const scanP = seg(t, 24.8, 25.9);
    const checkedIn = easeOutBack(seg(t, 25.85, 26.55));

    const cw = lerp(780, 760, morph);
    const ch = lerp(220, 960, morph);

    ctx.save();
    ctx.translate(W / 2, H / 2);

    ctx.shadowColor = "rgba(17,19,21,0.12)";
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 20;
    roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 40);
    ctx.fillStyle = WHITE;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Header inside ticket
    ctx.fillStyle = MUTED;
    ctx.font = '700 26px "Inter", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText("BOOKING PASS · DEMO", -cw / 2 + 54, -ch / 2 + 76);

    ctx.fillStyle = INK;
    ctx.font = '900 54px "Inter", sans-serif';
    ctx.fillText("Slot B1", -cw / 2 + 54, -ch / 2 + 146);

    // QR Code reveals as card expands
    if (morph > 0.35) {
      const qrAlpha = clamp((morph - 0.35) / 0.65);
      ctx.save();
      ctx.globalAlpha = qrAlpha;

      roundRectPath(ctx, -230, -210, 460, 460, 26);
      ctx.fillStyle = SURFACE;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = BORDER;
      ctx.stroke();

      drawQrMatrix(ctx, -185, -165, 370);

      // Scanning beam
      if (scanP > 0 && scanP < 1) {
        const sy = lerp(-165, 205, scanP);
        ctx.strokeStyle = GREEN;
        ctx.lineWidth = 8;
        ctx.shadowColor = GREEN;
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.moveTo(-200, sy);
        ctx.lineTo(200, sy);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Dashed divider
      ctx.setLineDash([12, 10]);
      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-cw / 2 + 44, 290);
      ctx.lineTo(cw / 2 - 44, 290);
      ctx.stroke();
      ctx.setLineDash([]);

      // Check-in badge
      ctx.save();
      ctx.translate(0, 380);
      const scalePop = t >= 25.85 ? lerp(0.85, 1.0, checkedIn) : 0.96;
      ctx.scale(scalePop, scalePop);
      roundRectPath(ctx, -230, -48, 460, 96, 48);
      ctx.fillStyle = t >= 25.85 ? GREEN : SURFACE;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = '800 38px "Inter", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t >= 25.85 ? "Check-in ✓" : "Ready at gate", 0, 2);
      ctx.restore();

      ctx.restore();
    }

    ctx.restore();
  }

  function renderScene7(ctx, t) {
    // 27-31s: Top view of an empty space filling with a car: "Idle space. New income."
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, 0, W, H);
    drawGuideLines(ctx, t, false);

    const driveP = easeInOutCubic(seg(t, 27.4, 29.2));
    const glowP = easeOutCubic(seg(t, 28.8, 29.8));
    const textP = easeOutCubic(seg(t, 27.3, 28.2));

    // Top headline
    ctx.save();
    ctx.globalAlpha = textP;
    ctx.fillStyle = INK;
    ctx.font = '800 84px "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("Idle space.", W / 2, 280);
    ctx.fillStyle = GREEN_DARK;
    ctx.fillText("New income.", W / 2, 378);
    ctx.restore();

    // Top-down architectural parking bay
    ctx.save();
    ctx.translate(W / 2, 1080);

    // Driveway background slab
    roundRectPath(ctx, -380, -470, 760, 940, 40);
    ctx.fillStyle = SURFACE;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = BORDER;
    ctx.stroke();

    // Bay outline (lights up green when filled)
    roundRectPath(ctx, -180, -280, 360, 560, 28);
    ctx.fillStyle = glowP > 0 ? hexToRgba(GREEN, 0.32 * glowP) : WHITE;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.setLineDash([18, 14]);
    ctx.strokeStyle = glowP > 0.3 ? INK : "#9CA3AF";
    ctx.stroke();
    ctx.setLineDash([]);

    // P mark inside empty bay
    ctx.fillStyle = hexToRgba(INK, 0.14 * (1 - driveP));
    ctx.font = '900 160px "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("P", 0, 0);

    // Top-view minimal car gliding in from bottom
    const carY = lerp(580, 0, driveP);
    ctx.save();
    ctx.translate(0, carY);
    ctx.shadowColor = "rgba(17,19,21,0.14)";
    ctx.shadowBlur = 24;
    roundRectPath(ctx, -110, -210, 220, 420, 48);
    ctx.fillStyle = WHITE;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Windshield & cabin
    roundRectPath(ctx, -84, -120, 168, 225, 28);
    ctx.fillStyle = GREEN;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Roof panel
    roundRectPath(ctx, -68, -40, 136, 115, 18);
    ctx.fillStyle = WHITE;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Floating simulated income pill
    if (glowP > 0.05) {
      const badgeScale = easeOutBack(glowP);
      ctx.save();
      ctx.translate(210, -330);
      ctx.scale(badgeScale, badgeScale);
      roundRectPath(ctx, -135, -42, 270, 84, 42);
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.fillStyle = GREEN;
      ctx.font = '800 34px "Inter", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("+₹/hr Demo", 0, 2);
      ctx.restore();
    }

    ctx.restore();
  }

  function renderScene8(ctx, t) {
    // 31-35s: "One place to Find." "One place to Park." End card: ParkEasy, "Park without the circling", website parkeast1.onrender.com
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, 0, W, H);
    drawGuideLines(ctx, t, false);

    if (t < 32.85) {
      const p1 = easeOutCubic(seg(t, 31.0, 31.55));
      const p2 = easeOutCubic(seg(t, 31.65, 32.2));
      const fadeOut = 1 - seg(t, 32.45, 32.85);

      ctx.save();
      ctx.globalAlpha = fadeOut;
      ctx.textAlign = "center";

      ctx.globalAlpha = p1 * fadeOut;
      ctx.fillStyle = INK;
      ctx.font = '900 84px "Inter", sans-serif';
      ctx.fillText("One place to Find.", W / 2, H / 2 - 90 + (1 - p1) * 28);

      ctx.globalAlpha = p2 * fadeOut;
      roundRectPath(ctx, 130, H / 2 - 10, 820, 140, 70);
      ctx.fillStyle = GREEN;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = '900 84px "Inter", sans-serif';
      ctx.fillText("One place to Park.", W / 2, H / 2 + 86);
      ctx.restore();
      return;
    }

    // End Card (32.85s - 35.0s)
    const endP = easeOutCubic(seg(t, 32.85, 33.65));
    const lineP = easeOutCubic(seg(t, 33.3, 34.1));

    // Soft green halo
    const grad = ctx.createRadialGradient(W / 2, H / 2 - 60, 40, W / 2, H / 2 - 60, 560);
    grad.addColorStop(0, "rgba(134, 239, 138, 0.34)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = endP;
    ctx.translate(W / 2, H / 2 - 40);
    ctx.scale(lerp(0.94, 1.0, endP), lerp(0.94, 1.0, endP));

    drawLogoMark(ctx, 0, -240, 156, INK, GREEN);

    ctx.fillStyle = INK;
    ctx.font = '900 118px "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("ParkEasy", 0, -56);

    ctx.fillStyle = MUTED;
    ctx.font = '700 46px "Inter", sans-serif';
    ctx.fillText("Park without the circling", 0, 42);

    // Hand-drawn green underline under "circling"
    ctx.save();
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(60, 68);
    ctx.quadraticCurveTo(165, 56, lerp(60, 265, lineP), 64);
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64, 72);
    ctx.quadraticCurveTo(165, 62, lerp(64, 260, lineP), 68);
    ctx.stroke();
    ctx.restore();

    // Website pill: parkeast1.onrender.com
    roundRectPath(ctx, -310, 145, 620, 96, 48);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.fillStyle = GREEN;
    ctx.font = '800 38px "Inter", sans-serif';
    ctx.textBaseline = "middle";
    ctx.fillText("parkeast1.onrender.com", 0, 195);

    ctx.fillStyle = MUTED;
    ctx.font = '600 24px "Inter", sans-serif';
    ctx.fillText("Prototype demo · Original motion graphics", 0, 310);

    ctx.restore();
  }

  function renderFrame(ctx, t) {
    ctx.clearRect(0, 0, W, H);
    if (t < 5.0) renderScene1(ctx, t);
    else if (t < 9.0) renderScene2(ctx, t);
    else if (t < 12.0) renderScene3(ctx, t);
    else if (t < 17.0) renderScene4(ctx, t);
    else if (t < 23.0) renderScene5(ctx, t);
    else if (t < 27.0) renderScene6(ctx, t);
    else if (t < 31.0) renderScene7(ctx, t);
    else renderScene8(ctx, t);

    const isDarkBg = t < 10.75;
    drawPrototypeBadge(ctx, isDarkBg);
  }

  /* ---------- Playback & Export Controller ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("promo-canvas");
    const ctx = canvas.getContext("2d");
    const playOverlay = document.getElementById("play-overlay");
    const btnPlayPause = document.getElementById("btn-play-pause");
    const btnRestart = document.getElementById("btn-restart");
    const btnMute = document.getElementById("btn-mute");
    const btnExport = document.getElementById("btn-export-video");
    const scrubber = document.getElementById("timeline-scrubber");
    const timecodeLabel = document.getElementById("timecode-label");
    const exportStatus = document.getElementById("export-status");
    const exportStatusText = document.getElementById("export-status-text");
    const scenePills = Array.from(document.querySelectorAll(".scene-pill"));

    const sound = new SoundEngine();

    let playing = false;
    let currentTime = 0;
    let lastRafMs = null;
    let exporting = false;

    function syncControls() {
      timecodeLabel.textContent = `${currentTime.toFixed(1).padStart(4, "0")}s / ${DURATION.toFixed(1)}s`;
      scrubber.value = currentTime.toFixed(2);
      btnPlayPause.textContent = playing ? "Pause" : currentTime >= DURATION ? "Replay" : "Play";

      let activeStart = 0;
      const boundaries = [0, 5, 9, 12, 17, 23, 27, 31];
      boundaries.forEach((b) => {
        if (currentTime >= b) activeStart = b;
      });
      scenePills.forEach((p) => {
        p.classList.toggle("is-active", Number(p.getAttribute("data-seek")) === activeStart);
      });
    }

    function startPlayback(fromTime = currentTime) {
      sound.resume();
      if (fromTime >= DURATION) fromTime = 0;
      currentTime = fromTime;
      sound.resetCues(currentTime);
      playing = true;
      lastRafMs = null;
      playOverlay.classList.add("hidden");
      syncControls();
    }

    function pausePlayback() {
      playing = false;
      lastRafMs = null;
      syncControls();
    }

    function tick(nowMs) {
      if (playing) {
        if (lastRafMs === null) lastRafMs = nowMs;
        const dt = Math.min(0.1, (nowMs - lastRafMs) / 1000);
        lastRafMs = nowMs;
        currentTime = Math.min(DURATION, currentTime + dt);
        sound.update(currentTime);

        if (currentTime >= DURATION) {
          playing = false;
          lastRafMs = null;
        }
        syncControls();
      }
      renderFrame(ctx, currentTime);
      global.requestAnimationFrame(tick);
    }

    playOverlay.addEventListener("click", () => startPlayback(0));

    btnPlayPause.addEventListener("click", () => {
      if (playing) pausePlayback();
      else startPlayback(currentTime >= DURATION ? 0 : currentTime);
    });

    btnRestart.addEventListener("click", () => {
      startPlayback(0);
    });

    btnMute.addEventListener("click", () => {
      sound.resume();
      const nextMuted = !sound.muted;
      sound.setMuted(nextMuted);
      btnMute.textContent = nextMuted ? "Sound: Off" : "Sound: On";
      btnMute.setAttribute("aria-pressed", String(nextMuted));
    });

    scrubber.addEventListener("input", () => {
      currentTime = Number(scrubber.value) || 0;
      sound.resetCues(currentTime);
      renderFrame(ctx, currentTime);
      syncControls();
    });

    scenePills.forEach((pill) => {
      pill.addEventListener("click", () => {
        const target = Number(pill.getAttribute("data-seek")) || 0;
        startPlayback(target);
      });
    });

    // Export 1080x1920 .webm video (Canvas + Web Audio)
    btnExport.addEventListener("click", () => {
      if (exporting) return;
      if (typeof canvas.captureStream !== "function" || typeof global.MediaRecorder === "undefined") {
        exportStatusText.textContent = "Video export requires Chrome/Edge/Firefox MediaRecorder support.";
        exportStatus.classList.remove("hidden");
        return;
      }

      sound.resume();
      exporting = true;
      btnExport.disabled = true;
      exportStatus.classList.remove("hidden");
      exportStatusText.textContent = "Recording 1080×1920 promo (35s)…";

      const videoStream = canvas.captureStream(60);
      const tracks = [...videoStream.getVideoTracks()];
      if (sound.recordDest && sound.recordDest.stream) {
        tracks.push(...sound.recordDest.stream.getAudioTracks());
      }
      const combined = new MediaStream(tracks);

      const mimeCandidates = [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
      ];
      const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
      const recorder = chosenMime
        ? new MediaRecorder(combined, { mimeType: chosenMime, videoBitsPerSecond: 8_000_000 })
        : new MediaRecorder(combined);

      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: chosenMime || "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "parkeasy-promo-1080x1920.webm";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);

        exporting = false;
        btnExport.disabled = false;
        exportStatusText.textContent = "Downloaded parkeasy-promo-1080x1920.webm!";
        setTimeout(() => exportStatus.classList.add("hidden"), 4000);
      };

      startPlayback(0);
      recorder.start(250);

      const watcher = setInterval(() => {
        if (!exporting) {
          clearInterval(watcher);
          return;
        }
        exportStatusText.textContent = `Recording 1080×1920… ${currentTime.toFixed(1)}s / 35.0s`;
        if (!playing || currentTime >= DURATION) {
          clearInterval(watcher);
          setTimeout(() => {
            if (recorder.state === "recording") recorder.stop();
          }, 180);
        }
      }, 150);
    });

    // Initial render
    renderFrame(ctx, 0);
    syncControls();
    global.requestAnimationFrame(tick);
  });
})(window);
