(function () {
  const TA = (window.TypingArcade = window.TypingArcade || {});

  class PracticeMode {
    constructor(callbacks) {
      this.cb = callbacks;
      this.active = false;
      this.paused = false;

      this.drillsContainer = document.getElementById("practice-drill-buttons");
      this.titleEl = document.getElementById("practice-drill-title");
      this.descEl = document.getElementById("practice-drill-desc");
      this.progressPctEl = document.getElementById("practice-progress-pct");
      this.streamEl = document.getElementById("practice-prompt-display");
      this.weakInfoEl = document.getElementById("practice-weak-keys-info");
      this.restartBtn = document.getElementById("btn-practice-restart");

      this.currentDrillId = "home_row";
      this.text = "";
      this.cursor = 0;
      this.charError = false;
      this.correctChars = 0;
      this.totalKeystrokes = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.startTime = 0;
      this.settings = { accents: "strict" };

      this.renderDrillButtons();
      if (this.restartBtn) {
        this.restartBtn.addEventListener("click", () => {
          this.loadDrill(this.currentDrillId);
          if (this.cb.onFocusInput) this.cb.onFocusInput();
        });
      }
    }

    renderDrillButtons() {
      if (!this.drillsContainer) return;
      this.drillsContainer.innerHTML = "";
      TA.Words.DRILLS.forEach((drill) => {
        const btn = document.createElement("button");
        btn.className = "drill-btn" + (drill.id === this.currentDrillId ? " active" : "");
        btn.textContent = drill.title;
        btn.dataset.drill = drill.id;
        btn.addEventListener("click", () => {
          this.loadDrill(drill.id);
          if (this.cb.onFocusInput) this.cb.onFocusInput();
        });
        this.drillsContainer.appendChild(btn);
      });
    }

    start(settings, drillId = null) {
      this.settings = { ...this.settings, ...settings };
      this.active = true;
      this.paused = false;
      this.loadDrill(drillId || this.currentDrillId);
    }

    stop() {
      this.active = false;
    }

    setPaused(val) {
      this.paused = Boolean(val);
    }

    loadDrill(drillId) {
      this.currentDrillId = drillId;
      const drill = TA.Words.DRILLS.find((d) => d.id === drillId) || TA.Words.DRILLS[0];
      const weakKeys = TA.Storage.getWeakKeys(6);

      if (this.drillsContainer) {
        this.drillsContainer.querySelectorAll(".drill-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.drill === drill.id);
        });
      }

      if (drill.id === "weak_keys") {
        this.text = TA.Words.buildWeakKeysDrill(weakKeys);
      } else {
        this.text = drill.text;
      }

      if (this.titleEl) this.titleEl.textContent = drill.title;
      if (this.descEl) this.descEl.textContent = drill.desc;
      if (this.weakInfoEl) {
        this.weakInfoEl.textContent = weakKeys.length > 0
          ? "Teclas por reforzar: " + weakKeys.map((w) => w.char.toUpperCase()).join(", ")
          : "Teclas por reforzar: Ninguna registrada aún";
      }

      this.cursor = 0;
      this.charError = false;
      this.correctChars = 0;
      this.totalKeystrokes = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.startTime = 0;

      this.renderText();
      this.syncHud();
      this.updateNextHint();
    }

    handleChar(char) {
      if (!this.active || this.paused) return;
      if (this.cursor >= this.text.length) return;
      if (this.startTime === 0) this.startTime = performance.now();

      const expected = this.text[this.cursor];
      this.totalKeystrokes += 1;

      const accentMode = this.currentDrillId === "accents_enye" ? "strict" : (this.settings.accents || "flexible");
      if (TA.Words.matchChar(char, expected, accentMode)) {
        this.correctChars += 1;
        this.cursor += 1;
        this.charError = false;
        this.combo += 1;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;

        TA.Storage.recordKeyResult(expected, true);
        if (this.cb.onKeyVisual) this.cb.onKeyVisual(expected, true);
        TA.Audio.playKeyHit(this.combo);

        if (this.cursor >= this.text.length) {
          this.renderText();
          this.syncHud();
          TA.Audio.playLevelUp();
          const result = {
            mode: "practice",
            won: true,
            score: Math.round(this.getWpm() * 10 + this.getAccuracy() * 5),
            wpm: this.getWpm(),
            accuracy: this.getAccuracy(),
            maxCombo: this.maxCombo,
            words: this.text.trim().split(/\s+/).length,
          };
          this.active = false;
          if (this.cb.onGameOver) this.cb.onGameOver(result);
          return;
        }
      } else {
        this.charError = true;
        this.combo = 0;
        TA.Storage.recordKeyResult(expected, false);
        if (this.cb.onKeyVisual) this.cb.onKeyVisual(char, false);
        TA.Audio.playKeyError();
      }

      this.renderText();
      this.syncHud();
      this.updateNextHint();
    }

    renderText() {
      if (!this.streamEl) return;
      let html = "";
      for (let i = 0; i < this.text.length; i++) {
        const raw = this.text[i];
        const display = raw === " " ? "&nbsp;" : this.escapeHtml(raw);
        let cls = "ch-pending";
        if (i < this.cursor) cls = "ch-done";
        else if (i === this.cursor) cls = this.charError ? "ch-current ch-err" : "ch-current";
        html += `<span class="${cls}">${display}</span>`;
      }
      this.streamEl.innerHTML = html;

      const pct = this.text.length > 0 ? Math.round((this.cursor / this.text.length) * 100) : 0;
      if (this.progressPctEl) this.progressPctEl.textContent = `${pct}%`;
    }

    escapeHtml(str) {
      return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    getWpm() {
      if (this.startTime === 0) return 0;
      const mins = Math.max(1 / 60, (performance.now() - this.startTime) / 60000);
      return Math.round((this.correctChars / 5) / mins);
    }

    getAccuracy() {
      if (this.totalKeystrokes === 0) return 100;
      return Math.round((this.correctChars / this.totalKeystrokes) * 100);
    }

    updateNextHint() {
      if (this.cb.onNextChar) {
        this.cb.onNextChar(this.text[this.cursor] || null);
      }
    }

    syncHud() {
      const pct = this.text.length > 0 ? Math.round((this.cursor / this.text.length) * 100) : 0;
      if (this.cb.onHudUpdate) {
        this.cb.onHudUpdate({
          score: this.correctChars * 10,
          wpm: this.getWpm(),
          accuracy: this.getAccuracy(),
          combo: this.combo,
          multiplier: 1,
          energy: pct,
          energyLabel: "PROGRESO",
          health: this.getAccuracy(),
          healthLabel: "PRECISIÓN",
        });
      }
    }
  }

  TA.PracticeMode = PracticeMode;
})();
