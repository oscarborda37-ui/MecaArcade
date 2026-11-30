(function () {
  const TA = (window.TypingArcade = window.TypingArcade || {});

  const DIFFICULTIES = {
    cadet: { speed: 28, spawnInterval: 2.55, maxEnemies: 5, damage: 14, scoreMult: 0.85 },
    pilot: { speed: 42, spawnInterval: 2.0, maxEnemies: 7, damage: 18, scoreMult: 1.0 },
    ace: { speed: 58, spawnInterval: 1.55, maxEnemies: 9, damage: 22, scoreMult: 1.3 },
    nightmare: { speed: 76, spawnInterval: 1.15, maxEnemies: 12, damage: 28, scoreMult: 1.65 },
  };

  class ArcadeMode {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.cb = callbacks;

      this.width = 800;
      this.height = 420;
      this.dpr = 1;

      this.active = false;
      this.paused = false;
      this.rafId = null;
      this.lastTime = 0;

      this.settings = { difficulty: "pilot", pack: "es_general", accents: "flexible", screenShake: true };

      // Game state
      this.enemies = [];
      this.lasers = [];
      this.particles = [];
      this.floatingTexts = [];
      this.stars = [];

      this.lockedEnemy = null;
      this.turretAngle = -Math.PI / 2;
      this.turretRecoil = 0;

      this.score = 0;
      this.shield = 100;
      this.energy = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.wave = 1;
      this.waveSpawned = 0;
      this.waveTotal = 8;
      this.spawnTimer = 0;
      this.slowMoTimer = 0;
      this.novaFlash = 0;
      this.shakeTimer = 0;
      this.bannerText = "";
      this.bannerTimer = 0;

      this.correctChars = 0;
      this.totalKeystrokes = 0;
      this.wordsCompleted = 0;
      this.startTimestamp = 0;
      this.pausedAccum = 0;
      this.pauseStartedAt = 0;

      this.waveBadgeEl = document.getElementById("arcade-wave-badge");
      this.lockIndicatorEl = document.getElementById("arcade-lock-indicator");
      this.lockTextEl = document.getElementById("arcade-lock-text");
      this.novaBannerEl = document.getElementById("arcade-nova-banner");

      this.initStars();
      this.resize();
      window.addEventListener("resize", () => this.resize());
    }

    initStars() {
      this.stars = [];
      for (let i = 0; i < 65; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random(),
          size: 0.8 + Math.random() * 1.8,
          speed: 0.015 + Math.random() * 0.045,
          alpha: 0.25 + Math.random() * 0.65,
        });
      }
    }

    resize() {
      if (!this.canvas || !this.canvas.parentElement) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = rect.width;
      this.height = rect.height;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (!this.active) {
        this.drawIdleFrame();
      }
    }

    start(settings) {
      this.settings = { ...this.settings, ...settings };
      this.resize();
      this.enemies = [];
      this.lasers = [];
      this.particles = [];
      this.floatingTexts = [];
      this.lockedEnemy = null;

      this.score = 0;
      this.shield = 100;
      this.energy = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.wave = 1;
      this.waveSpawned = 0;
      this.waveTotal = 8;
      this.spawnTimer = 1.4;
      this.slowMoTimer = 0;
      this.novaFlash = 0;
      this.shakeTimer = 0;
      this.turretAngle = -Math.PI / 2;

      this.correctChars = 0;
      this.totalKeystrokes = 0;
      this.wordsCompleted = 0;
      this.startTimestamp = performance.now();
      this.pausedAccum = 0;
      this.pauseStartedAt = 0;

      this.active = true;
      this.paused = false;
      this.spawnEnemy();
      if (this.enemies[0]) this.enemies[0].y = 22;
      this.showBanner("OLEADA 1 — ¡SISTEMAS ACTIVOS!", 2.0);
      this.syncHud();
      this.updateNextHint();

      this.lastTime = performance.now();
      if (this.rafId) cancelAnimationFrame(this.rafId);
      const tick = (now) => {
        if (!this.active) return;
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        if (!this.paused) {
          this.update(dt);
        }
        this.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stop() {
      this.active = false;
      this.paused = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.drawIdleFrame();
    }

    setPaused(val) {
      if (!this.active) return;
      if (val && !this.paused) {
        this.paused = true;
        this.pauseStartedAt = performance.now();
      } else if (!val && this.paused) {
        this.paused = false;
        this.pausedAccum += performance.now() - this.pauseStartedAt;
        this.lastTime = performance.now();
      }
    }

    showBanner(text, duration = 2.0) {
      this.bannerText = text;
      this.bannerTimer = duration;
    }

    getDifficultyConfig() {
      return DIFFICULTIES[this.settings.difficulty] || DIFFICULTIES.pilot;
    }

    getElapsedMinutes() {
      const pauseOffset = this.paused ? performance.now() - this.pauseStartedAt : 0;
      const ms = Math.max(1000, performance.now() - this.startTimestamp - this.pausedAccum - pauseOffset);
      return ms / 60000;
    }

    getWpm() {
      return Math.round((this.correctChars / 5) / this.getElapsedMinutes());
    }

    getAccuracy() {
      if (this.totalKeystrokes === 0) return 100;
      return Math.round((this.correctChars / this.totalKeystrokes) * 100);
    }

    getMultiplier() {
      if (this.combo >= 40) return 5;
      if (this.combo >= 25) return 4;
      if (this.combo >= 14) return 3;
      if (this.combo >= 6) return 2;
      return 1;
    }

    pickWordForWave(tierOverride = null) {
      const pack = TA.Words.WORD_PACKS[this.settings.pack] || TA.Words.WORD_PACKS.es_general;
      let pool = pack.tier1;
      if (tierOverride === 2 || (!tierOverride && this.wave >= 2 && Math.random() < 0.55)) {
        pool = pack.tier2;
      }
      if (tierOverride === 3 || (!tierOverride && this.wave >= 4 && Math.random() < 0.45)) {
        pool = pack.tier3;
      }

      // Avoid duplicate starting letters on screen when possible so lock-on stays crisp
      const activeStarts = new Set(
        this.enemies.map((e) => TA.Words.normalizeForFlexible((e.word[0] || "").toLowerCase()))
      );
      for (let tries = 0; tries < 10; tries++) {
        const candidate = TA.Words.pickRandom(pool);
        const startNorm = TA.Words.normalizeForFlexible(candidate[0].toLowerCase());
        if (!activeStarts.has(startNorm)) return candidate;
      }
      return TA.Words.pickRandom(pool);
    }

    spawnEnemy() {
      const cfg = this.getDifficultyConfig();
      const isBossWave = this.wave % 4 === 0;

      if (isBossWave && this.waveSpawned === 0) {
        const pack = TA.Words.WORD_PACKS[this.settings.pack] || TA.Words.WORD_PACKS.es_general;
        const segments = [];
        const totalSegments = 4 + Math.min(3, Math.floor(this.wave / 4));
        for (let i = 0; i < totalSegments; i++) {
          segments.push(
            i === 0 ? TA.Words.pickRandom(pack.bossPhrases) : this.pickWordForWave(i % 2 === 0 ? 2 : 3)
          );
        }
        const firstWord = segments.shift();
        this.enemies.push({
          id: Math.random(),
          isBoss: true,
          isPowerup: false,
          x: this.width * 0.5,
          y: -40,
          vx: 26,
          speed: cfg.speed * 0.34,
          word: firstWord,
          queue: segments,
          maxSegments: totalSegments,
          typedCount: 0,
          hitFlash: 0,
          errorFlash: 0,
          minionTimer: 3.4,
          radius: 34,
        });
        this.waveSpawned = this.waveTotal;
        TA.Audio.playBossAlert();
        this.showBanner(`⚠️ JEFE DETECTADO — OLEADA ${this.wave}`, 2.6);
        return;
      }

      const isPowerup = Math.random() < 0.14;
      const word = this.pickWordForWave(isPowerup ? 2 : null);
      const margin = 78;
      const x = margin + Math.random() * Math.max(80, this.width - margin * 2);
      const speedVariance = 0.85 + Math.random() * 0.35;
      const waveFactor = 1 + (this.wave - 1) * 0.08;

      this.enemies.push({
        id: Math.random(),
        isBoss: false,
        isPowerup,
        x,
        y: -24,
        vx: (Math.random() - 0.5) * 18,
        speed: cfg.speed * speedVariance * waveFactor * (isPowerup ? 1.08 : 1),
        word,
        queue: [],
        typedCount: 0,
        hitFlash: 0,
        errorFlash: 0,
        radius: isPowerup ? 18 : word.length >= 9 ? 22 : 16,
      });
      this.waveSpawned += 1;
    }

    spawnBossMinion(boss) {
      const pack = TA.Words.WORD_PACKS[this.settings.pack] || TA.Words.WORD_PACKS.es_general;
      const word = TA.Words.pickRandom(pack.tier1);
      const cfg = this.getDifficultyConfig();
      const offsetX = (Math.random() - 0.5) * 140;
      this.enemies.push({
        id: Math.random(),
        isBoss: false,
        isPowerup: false,
        x: Math.max(60, Math.min(this.width - 60, boss.x + offsetX)),
        y: boss.y + 30,
        vx: (Math.random() - 0.5) * 28,
        speed: cfg.speed * 1.05,
        word,
        queue: [],
        typedCount: 0,
        hitFlash: 0,
        errorFlash: 0,
        radius: 14,
      });
    }

    update(dt) {
      const timeScale = this.slowMoTimer > 0 ? 0.38 : 1;
      if (this.slowMoTimer > 0) this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      if (this.novaFlash > 0) this.novaFlash = Math.max(0, this.novaFlash - dt * 1.8);
      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.turretRecoil > 0) this.turretRecoil = Math.max(0, this.turretRecoil - dt * 35);

      // Stars parallax
      this.stars.forEach((s) => {
        s.y += s.speed * dt * (this.slowMoTimer > 0 ? 0.4 : 1);
        if (s.y > 1) {
          s.y = 0;
          s.x = Math.random();
        }
      });

      const cfg = this.getDifficultyConfig();

      // Spawning
      if (this.waveSpawned < this.waveTotal && this.enemies.length < cfg.maxEnemies) {
        this.spawnTimer -= dt * timeScale;
        if (this.spawnTimer <= 0) {
          this.spawnEnemy();
          const waveSpeedup = Math.max(0.58, 1 - (this.wave - 1) * 0.05);
          this.spawnTimer = cfg.spawnInterval * waveSpeedup;
        }
      }

      // Check wave clear
      if (this.waveSpawned >= this.waveTotal && this.enemies.length === 0) {
        this.wave += 1;
        this.waveSpawned = 0;
        const nextIsBossWave = this.wave % 4 === 0;
        this.waveTotal = nextIsBossWave ? 8 + this.wave : 8 + this.wave * 2;
        this.spawnTimer = 1.1;
        TA.Audio.playLevelUp();
        this.showBanner(`⚡ OLEADA ${this.wave}`, 2.0);
        this.syncHud();
      }

      const shieldY = this.height - 46;
      const turretX = this.width / 2;
      const turretY = this.height - 28;

      // Update enemies
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        e.y += e.speed * dt * timeScale;
        e.x += e.vx * dt * timeScale;

        if (e.x < 68 || e.x > this.width - 68) {
          e.vx *= -1;
          e.x = Math.max(68, Math.min(this.width - 68, e.x));
        }

        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
        if (e.errorFlash > 0) e.errorFlash = Math.max(0, e.errorFlash - dt * 4);

        if (e.isBoss && e.y > 60 && this.enemies.length < 5) {
          e.minionTimer -= dt * timeScale;
          if (e.minionTimer <= 0) {
            e.minionTimer = 3.8;
            this.spawnBossMinion(e);
          }
        }

        // Impact on player shield
        if (e.y >= shieldY - 10) {
          const dmg = e.isBoss ? 40 : cfg.damage;
          this.shield = Math.max(0, this.shield - dmg);
          this.combo = 0;
          if (this.lockedEnemy === e) this.lockedEnemy = null;
          this.enemies.splice(i, 1);

          this.emitExplosion(e.x, shieldY - 8, "#ff4757", 20);
          this.addFloatingText(`-${dmg}% ESCUDO`, e.x, shieldY - 24, "#ff4757");
          TA.Audio.playPlayerHit();
          if (this.settings.screenShake) this.shakeTimer = 0.25;

          if (this.shield <= 0) {
            this.finishRun();
            return;
          }
        }
      }

      // Smoothly rotate turret toward locked target (or lowest enemy)
      const aimTarget = this.lockedEnemy || this.getLowestEnemy();
      if (aimTarget) {
        const targetAngle = Math.atan2(aimTarget.y - turretY, aimTarget.x - turretX);
        this.turretAngle = targetAngle;
      }

      // Lasers
      for (let i = this.lasers.length - 1; i >= 0; i--) {
        const l = this.lasers[i];
        l.life -= dt * 6;
        if (l.life <= 0) this.lasers.splice(i, 1);
      }

      // Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= dt * 2.1;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      // Floating texts
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 36 * dt;
        ft.life -= dt * 1.1;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }

      this.syncHud();
      this.updateNextHint();
    }

    getLowestEnemy() {
      if (this.enemies.length === 0) return null;
      let best = this.enemies[0];
      for (let i = 1; i < this.enemies.length; i++) {
        if (this.enemies[i].y > best.y) best = this.enemies[i];
      }
      return best;
    }

    handleChar(char) {
      if (!this.active || this.paused) return;
      this.totalKeystrokes += 1;
      const accentMode = this.settings.accents || "flexible";

      if (!this.lockedEnemy || !this.enemies.includes(this.lockedEnemy)) {
        this.lockedEnemy = null;
        // Find matching starting character, preferring lowest (closest) enemy
        let bestMatch = null;
        for (const e of this.enemies) {
          const expected = e.word[e.typedCount];
          if (TA.Words.matchChar(char, expected, accentMode)) {
            if (!bestMatch || e.y > bestMatch.y) {
              bestMatch = e;
            }
          }
        }

        if (bestMatch) {
          this.lockedEnemy = bestMatch;
          this.processCorrectHit(bestMatch, bestMatch.word[bestMatch.typedCount]);
        } else {
          const fallback = this.getLowestEnemy();
          if (fallback) {
            TA.Storage.recordKeyResult(fallback.word[fallback.typedCount], false);
          }
          this.registerTypo(null, char);
        }
        return;
      }

      const expected = this.lockedEnemy.word[this.lockedEnemy.typedCount];
      if (TA.Words.matchChar(char, expected, accentMode)) {
        this.processCorrectHit(this.lockedEnemy, expected);
      } else {
        TA.Storage.recordKeyResult(expected, false);
        this.registerTypo(this.lockedEnemy, char);
      }
    }

    processCorrectHit(enemy, expectedChar) {
      this.correctChars += 1;
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;

      TA.Storage.recordKeyResult(expectedChar, true);
      if (this.cb.onKeyVisual) this.cb.onKeyVisual(expectedChar, true);

      enemy.typedCount += 1;
      enemy.hitFlash = 1;
      enemy.y = Math.max(-10, enemy.y - (enemy.isBoss ? 2 : 7));

      const turretX = this.width / 2;
      const turretY = this.height - 28;
      this.turretAngle = Math.atan2(enemy.y - turretY, enemy.x - turretX);
      this.turretRecoil = 6;

      const beamColor = enemy.isPowerup ? "#ffb703" : "#00f0ff";
      this.lasers.push({ x1: turretX, y1: turretY, x2: enemy.x, y2: enemy.y, color: beamColor, life: 1 });
      this.emitExplosion(enemy.x, enemy.y, beamColor, 5);

      const cfg = this.getDifficultyConfig();
      const mult = this.getMultiplier();
      this.score += Math.round(12 * mult * cfg.scoreMult);
      this.energy = Math.min(100, this.energy + 4.5);

      TA.Audio.playKeyHit(this.combo);

      if (enemy.typedCount >= enemy.word.length) {
        this.wordsCompleted += 1;
        if (enemy.isBoss && enemy.queue.length > 0) {
          enemy.word = enemy.queue.shift();
          enemy.typedCount = 0;
          const bonus = Math.round(120 * mult * cfg.scoreMult);
          this.score += bonus;
          this.emitExplosion(enemy.x, enemy.y, "#ff2e93", 16);
          this.addFloatingText(`-${1} ESCUDO JEFE +${bonus}`, enemy.x, enemy.y - 24, "#ff2e93");
          TA.Audio.playWordComplete(true);
        } else {
          this.destroyEnemy(enemy);
        }
      }

      this.syncHud();
      this.updateNextHint();
    }

    destroyEnemy(enemy) {
      const idx = this.enemies.indexOf(enemy);
      if (idx !== -1) this.enemies.splice(idx, 1);
      if (this.lockedEnemy === enemy) this.lockedEnemy = null;

      const cfg = this.getDifficultyConfig();
      const mult = this.getMultiplier();
      const basePts = enemy.isBoss ? 650 : enemy.isPowerup ? 160 : 50 + enemy.word.length * 10;
      const pts = Math.round(basePts * mult * cfg.scoreMult);
      this.score += pts;

      const color = enemy.isBoss ? "#ff2e93" : enemy.isPowerup ? "#ffb703" : "#10e898";
      this.emitExplosion(enemy.x, enemy.y, color, enemy.isBoss ? 48 : 22);
      this.addFloatingText(`+${pts}`, enemy.x, enemy.y - 16, color);
      TA.Audio.playExplosion(enemy.isBoss);

      if (enemy.isPowerup) {
        this.slowMoTimer = 4.5;
        this.shield = Math.min(100, this.shield + 15);
        this.addFloatingText("⏱ CÁMARA LENTA +15% ESCUDO", enemy.x, enemy.y - 36, "#ffb703");
        TA.Audio.playWordComplete(true);
      }

      if (enemy.isBoss && this.settings.screenShake) {
        this.shakeTimer = 0.3;
      }
    }

    registerTypo(enemy, typedChar) {
      this.combo = 0;
      if (enemy) enemy.errorFlash = 1;
      if (this.cb.onKeyVisual) this.cb.onKeyVisual(typedChar, false);
      TA.Audio.playKeyError();
      if (this.settings.screenShake) this.shakeTimer = 0.09;
      this.syncHud();
    }

    unlockTarget() {
      if (!this.active || this.paused) return;
      this.lockedEnemy = null;
      this.updateNextHint();
    }

    triggerSpecial() {
      if (!this.active || this.paused) return false;
      if (this.energy < 100) return false;

      this.energy = 0;
      this.novaFlash = 1;
      if (this.settings.screenShake) this.shakeTimer = 0.35;
      TA.Audio.playNova();
      this.showBanner("⚡ ¡ONDA NOVA DETONADA!", 1.8);

      const snapshot = [...this.enemies];
      snapshot.forEach((e) => {
        if (e.isBoss) {
          if (e.queue.length > 0) {
            e.word = e.queue.shift();
            e.typedCount = 0;
            this.emitExplosion(e.x, e.y, "#00f0ff", 24);
          } else {
            this.destroyEnemy(e);
          }
        } else {
          this.destroyEnemy(e);
        }
      });

      this.syncHud();
      this.updateNextHint();
      return true;
    }

    emitExplosion(x, y, color, count = 16) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random() * 220;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.8 + Math.random() * 3.2,
          color,
          life: 0.7 + Math.random() * 0.5,
        });
      }
    }

    addFloatingText(text, x, y, color) {
      this.floatingTexts.push({ text, x, y, color, life: 1 });
    }

    updateNextHint() {
      if (!this.cb.onNextChar) return;
      const target = this.lockedEnemy || this.getLowestEnemy();
      const ch = target ? target.word[target.typedCount] : null;
      this.cb.onNextChar(ch);

      if (this.lockIndicatorEl && this.lockTextEl) {
        if (this.lockedEnemy) {
          this.lockIndicatorEl.classList.add("locked");
          this.lockTextEl.textContent = `Blanco fijado: "${this.lockedEnemy.word}" (ESC suelta)`;
        } else {
          this.lockIndicatorEl.classList.remove("locked");
          this.lockTextEl.textContent = "Escribe la 1.ª letra de cualquier nave";
        }
      }
    }

    syncHud() {
      if (this.waveBadgeEl) {
        const isBoss = this.wave % 4 === 0;
        this.waveBadgeEl.textContent = isBoss ? `⚠️ OLEADA ${this.wave} (JEFE)` : `OLEADA ${this.wave}`;
      }
      if (this.novaBannerEl) {
        this.novaBannerEl.classList.toggle("hidden", this.energy < 100);
      }
      if (this.cb.onHudUpdate) {
        this.cb.onHudUpdate({
          score: this.score,
          wpm: this.getWpm(),
          accuracy: this.getAccuracy(),
          combo: this.combo,
          multiplier: this.getMultiplier(),
          energy: Math.round(this.energy),
          energyLabel: "ONDA NOVA",
          health: Math.round(this.shield),
          healthLabel: "ESCUDO",
        });
      }
    }

    finishRun() {
      const result = {
        mode: "arcade",
        won: false,
        score: this.score,
        wpm: this.getWpm(),
        accuracy: this.getAccuracy(),
        maxCombo: this.maxCombo,
        words: this.wordsCompleted,
        wave: this.wave,
      };
      this.stop();
      if (this.cb.onGameOver) this.cb.onGameOver(result);
    }

    drawIdleFrame() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      this.drawBackground(ctx);
      this.drawShieldAndTurret(ctx);
    }

    drawBackground(ctx) {
      // Subtle cyber grid
      ctx.save();
      ctx.strokeStyle = "rgba(0, 240, 255, 0.05)";
      ctx.lineWidth = 1;
      const step = 48;
      for (let x = 0; x < this.width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
        ctx.stroke();
      }
      for (let y = 0; y < this.height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
        ctx.stroke();
      }

      // Stars
      this.stars.forEach((s) => {
        ctx.fillStyle = `rgba(215, 236, 255, ${s.alpha})`;
        ctx.fillRect(s.x * this.width, s.y * this.height, s.size, s.size);
      });

      if (this.slowMoTimer > 0) {
        ctx.fillStyle = "rgba(255, 183, 3, 0.06)";
        ctx.fillRect(0, 0, this.width, this.height);
      }
      ctx.restore();
    }

    drawShieldAndTurret(ctx) {
      const shieldY = this.height - 46;
      const cx = this.width / 2;
      const cy = this.height - 22;

      ctx.save();
      // Defense shield line
      const grad = ctx.createLinearGradient(0, shieldY, this.width, shieldY);
      const shieldColor = this.shield > 30 ? "0, 240, 255" : "255, 71, 87";
      grad.addColorStop(0, `rgba(${shieldColor}, 0.05)`);
      grad.addColorStop(0.5, `rgba(${shieldColor}, 0.55)`);
      grad.addColorStop(1, `rgba(${shieldColor}, 0.05)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(16, shieldY);
      ctx.lineTo(this.width - 16, shieldY);
      ctx.stroke();

      // Turret base
      ctx.translate(cx, cy);
      ctx.fillStyle = "#101b33";
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 18, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Turret barrel
      ctx.rotate(this.turretAngle);
      const recoil = this.turretRecoil;
      ctx.fillStyle = "#00f0ff";
      ctx.fillRect(8 - recoil, -3.5, 22, 7);
      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.clearRect(0, 0, this.width, this.height);

      if (this.shakeTimer > 0) {
        const mag = 5;
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      this.drawBackground(ctx);
      this.drawShieldAndTurret(ctx);

      // Lasers
      this.lasers.forEach((l) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, l.life);
        ctx.strokeStyle = l.color;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = l.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();
        ctx.restore();
      });

      // Enemies
      this.enemies.forEach((e) => this.drawEnemy(ctx, e));

      // Particles
      this.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Floating Texts
      ctx.save();
      ctx.font = "bold 14px Consolas, monospace";
      ctx.textAlign = "center";
      this.floatingTexts.forEach((ft) => {
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      });
      ctx.restore();

      // Nova flash overlay
      if (this.novaFlash > 0) {
        ctx.fillStyle = `rgba(0, 240, 255, ${this.novaFlash * 0.28})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      // Wave / Slow-Mo banner
      if (this.bannerTimer > 0 && this.bannerText) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.bannerTimer * 1.4);
        ctx.font = "800 22px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "#00f0ff";
        ctx.shadowBlur = 16;
        ctx.fillText(this.bannerText, this.width / 2, this.height * 0.42);
        ctx.restore();
      }

      ctx.restore();
    }

    drawEnemy(ctx, e) {
      const isLocked = this.lockedEnemy === e;
      ctx.save();

      // Ship shape
      const shipColor = e.errorFlash > 0
        ? "#ff4757"
        : e.hitFlash > 0
          ? "#ffffff"
          : e.isBoss
            ? "#ff2e93"
            : e.isPowerup
              ? "#ffb703"
              : isLocked
                ? "#00f0ff"
                : "#6e8efb";

      ctx.translate(e.x, e.y);

      if (isLocked) {
        ctx.strokeStyle = "rgba(0, 240, 255, 0.75)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw hull
      ctx.fillStyle = "rgba(11, 18, 36, 0.9)";
      ctx.strokeStyle = shipColor;
      ctx.lineWidth = e.isBoss ? 3 : 2;
      ctx.beginPath();
      if (e.isBoss) {
        ctx.moveTo(0, 24);
        ctx.lineTo(32, 4);
        ctx.lineTo(22, -20);
        ctx.lineTo(-22, -20);
        ctx.lineTo(-32, 4);
      } else {
        ctx.moveTo(0, 16);
        ctx.lineTo(15, -10);
        ctx.lineTo(0, -4);
        ctx.lineTo(-15, -10);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Boss segments bar
      if (e.isBoss) {
        const remaining = 1 + e.queue.length;
        const barW = 74;
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(-barW / 2, -32, barW, 6);
        ctx.fillStyle = "#ff2e93";
        ctx.fillRect(-barW / 2, -32, barW * (remaining / e.maxSegments), 6);
      }

      // Word label pill above or below ship
      ctx.font = "bold 15px Consolas, 'Courier New', monospace";
      const totalWidth = ctx.measureText(e.word).width;
      const padX = 10;
      const boxW = totalWidth + padX * 2;
      const boxH = 26;
      const boxY = e.isBoss ? 30 : 20;

      ctx.fillStyle = isLocked ? "rgba(7, 22, 40, 0.96)" : "rgba(9, 14, 28, 0.88)";
      ctx.strokeStyle = isLocked ? "#00f0ff" : e.isPowerup ? "#ffb703" : "rgba(142, 163, 199, 0.35)";
      ctx.lineWidth = isLocked ? 2 : 1;

      ctx.beginPath();
      ctx.roundRect(-boxW / 2, boxY, boxW, boxH, 7);
      ctx.fill();
      ctx.stroke();

      // Typed vs Remaining text
      const typed = e.word.slice(0, e.typedCount);
      const rest = e.word.slice(e.typedCount);

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const startX = -totalWidth / 2;
      const textY = boxY + boxH / 2 + 1;

      if (typed) {
        ctx.fillStyle = "#10e898";
        ctx.fillText(typed, startX, textY);
      }
      const typedWidth = ctx.measureText(typed).width;
      ctx.fillStyle = e.errorFlash > 0 ? "#ff6b7a" : "#f0f6ff";
      ctx.fillText(rest, startX + typedWidth, textY);

      ctx.restore();
    }
  }

  TA.ArcadeMode = ArcadeMode;
})();
