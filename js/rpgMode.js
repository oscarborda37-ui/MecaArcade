(function () {
  const TA = (window.TypingArcade = window.TypingArcade || {});

  const BOSS_NAMES = [
    "CENTINELA DELTA",
    "ESPECTRO BINARIO",
    "HIDRA SINTÁCTICA",
    "GOLEM DE SILICIO",
    "TITÁN CUÁNTICO",
    "NÚCLEO ABISMAL",
  ];

  const DIFF_SPEED = {
    cadet: { atkRate: 7.5, enemyDmg: 12, hpScale: 0.85 },
    pilot: { atkRate: 10.5, enemyDmg: 16, hpScale: 1.0 },
    ace: { atkRate: 14.0, enemyDmg: 20, hpScale: 1.2 },
    nightmare: { atkRate: 18.5, enemyDmg: 25, hpScale: 1.45 },
  };

  class RpgMode {
    constructor(callbacks) {
      this.cb = callbacks;
      this.active = false;
      this.paused = false;
      this.rafId = null;
      this.lastTime = 0;

      this.settings = { difficulty: "pilot", pack: "es_general", accents: "flexible" };

      this.stage = 1;
      this.playerHp = 100;
      this.playerMaxHp = 100;
      this.enemyHp = 120;
      this.enemyMaxHp = 120;
      this.enemyAtk = 0;
      this.fury = 0;

      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.correctChars = 0;
      this.totalKeystrokes = 0;
      this.wordsCompleted = 0;
      this.startTimestamp = 0;
      this.pausedAccum = 0;
      this.pauseStartedAt = 0;

      this.words = [];
      this.wordIdx = 0;
      this.charIdx = 0;
      this.charError = false;
      this.bossAnimPhase = 0;
      this.bossHitFlash = 0;

      // DOM elements
      this.promptEl = document.getElementById("rpg-prompt-display");
      this.ribbonBoxEl = document.getElementById("rpg-ribbon-box");
      this.wordProgressEl = document.getElementById("rpg-word-progress");
      this.stageBadgeEl = document.getElementById("rpg-stage-badge");
      this.furyBannerEl = document.getElementById("rpg-fury-banner");
      this.combatLogEl = document.getElementById("rpg-combat-log");

      this.playerLvlEl = document.getElementById("rpg-player-lvl");
      this.playerHpTextEl = document.getElementById("rpg-player-hp-text");
      this.playerHpBarEl = document.getElementById("rpg-player-hp-bar");
      this.playerFxEl = document.getElementById("rpg-player-fx");
      this.playerCardEl = document.querySelector(".player-card");

      this.enemyNameEl = document.getElementById("rpg-enemy-name");
      this.enemyTierEl = document.getElementById("rpg-enemy-tier");
      this.enemyHpTextEl = document.getElementById("rpg-enemy-hp-text");
      this.enemyHpBarEl = document.getElementById("rpg-enemy-hp-bar");
      this.enemyAtkTextEl = document.getElementById("rpg-enemy-atk-text");
      this.enemyAtkBarEl = document.getElementById("rpg-enemy-atk-bar");
      this.enemyFxEl = document.getElementById("rpg-enemy-fx");
      this.enemyCardEl = document.querySelector(".enemy-card");
      this.bossCanvas = document.getElementById("rpg-boss-canvas");
      this.bossCtx = this.bossCanvas ? this.bossCanvas.getContext("2d") : null;
    }

    start(settings) {
      this.settings = { ...this.settings, ...settings };
      this.stage = 1;
      this.playerHp = 100;
      this.playerMaxHp = 100;
      this.fury = 0;
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.correctChars = 0;
      this.totalKeystrokes = 0;
      this.wordsCompleted = 0;
      this.startTimestamp = performance.now();
      this.pausedAccum = 0;
      this.pauseStartedAt = 0;
      this.active = true;
      this.paused = false;

      this.setupEnemy(1);
      this.loadNextPhrase();
      this.syncHud();

      this.lastTime = performance.now();
      if (this.rafId) cancelAnimationFrame(this.rafId);
      const tick = (now) => {
        if (!this.active) return;
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        if (!this.paused) {
          this.update(dt);
        }
        this.drawBossSprite(dt);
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

    setupEnemy(stage) {
      const cfg = DIFF_SPEED[this.settings.difficulty] || DIFF_SPEED.pilot;
      this.enemyMaxHp = Math.round((105 + stage * 42) * cfg.hpScale);
      this.enemyHp = this.enemyMaxHp;
      this.enemyAtk = 0;

      const name = BOSS_NAMES[(stage - 1) % BOSS_NAMES.length];
      if (this.enemyNameEl) this.enemyNameEl.textContent = name;
      if (this.enemyTierEl) this.enemyTierEl.textContent = `AMENAZA ${stage}`;
      if (this.stageBadgeEl) this.stageBadgeEl.textContent = `COMBATE ${stage}`;
      if (this.playerLvlEl) this.playerLvlEl.textContent = `NVL ${stage}`;
      if (this.combatLogEl) {
        this.combatLogEl.textContent = `¡${name} bloquea la órbita! Completa palabras para romper su escudo.`;
      }
    }

    loadNextPhrase() {
      let pool = TA.Words.RPG_PHRASES.es;
      if (this.settings.pack === "en_general") pool = TA.Words.RPG_PHRASES.en;
      if (this.settings.pack === "code_snippets") pool = TA.Words.RPG_PHRASES.code;

      const phrase = TA.Words.pickRandom(pool);
      this.words = phrase.split(" ");
      this.wordIdx = 0;
      this.charIdx = 0;
      this.charError = false;
      this.renderPrompt();
      this.updateNextHint();
    }

    update(dt) {
      const cfg = DIFF_SPEED[this.settings.difficulty] || DIFF_SPEED.pilot;
      const stageBoost = 1 + (this.stage - 1) * 0.1;
      this.enemyAtk += cfg.atkRate * stageBoost * dt;

      if (this.bossHitFlash > 0) this.bossHitFlash = Math.max(0, this.bossHitFlash - dt * 5);

      if (this.enemyAtk >= 100) {
        this.enemyAtk = 0;
        const dmg = cfg.enemyDmg + Math.floor(this.stage * 1.5);
        this.playerHp = Math.max(0, this.playerHp - dmg);
        this.combo = 0;
        this.spawnFloatingDamage(this.playerFxEl, `-${dmg}`, "#ff4757");
        if (this.playerCardEl) {
          this.playerCardEl.classList.remove("hit-shake");
          void this.playerCardEl.offsetWidth;
          this.playerCardEl.classList.add("hit-shake");
        }
        if (this.combatLogEl) {
          this.combatLogEl.textContent = `¡Impacto enemigo de ${dmg} daño! Teclea más rápido para aturdirlo.`;
        }
        TA.Audio.playPlayerHit();

        if (this.playerHp <= 0) {
          this.finishRun();
          return;
        }
      }

      this.syncHud();
    }

    getExpectedChar() {
      const word = this.words[this.wordIdx];
      if (!word) return null;
      if (this.charIdx < word.length) return word[this.charIdx];
      if (this.wordIdx < this.words.length - 1) return " ";
      return null;
    }

    handleChar(char) {
      if (!this.active || this.paused) return;
      const expected = this.getExpectedChar();
      if (!expected) return;

      this.totalKeystrokes += 1;
      const accentMode = this.settings.accents || "flexible";

      if (TA.Words.matchChar(char, expected, accentMode)) {
        this.correctChars += 1;
        this.charError = false;
        this.combo += 1;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;

        TA.Storage.recordKeyResult(expected, true);
        if (this.cb.onKeyVisual) this.cb.onKeyVisual(expected, true);
        TA.Audio.playKeyHit(this.combo);

        const word = this.words[this.wordIdx];
        if (this.charIdx < word.length) {
          this.charIdx += 1;
          if (this.charIdx === word.length && this.wordIdx === this.words.length - 1) {
            // Final word of phrase finished immediately without trailing space
            this.onWordCleared();
            this.loadNextPhrase();
            this.syncHud();
            return;
          }
        } else {
          // Typed space after word
          this.onWordCleared();
          this.wordIdx += 1;
          this.charIdx = 0;
        }

        this.renderPrompt();
        this.updateNextHint();
        this.syncHud();
      } else {
        this.charError = true;
        this.combo = 0;
        this.enemyAtk = Math.min(98, this.enemyAtk + 7);
        TA.Storage.recordKeyResult(expected, false);
        if (this.cb.onKeyVisual) this.cb.onKeyVisual(char, false);
        TA.Audio.playKeyError();

        if (this.ribbonBoxEl) {
          this.ribbonBoxEl.classList.remove("error-flash");
          void this.ribbonBoxEl.offsetWidth;
          this.ribbonBoxEl.classList.add("error-flash");
        }
        this.renderPrompt();
        this.syncHud();
      }
    }

    onWordCleared() {
      this.wordsCompleted += 1;
      const wpm = this.getWpm();
      const isCrit = this.combo >= 12 || wpm >= 55;
      const baseDmg = 13 + Math.min(18, Math.floor(this.combo * 0.7)) + (isCrit ? 8 : 0);

      this.enemyHp = Math.max(0, this.enemyHp - baseDmg);
      this.enemyAtk = Math.max(0, this.enemyAtk - 18);
      this.fury = Math.min(100, this.fury + 16);
      this.bossHitFlash = 1;
      this.score += baseDmg * 5;

      this.spawnFloatingDamage(
        this.enemyFxEl,
        isCrit ? `¡CRÍTICO -${baseDmg}!` : `-${baseDmg}`,
        isCrit ? "#ffb703" : "#00f0ff"
      );

      if (this.enemyCardEl) {
        this.enemyCardEl.classList.remove("hit-shake");
        void this.enemyCardEl.offsetWidth;
        this.enemyCardEl.classList.add("hit-shake");
      }

      TA.Audio.playWordComplete(isCrit);
      if (this.combatLogEl) {
        this.combatLogEl.textContent = isCrit
          ? `⚡ ¡Golpe crítico de ${baseDmg} daño! Enemigo aturdido.`
          : `Ataque certero (-${baseDmg} blindaje).`;
      }

      if (this.enemyHp <= 0) {
        this.defeatEnemy();
      }
    }

    defeatEnemy() {
      this.score += 250 * this.stage;
      this.stage += 1;
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 25);
      TA.Audio.playLevelUp();
      this.spawnFloatingDamage(this.playerFxEl, "+25 INTEGRIDAD", "#10e898");
      this.setupEnemy(this.stage);
    }

    triggerSpecial() {
      if (!this.active || this.paused) return false;
      if (this.fury < 100) return false;

      this.fury = 0;
      const dmg = 55 + this.stage * 8;
      this.enemyHp = Math.max(0, this.enemyHp - dmg);
      this.enemyAtk = 0;
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 20);
      this.bossHitFlash = 1;
      this.score += 320;

      TA.Audio.playNova();
      this.spawnFloatingDamage(this.enemyFxEl, `🔥 ¡SOBRECARGA -${dmg}!`, "#ffb703");
      this.spawnFloatingDamage(this.playerFxEl, "+20 INTEGRIDAD", "#10e898");
      if (this.combatLogEl) {
        this.combatLogEl.textContent = `🔥 ¡Sobrecarga ejecutada! ${dmg} daño masivo y +20 integridad.`;
      }

      if (this.enemyHp <= 0) {
        this.defeatEnemy();
      }
      this.syncHud();
      return true;
    }

    spawnFloatingDamage(layerEl, text, color) {
      if (!layerEl) return;
      const el = document.createElement("div");
      el.className = "floating-dmg";
      el.style.color = color;
      el.textContent = text;
      layerEl.appendChild(el);
      setTimeout(() => el.remove(), 850);
    }

    renderPrompt() {
      if (!this.promptEl) return;
      const html = this.words
        .map((word, wIdx) => {
          const isCurrentWord = wIdx === this.wordIdx;
          const charsHtml = word
            .split("")
            .map((ch, cIdx) => {
              let cls = "ch-pending";
              if (wIdx < this.wordIdx || (isCurrentWord && cIdx < this.charIdx)) {
                cls = "ch-done";
              } else if (isCurrentWord && cIdx === this.charIdx) {
                cls = this.charError ? "ch-current ch-err" : "ch-current";
              }
              return `<span class="${cls}">${this.escapeHtml(ch)}</span>`;
            })
            .join("");

          let spaceHtml = "";
          if (wIdx < this.words.length - 1) {
            const isSpaceCur = isCurrentWord && this.charIdx === word.length;
            const spaceCls = wIdx < this.wordIdx ? "ch-done" : isSpaceCur ? (this.charError ? "ch-current ch-err" : "ch-current") : "ch-pending";
            spaceHtml = `<span class="${spaceCls}">&nbsp;</span>`;
          }

          return `<span class="word-token ${isCurrentWord ? "active-word" : ""}">${charsHtml}${spaceHtml}</span>`;
        })
        .join("");

      this.promptEl.innerHTML = html;
      if (this.wordProgressEl) {
        this.wordProgressEl.textContent = `${this.wordIdx} / ${this.words.length} palabras`;
      }
    }

    escapeHtml(str) {
      return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    updateNextHint() {
      if (this.cb.onNextChar) {
        this.cb.onNextChar(this.getExpectedChar());
      }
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

    syncHud() {
      if (this.playerHpTextEl) this.playerHpTextEl.textContent = `${this.playerHp} / ${this.playerMaxHp}`;
      if (this.playerHpBarEl) {
        this.playerHpBarEl.style.width = `${(this.playerHp / this.playerMaxHp) * 100}%`;
        this.playerHpBarEl.classList.toggle("low", this.playerHp <= 30);
      }

      if (this.enemyHpTextEl) this.enemyHpTextEl.textContent = `${this.enemyHp} / ${this.enemyMaxHp}`;
      if (this.enemyHpBarEl) {
        this.enemyHpBarEl.style.width = `${(this.enemyHp / this.enemyMaxHp) * 100}%`;
      }
      if (this.enemyAtkTextEl) this.enemyAtkTextEl.textContent = `${Math.round(this.enemyAtk)}%`;
      if (this.enemyAtkBarEl) this.enemyAtkBarEl.style.width = `${Math.min(100, this.enemyAtk)}%`;

      if (this.furyBannerEl) this.furyBannerEl.classList.toggle("hidden", this.fury < 100);

      if (this.cb.onHudUpdate) {
        this.cb.onHudUpdate({
          score: this.score,
          wpm: this.getWpm(),
          accuracy: this.getAccuracy(),
          combo: this.combo,
          multiplier: this.combo >= 12 ? 3 : this.combo >= 6 ? 2 : 1,
          energy: Math.round(this.fury),
          energyLabel: "SOBRECARGA",
          health: Math.round(this.playerHp),
          healthLabel: "INTEGRIDAD",
        });
      }
    }

    drawBossSprite(dt) {
      const ctx = this.bossCtx;
      if (!ctx) return;
      this.bossAnimPhase += dt * (1.8 + (this.enemyAtk / 100) * 3);
      const w = this.bossCanvas.width;
      const h = this.bossCanvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w / 2, h / 2 + Math.sin(this.bossAnimPhase) * 4);

      const sides = 4 + ((this.stage - 1) % 4);
      const radius = 32;
      const color = this.bossHitFlash > 0 ? "#ffffff" : this.enemyAtk > 75 ? "#ffb703" : "#ff2e93";

      ctx.rotate(this.bossAnimPhase * 0.45);
      ctx.strokeStyle = color;
      ctx.fillStyle = "rgba(255, 46, 147, 0.16)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const px = Math.cos(a) * radius;
        const py = Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner core
      ctx.rotate(-this.bossAnimPhase * 0.9);
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 2;
      ctx.strokeRect(-12, -12, 24, 24);
      ctx.restore();
    }

    finishRun() {
      const result = {
        mode: "rpg",
        won: false,
        score: this.score,
        wpm: this.getWpm(),
        accuracy: this.getAccuracy(),
        maxCombo: this.maxCombo,
        words: this.wordsCompleted,
        stage: this.stage,
      };
      this.stop();
      if (this.cb.onGameOver) this.cb.onGameOver(result);
    }
  }

  TA.RpgMode = RpgMode;
})();
