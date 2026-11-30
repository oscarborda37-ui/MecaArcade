(function () {
  const TA = (window.TypingArcade = window.TypingArcade || {});
  const STORAGE_KEY = "teclado_arcade_v1";

  const DEFAULT_DATA = {
    bestScore: 0,
    bestWpm: 0,
    totalWords: 0,
    xp: 0,
    settings: {
      soundEnabled: true,
      volume: 0.65,
      showKeyboard: true,
      showFingers: true,
      screenShake: true,
      difficulty: "pilot",
      pack: "es_general",
      accents: "flexible",
    },
    keyStats: {},
    history: [],
  };

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  const Storage = {
    data: cloneDefaults(),

    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          this.data = cloneDefaults();
          return this.data;
        }
        const parsed = JSON.parse(raw);
        this.data = {
          ...cloneDefaults(),
          ...parsed,
          settings: {
            ...DEFAULT_DATA.settings,
            ...(parsed.settings || {}),
          },
          keyStats: parsed.keyStats || {},
          history: Array.isArray(parsed.history) ? parsed.history : [],
        };
      } catch (err) {
        this.data = cloneDefaults();
      }
      return this.data;
    },

    save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (err) {
        // Ignore quota/storage errors in restricted contexts
      }
    },

    updateSettings(partial) {
      this.data.settings = {
        ...this.data.settings,
        ...partial,
      };
      this.save();
    },

    recordKeyResult(expectedChar, isCorrect) {
      if (!expectedChar || expectedChar === " ") return;
      const key = expectedChar.toLowerCase();
      if (!this.data.keyStats[key]) {
        this.data.keyStats[key] = { hits: 0, errors: 0 };
      }
      if (isCorrect) {
        this.data.keyStats[key].hits += 1;
      } else {
        this.data.keyStats[key].errors += 1;
      }
    },

    recordRun({ mode, score, wpm, accuracy, words }) {
      let isNewRecord = false;
      if (score > this.data.bestScore) {
        this.data.bestScore = score;
        isNewRecord = true;
      }
      if (wpm > this.data.bestWpm) {
        this.data.bestWpm = wpm;
      }
      this.data.totalWords += words || 0;
      const gainedXp = Math.max(10, Math.round((score || 0) / 25) + (words || 0) * 3);
      this.data.xp += gainedXp;

      this.data.history.unshift({
        mode,
        score,
        wpm,
        accuracy,
        ts: Date.now(),
      });
      if (this.data.history.length > 15) {
        this.data.history.length = 15;
      }
      this.save();
      return { isNewRecord, gainedXp };
    },

    getRankName() {
      const xp = this.data.xp || 0;
      if (xp >= 6000) return "MAESTRO RELÁMPAGO";
      if (xp >= 3000) return "AS CIBERNÉTICO";
      if (xp >= 1500) return "COMANDANTE";
      if (xp >= 600) return "PILOTO ESTELAR";
      if (xp >= 200) return "OPERADOR";
      return "CADETE";
    },

    getWeakKeys(limit = 6) {
      const entries = Object.entries(this.data.keyStats || {});
      return entries
        .map(([char, stat]) => {
          const total = stat.hits + stat.errors;
          const errorRate = total > 0 ? stat.errors / total : 0;
          return {
            char,
            hits: stat.hits,
            errors: stat.errors,
            total,
            errorRate,
          };
        })
        .filter((item) => item.errors >= 2)
        .sort((a, b) => {
          if (b.errorRate !== a.errorRate) return b.errorRate - a.errorRate;
          return b.errors - a.errors;
        })
        .slice(0, limit);
    },

    reset() {
      this.data = cloneDefaults();
      this.save();
    },
  };

  Storage.load();
  TA.Storage = Storage;
})();
