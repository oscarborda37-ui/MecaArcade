(function () {
  const TA = (window.TypingArcade = window.TypingArcade || {});

  const MODE_META = {
    arcade: {
      badge: "MODO ARCADE INTERACTIVO",
      title: "Invasión Orbital",
      desc: "Naves hostiles descienden hacia tu núcleo energético. Teclea sus palabras para disparar rayos de plasma, acumular combo y desatar la Onda Nova.",
      legend: [
        "<span>🎯</span> Escribe la 1.ª letra para fijar blanco",
        "<span>⚡</span> <strong>ENTER</strong> con 100% energía = Onda Nova",
        "<span>🛡️</span> Naves doradas dan Cámara Lenta + Escudo",
        "<span>👾</span> Jefe espacial cada 4 oleadas",
      ],
    },
    rpg: {
      badge: "COMBATE TÁCTICO POR PALABRAS",
      title: "Duelo RPG Cibernético",
      desc: "Enfréntate a guardianes digitales tecleando frases completas sin errores. Cada palabra aturde al enemigo e inflige daño crítico.",
      legend: [
        "<span>⚔️</span> Completa palabras para atacar y frenar al jefe",
        "<span>🔥</span> <strong>ENTER</strong> con 100% carga = Sobrecarga (+HP)",
        "<span>💥</span> Racha de 12+ teclas activa golpes críticos",
        "<span>⚠️</span> Los fallos aceleran el ataque del enemigo",
      ],
    },
  };

  class AppController {
    constructor() {
      this.currentMode = "arcade";
      this.isComposing = false;
      this.isRunning = false;
      this.isPaused = false;

      // DOM refs
      this.typingInput = document.getElementById("typing-input");
      this.modeTabs = document.querySelectorAll(".mode-tab");
      this.views = {
        arcade: document.getElementById("view-arcade"),
        rpg: document.getElementById("view-rpg"),
        practice: document.getElementById("view-practice"),
      };

      // HUD
      this.hudScoreEl = document.getElementById("hud-score");
      this.hudWpmEl = document.getElementById("hud-wpm");
      this.hudAccEl = document.getElementById("hud-accuracy");
      this.hudComboEl = document.getElementById("hud-combo");
      this.hudEnergyLabelEl = document.getElementById("hud-energy-label");
      this.hudEnergyHintEl = document.getElementById("hud-energy-hint");
      this.hudEnergyBarEl = document.getElementById("hud-energy-bar");
      this.hudHealthLabelEl = document.getElementById("hud-health-label");
      this.hudHealthTextEl = document.getElementById("hud-health-text");
      this.hudHealthBarEl = document.getElementById("hud-health-bar");
      this.pauseBtn = document.getElementById("btn-pause-resume");

      // Header & Controls
      this.rankBadgeEl = document.getElementById("player-rank-badge");
      this.bestScoreEl = document.getElementById("header-best-score");
      this.toggleKeyboardBtn = document.getElementById("btn-toggle-keyboard");
      this.keyboardDockEl = document.getElementById("keyboard-dock");
      this.toggleSoundBtn = document.getElementById("btn-toggle-sound");
      this.soundIconEl = document.getElementById("sound-icon");
      this.openSettingsBtn = document.getElementById("btn-open-settings");

      // Overlays
      this.startOverlay = document.getElementById("start-overlay");
      this.startBadgeEl = document.getElementById("start-mode-badge");
      this.startTitleEl = document.getElementById("start-title");
      this.startDescEl = document.getElementById("start-desc");
      this.startLegendEl = document.getElementById("start-mechanics-legend");
      this.startBtn = document.getElementById("btn-start-game");

      this.diffSelect = document.getElementById("select-difficulty");
      this.packSelect = document.getElementById("select-pack");
      this.accentsSelect = document.getElementById("select-accents");

      this.pauseOverlay = document.getElementById("pause-overlay");
      this.resumeBtn = document.getElementById("btn-resume-game");
      this.restartFromPauseBtn = document.getElementById("btn-restart-from-pause");
      this.quitMenuBtn = document.getElementById("btn-quit-to-menu");

      this.resultsOverlay = document.getElementById("results-overlay");
      this.resultsTitleEl = document.getElementById("results-title");
      this.resultsSubEl = document.getElementById("results-subtitle");
      this.resultsGradeEl = document.getElementById("results-grade");
      this.resScoreEl = document.getElementById("res-score");
      this.resWpmEl = document.getElementById("res-wpm");
      this.resAccEl = document.getElementById("res-acc");
      this.resComboEl = document.getElementById("res-combo");
      this.resNewRecordEl = document.getElementById("res-new-record");
      this.resWeakListEl = document.getElementById("results-weak-keys-list");
      this.playAgainBtn = document.getElementById("btn-play-again");
      this.trainWeakBtn = document.getElementById("btn-train-weak");
      this.resultsMenuBtn = document.getElementById("btn-results-menu");

      this.settingsOverlay = document.getElementById("settings-overlay");
      this.closeSettingsBtn = document.getElementById("btn-close-settings");
      this.volRange = document.getElementById("set-sound-volume");
      this.showFingersCheck = document.getElementById("set-show-fingers");
      this.screenShakeCheck = document.getElementById("set-screen-shake");
      this.resetStatsBtn = document.getElementById("btn-reset-stats");

      // Modules
      this.keyboard = new TA.VirtualKeyboard(document.getElementById("virtual-keyboard"));
      const modeCallbacks = {
        onHudUpdate: (hud) => this.updateHud(hud),
        onNextChar: (ch) => this.keyboard.highlightTarget(ch),
        onKeyVisual: (ch, hit) => this.keyboard.flashKey(ch, hit),
        onGameOver: (res) => this.showResults(res),
        onFocusInput: () => this.focusInput(),
      };

      this.modes = {
        arcade: new TA.ArcadeMode(document.getElementById("arcade-canvas"), modeCallbacks),
        rpg: new TA.RpgMode(modeCallbacks),
        practice: new TA.PracticeMode(modeCallbacks),
      };

      this.applySavedSettings();
      this.bindEvents();
      this.syncHeaderStats();
      this.selectMode("arcade");
    }

    applySavedSettings() {
      const s = TA.Storage.data.settings;
      TA.Audio.setEnabled(s.soundEnabled);
      TA.Audio.setVolume(s.volume);

      if (this.diffSelect) this.diffSelect.value = s.difficulty;
      if (this.packSelect) this.packSelect.value = s.pack;
      if (this.accentsSelect) this.accentsSelect.value = s.accents;

      if (this.volRange) this.volRange.value = Math.round(s.volume * 100);
      if (this.showFingersCheck) this.showFingersCheck.checked = s.showFingers;
      if (this.screenShakeCheck) this.screenShakeCheck.checked = s.screenShake;

      this.keyboard.setShowFingers(s.showFingers);
      this.setKeyboardVisible(s.showKeyboard);
      this.updateSoundButton();
    }

    bindEvents() {
      // Mode tabs
      this.modeTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          this.selectMode(tab.dataset.mode);
        });
      });

      // Config dropdowns
      [this.diffSelect, this.packSelect, this.accentsSelect].forEach((sel) => {
        if (!sel) return;
        sel.addEventListener("change", () => {
          TA.Storage.updateSettings({
            difficulty: this.diffSelect.value,
            pack: this.packSelect.value,
            accents: this.accentsSelect.value,
          });
        });
      });

      // Start / Pause / Results buttons
      this.startBtn.addEventListener("click", () => this.startCurrentMode());
      this.pauseBtn.addEventListener("click", () => this.togglePause());
      this.resumeBtn.addEventListener("click", () => this.setPaused(false));
      this.restartFromPauseBtn.addEventListener("click", () => {
        this.hideOverlays();
        this.startCurrentMode();
      });
      this.quitMenuBtn.addEventListener("click", () => {
        this.stopAllModes();
        this.showStartOverlay();
      });

      this.playAgainBtn.addEventListener("click", () => {
        this.hideOverlays();
        this.startCurrentMode();
      });
      this.trainWeakBtn.addEventListener("click", () => {
        this.hideOverlays();
        this.selectMode("practice", "weak_keys");
      });
      this.resultsMenuBtn.addEventListener("click", () => {
        this.hideOverlays();
        if (this.currentMode === "practice") {
          this.modes.practice.start(this.getConfig());
        } else {
          this.showStartOverlay();
        }
      });

      // Keyboard dock & sound
      this.toggleKeyboardBtn.addEventListener("click", () => {
        const next = !TA.Storage.data.settings.showKeyboard;
        TA.Storage.updateSettings({ showKeyboard: next });
        this.setKeyboardVisible(next);
        this.focusInputIfActive();
      });

      this.toggleSoundBtn.addEventListener("click", () => {
        const next = !TA.Storage.data.settings.soundEnabled;
        TA.Storage.updateSettings({ soundEnabled: next });
        TA.Audio.setEnabled(next);
        this.updateSoundButton();
        this.focusInputIfActive();
      });

      // Settings modal
      this.openSettingsBtn.addEventListener("click", () => {
        if (this.isRunning && !this.isPaused) this.setPaused(true);
        this.settingsOverlay.classList.remove("hidden");
      });

      this.closeSettingsBtn.addEventListener("click", () => {
        TA.Storage.updateSettings({
          volume: Number(this.volRange.value) / 100,
          showFingers: this.showFingersCheck.checked,
          screenShake: this.screenShakeCheck.checked,
        });
        TA.Audio.setVolume(TA.Storage.data.settings.volume);
        this.keyboard.setShowFingers(TA.Storage.data.settings.showFingers);
        this.settingsOverlay.classList.add("hidden");
        this.focusInputIfActive();
      });

      this.resetStatsBtn.addEventListener("click", () => {
        TA.Storage.reset();
        this.applySavedSettings();
        this.syncHeaderStats();
        this.settingsOverlay.classList.add("hidden");
        if (this.currentMode === "practice") {
          this.modes.practice.loadDrill(this.modes.practice.currentDrillId);
        }
      });

      // Clicking stage refocuses hidden input
      document.querySelector(".stage-container").addEventListener("click", (e) => {
        if (e.target.closest("button, select, input, .modal-card")) return;
        this.focusInputIfActive();
      });

      // Hidden input events (handles Spanish dead keys and IME properly)
      this.typingInput.addEventListener("compositionstart", () => {
        this.isComposing = true;
      });

      this.typingInput.addEventListener("compositionend", (e) => {
        this.isComposing = false;
        const text = this.typingInput.value || e.data || "";
        this.typingInput.value = "";
        this.dispatchString(text);
      });

      this.typingInput.addEventListener("input", (e) => {
        if (this.isComposing || e.isComposing) return;
        const text = this.typingInput.value;
        this.typingInput.value = "";
        if (text) {
          this.dispatchString(text);
        }
      });

      this.typingInput.addEventListener("blur", () => {
        if (this.isRunning && !this.isPaused && this.noOverlayOpen()) {
          setTimeout(() => {
            if (this.isRunning && !this.isPaused && this.noOverlayOpen()) {
              const activeTag = document.activeElement ? document.activeElement.tagName : "";
              if (!["SELECT", "INPUT", "BUTTON"].includes(activeTag)) {
                this.focusInput();
              }
            }
          }, 40);
        }
      });

      // Global shortcut & special keys
      window.addEventListener("keydown", (e) => {
        if (e.key === "F2") {
          e.preventDefault();
          this.toggleKeyboardBtn.click();
          return;
        }

        if (!this.settingsOverlay.classList.contains("hidden")) {
          if (e.key === "Escape") this.closeSettingsBtn.click();
          return;
        }

        if (!this.startOverlay.classList.contains("hidden")) {
          const tag = document.activeElement ? document.activeElement.tagName : "";
          if (e.key === "Enter" || (e.key === " " && tag !== "SELECT")) {
            e.preventDefault();
            this.startCurrentMode();
          }
          return;
        }

        if (!this.resultsOverlay.classList.contains("hidden")) {
          if (e.key === "Enter") {
            e.preventDefault();
            this.playAgainBtn.click();
          }
          return;
        }

        if (!this.pauseOverlay.classList.contains("hidden")) {
          if (e.key === "Escape" || e.key === "Enter") {
            e.preventDefault();
            this.setPaused(false);
          }
          return;
        }

        // During active play
        if (e.key === "Tab") {
          if (this.currentMode === "arcade" && this.isRunning) {
            e.preventDefault();
            this.modes.arcade.unlockTarget();
          }
          return;
        }

        if (e.key === "Escape") {
          e.preventDefault();
          if (this.currentMode === "arcade" && this.modes.arcade.lockedEnemy) {
            this.modes.arcade.unlockTarget();
          } else if (this.isRunning && this.currentMode !== "practice") {
            this.togglePause();
          }
          return;
        }

        if (e.key === "Enter") {
          if (this.isRunning && !this.isPaused) {
            if (this.currentMode === "arcade") {
              e.preventDefault();
              this.modes.arcade.triggerSpecial();
            } else if (this.currentMode === "rpg") {
              e.preventDefault();
              this.modes.rpg.triggerSpecial();
            }
          }
          return;
        }

        if (e.key === " " && document.activeElement !== this.typingInput) {
          const tag = document.activeElement ? document.activeElement.tagName : "";
          if (!["SELECT", "BUTTON", "INPUT"].includes(tag)) {
            e.preventDefault();
          }
        }

        // Ensure hidden input catches printable typing even if focus moved away
        if (
          this.isRunning &&
          !this.isPaused &&
          document.activeElement !== this.typingInput &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey
        ) {
          const tag = document.activeElement ? document.activeElement.tagName : "";
          if (!["SELECT", "INPUT"].includes(tag)) {
            if (e.key === "Dead" || e.key === "Process" || e.isComposing) {
              this.focusInput();
            } else if (e.key && e.key.length === 1) {
              e.preventDefault();
              this.focusInput();
              this.dispatchString(e.key);
            } else {
              this.focusInput();
            }
          }
        }
      });

      // Allow clicking virtual keyboard keys with mouse/touch during active play
      const kbEl = document.getElementById("virtual-keyboard");
      if (kbEl) {
        kbEl.addEventListener("click", (e) => {
          const keyEl = e.target.closest(".kb-key");
          if (!keyEl || !this.isRunning || this.isPaused) return;
          const code = keyEl.dataset.key;
          if (code === "enter") {
            if (this.currentMode === "arcade") this.modes.arcade.triggerSpecial();
            else if (this.currentMode === "rpg") this.modes.rpg.triggerSpecial();
          } else if (code && code.length === 1) {
            this.dispatchString(code);
          }
          this.focusInputIfActive();
        });
      }

      if (window.ResizeObserver) {
        const stageEl = document.querySelector(".stage-container");
        if (stageEl) {
          this.resizeObserver = new ResizeObserver(() => {
            if (this.currentMode === "arcade") this.modes.arcade.resize();
          });
          this.resizeObserver.observe(stageEl);
        }
      }
    }

    dispatchString(str) {
      if (!this.isRunning || this.isPaused) return;
      const mode = this.modes[this.currentMode];
      if (!mode) return;
      for (const ch of str) {
        mode.handleChar(ch);
      }
    }

    getConfig() {
      return {
        difficulty: this.diffSelect ? this.diffSelect.value : "pilot",
        pack: this.packSelect ? this.packSelect.value : "es_general",
        accents: this.accentsSelect ? this.accentsSelect.value : "flexible",
        screenShake: TA.Storage.data.settings.screenShake,
      };
    }

    selectMode(modeName, optionalDrillId = null) {
      this.stopAllModes();
      this.currentMode = modeName;

      this.modeTabs.forEach((tab) => {
        const active = tab.dataset.mode === modeName;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
      });

      Object.entries(this.views).forEach(([key, el]) => {
        el.classList.toggle("active", key === modeName);
      });

      this.hideOverlays();
      this.keyboard.highlightTarget(null);

      if (modeName === "practice") {
        this.isRunning = true;
        this.isPaused = false;
        this.pauseBtn.disabled = true;
        this.modes.practice.start(this.getConfig(), optionalDrillId);
        this.focusInput();
      } else {
        this.pauseBtn.disabled = true;
        this.showStartOverlay();
        if (modeName === "arcade") {
          this.modes.arcade.resize();
          this.modes.arcade.drawIdleFrame();
        }
      }
    }

    showStartOverlay() {
      const meta = MODE_META[this.currentMode] || MODE_META.arcade;
      this.startBadgeEl.textContent = meta.badge;
      this.startTitleEl.textContent = meta.title;
      this.startDescEl.textContent = meta.desc;
      this.startLegendEl.innerHTML = meta.legend
        .map((item) => `<div class="legend-item">${item}</div>`)
        .join("");

      this.startOverlay.classList.remove("hidden");
      this.pauseBtn.disabled = true;
      this.isRunning = false;
      this.isPaused = false;
      this.updateHud({
        score: 0,
        wpm: 0,
        accuracy: 100,
        combo: 0,
        multiplier: 1,
        energy: 0,
        energyLabel: this.currentMode === "rpg" ? "SOBRECARGA" : "ONDA NOVA",
        health: 100,
        healthLabel: this.currentMode === "rpg" ? "INTEGRIDAD" : "ESCUDO",
      });
    }

    startCurrentMode() {
      this.hideOverlays();
      TA.Audio.ensureContext();
      this.stopAllModes();

      this.isRunning = true;
      this.isPaused = false;
      this.pauseBtn.disabled = this.currentMode === "practice";
      this.pauseBtn.textContent = "⏸ Pausa";

      const cfg = this.getConfig();
      this.modes[this.currentMode].start(cfg);
      this.focusInput();
    }

    stopAllModes() {
      this.isRunning = false;
      this.isPaused = false;
      Object.values(this.modes).forEach((m) => m.stop());
    }

    togglePause() {
      if (!this.isRunning || this.currentMode === "practice") return;
      this.setPaused(!this.isPaused);
    }

    setPaused(val) {
      this.isPaused = Boolean(val);
      const mode = this.modes[this.currentMode];
      if (mode && mode.setPaused) mode.setPaused(this.isPaused);

      this.pauseOverlay.classList.toggle("hidden", !this.isPaused);
      this.pauseBtn.textContent = this.isPaused ? "▶ Seguir" : "⏸ Pausa";
      if (!this.isPaused) this.focusInput();
    }

    hideOverlays() {
      this.startOverlay.classList.add("hidden");
      this.pauseOverlay.classList.add("hidden");
      this.resultsOverlay.classList.add("hidden");
    }

    noOverlayOpen() {
      return (
        this.startOverlay.classList.contains("hidden") &&
        this.pauseOverlay.classList.contains("hidden") &&
        this.resultsOverlay.classList.contains("hidden") &&
        this.settingsOverlay.classList.contains("hidden")
      );
    }

    focusInput() {
      if (!this.typingInput) return;
      this.typingInput.focus({ preventScroll: true });
    }

    focusInputIfActive() {
      if (this.isRunning && !this.isPaused && this.noOverlayOpen()) {
        this.focusInput();
      }
    }

    setKeyboardVisible(visible) {
      if (this.keyboardDockEl) {
        this.keyboardDockEl.classList.toggle("hidden", !visible);
      }
      if (this.toggleKeyboardBtn) {
        this.toggleKeyboardBtn.setAttribute("aria-pressed", visible ? "true" : "false");
      }
      if (this.currentMode === "arcade") {
        requestAnimationFrame(() => this.modes.arcade.resize());
      }
    }

    updateSoundButton() {
      const on = TA.Storage.data.settings.soundEnabled;
      if (this.soundIconEl) this.soundIconEl.textContent = on ? "🔊" : "🔇";
      if (this.toggleSoundBtn) {
        this.toggleSoundBtn.setAttribute("aria-pressed", on ? "true" : "false");
      }
    }

    updateHud(hud) {
      if (this.hudScoreEl) this.hudScoreEl.textContent = hud.score.toLocaleString("es-ES");
      if (this.hudWpmEl) this.hudWpmEl.textContent = hud.wpm;
      if (this.hudAccEl) this.hudAccEl.textContent = `${hud.accuracy}%`;
      if (this.hudComboEl) {
        this.hudComboEl.innerHTML = `x${hud.multiplier} <small>(${hud.combo})</small>`;
      }

      if (this.hudEnergyLabelEl) this.hudEnergyLabelEl.textContent = hud.energyLabel;
      if (this.hudEnergyHintEl) this.hudEnergyHintEl.textContent = `${hud.energy}%`;
      if (this.hudEnergyBarEl) {
        this.hudEnergyBarEl.style.width = `${hud.energy}%`;
        this.hudEnergyBarEl.classList.toggle("full", hud.energy >= 100);
      }

      if (this.hudHealthLabelEl) this.hudHealthLabelEl.textContent = hud.healthLabel;
      if (this.hudHealthTextEl) this.hudHealthTextEl.textContent = `${hud.health}%`;
      if (this.hudHealthBarEl) {
        this.hudHealthBarEl.style.width = `${hud.health}%`;
        this.hudHealthBarEl.classList.toggle("low", hud.health <= 30);
      }
    }

    computeGrade(wpm, accuracy) {
      const composite = wpm * 0.6 + accuracy * 0.55;
      if (accuracy >= 96 && wpm >= 65) return "S";
      if (composite >= 85 && accuracy >= 92) return "A";
      if (composite >= 68) return "B";
      if (composite >= 52) return "C";
      return "D";
    }

    showResults(res) {
      this.isRunning = false;
      this.isPaused = false;
      this.pauseBtn.disabled = true;
      this.keyboard.highlightTarget(null);

      const { isNewRecord, gainedXp } = TA.Storage.recordRun(res);
      this.syncHeaderStats();

      const grade = this.computeGrade(res.wpm, res.accuracy);
      this.resultsGradeEl.textContent = grade;
      this.resultsTitleEl.textContent = res.mode === "practice"
        ? "¡Lección Completada!"
        : res.mode === "rpg"
          ? `Derrotado en Combate ${res.stage}`
          : `Defensa Finalizada (Oleada ${res.wave})`;
      this.resultsSubEl.textContent = `Has ganado +${gainedXp} XP y completado ${res.words} palabras.`;

      this.resScoreEl.textContent = res.score.toLocaleString("es-ES");
      this.resWpmEl.textContent = `${res.wpm} PPM`;
      this.resAccEl.textContent = `${res.accuracy}%`;
      this.resComboEl.textContent = res.maxCombo;
      this.resNewRecordEl.classList.toggle("hidden", !isNewRecord);

      const weakKeys = TA.Storage.getWeakKeys(5);
      if (weakKeys.length === 0) {
        this.resWeakListEl.innerHTML = `<span class="chip-ok">¡Excelente control! Sin teclas problemáticas acumuladas.</span>`;
      } else {
        this.resWeakListEl.innerHTML = weakKeys
          .map((w) => {
            const pct = Math.round(w.errorRate * 100);
            return `<span class="weak-chip">Tecla <strong>${w.char.toUpperCase()}</strong> (${w.errors} fallos · ${pct}%)</span>`;
          })
          .join("");
      }

      this.resultsOverlay.classList.remove("hidden");
    }

    syncHeaderStats() {
      if (this.rankBadgeEl) this.rankBadgeEl.textContent = TA.Storage.getRankName();
      if (this.bestScoreEl) {
        this.bestScoreEl.textContent = (TA.Storage.data.bestScore || 0).toLocaleString("es-ES");
      }
    }
  }

  function bootApp() {
    if (!TA.App) {
      TA.App = new AppController();
    }
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", bootApp);
  } else {
    bootApp();
  }
})();
