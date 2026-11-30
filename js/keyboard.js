(function () {
  const TA = (window.TypingArcade = window.TypingArcade || {});

  const ROWS = [
    [
      { code: "1", label: "1", zone: "pinky" },
      { code: "2", label: "2", zone: "pinky" },
      { code: "3", label: "3", zone: "ring" },
      { code: "4", label: "4", zone: "middle" },
      { code: "5", label: "5", zone: "index-l" },
      { code: "6", label: "6", zone: "index-l" },
      { code: "7", label: "7", zone: "index-r" },
      { code: "8", label: "8", zone: "index-r" },
      { code: "9", label: "9", zone: "middle" },
      { code: "0", label: "0", zone: "ring" },
      { code: "-", label: "-", zone: "pinky" },
    ],
    [
      { code: "tab", label: "TAB", zone: "pinky", cls: "wide-15" },
      { code: "q", label: "Q", zone: "pinky" },
      { code: "w", label: "W", zone: "ring" },
      { code: "e", label: "E", zone: "middle" },
      { code: "r", label: "R", zone: "index-l" },
      { code: "t", label: "T", zone: "index-l" },
      { code: "y", label: "Y", zone: "index-r" },
      { code: "u", label: "U", zone: "index-r" },
      { code: "i", label: "I", zone: "middle" },
      { code: "o", label: "O", zone: "ring" },
      { code: "p", label: "P", zone: "pinky" },
      { code: "´", label: "´", zone: "pinky" },
    ],
    [
      { code: "caps", label: "BLOQ", zone: "pinky", cls: "wide-20" },
      { code: "a", label: "A", zone: "pinky" },
      { code: "s", label: "S", zone: "ring" },
      { code: "d", label: "D", zone: "middle" },
      { code: "f", label: "F", zone: "index-l", bump: true },
      { code: "g", label: "G", zone: "index-l" },
      { code: "h", label: "H", zone: "index-r" },
      { code: "j", label: "J", zone: "index-r", bump: true },
      { code: "k", label: "K", zone: "middle" },
      { code: "l", label: "L", zone: "ring" },
      { code: "ñ", label: "Ñ", zone: "pinky" },
      { code: "enter", label: "ENTER", zone: "pinky", cls: "wide-15" },
    ],
    [
      { code: "shift-l", label: "SHIFT", zone: "pinky", cls: "wide-20" },
      { code: "z", label: "Z", zone: "pinky" },
      { code: "x", label: "X", zone: "ring" },
      { code: "c", label: "C", zone: "middle" },
      { code: "v", label: "V", zone: "index-l" },
      { code: "b", label: "B", zone: "index-l" },
      { code: "n", label: "N", zone: "index-r" },
      { code: "m", label: "M", zone: "index-r" },
      { code: ",", label: ",", zone: "middle" },
      { code: ".", label: ".", zone: "ring" },
      { code: ";", label: ";", zone: "pinky" },
      { code: "shift-r", label: "SHIFT", zone: "pinky", cls: "wide-15" },
    ],
    [
      { code: " ", label: "ESPACIO", zone: "thumb", cls: "space-key" },
    ],
  ];

  const FINGER_LABELS = {
    pinky: { text: "Meñique", color: "#ff5d8f" },
    ring: { text: "Anular", color: "#ffb703" },
    middle: { text: "Medio", color: "#10e898" },
    "index-l": { text: "Índice Izquierdo", color: "#00f0ff" },
    "index-r": { text: "Índice Derecho", color: "#7c8cff" },
    thumb: { text: "Pulgar", color: "#c084fc" },
  };

  const SYMBOL_TO_KEY = {
    "!": "1", "\"": "2", "#": "3", "$": "4", "%": "5", "&": "6", "/": "7", "(": "8", ")": "9", "=": "0",
    "?": "-", "_": "-", ":": ".", ";": ";", ",": ",", ".": ".", "{": "´", "}": "´", "[": "´", "]": "´",
    "<": ",", ">": ".", "+": "´", "*": "´",
  };

  class VirtualKeyboard {
    constructor(containerEl) {
      this.container = containerEl;
      this.keyEls = new Map();
      this.keyZones = new Map();
      this.currentTargetEl = null;
      this.showFingers = true;
      this.nextKeyLabelEl = document.getElementById("next-key-name");
      this.nextFingerLabelEl = document.getElementById("next-finger-name");
      this.fingerDotEl = document.getElementById("finger-dot");
      this.render();
    }

    render() {
      if (!this.container) return;
      this.container.innerHTML = "";
      this.keyEls.clear();
      this.keyZones.clear();

      ROWS.forEach((row) => {
        const rowEl = document.createElement("div");
        rowEl.className = "kb-row";
        row.forEach((item) => {
          const keyEl = document.createElement("div");
          keyEl.className = "kb-key";
          if (item.cls) keyEl.classList.add(item.cls);
          if (this.showFingers && item.zone) keyEl.classList.add(`zone-${item.zone}`);
          if (item.bump) keyEl.classList.add("home-bump");
          keyEl.dataset.key = item.code;
          keyEl.textContent = item.label;
          rowEl.appendChild(keyEl);
          this.keyEls.set(item.code, keyEl);
          this.keyZones.set(item.code, item.zone);
        });
        this.container.appendChild(rowEl);
      });
    }

    setShowFingers(enabled) {
      this.showFingers = Boolean(enabled);
      this.keyEls.forEach((el, code) => {
        const zone = this.keyZones.get(code);
        if (!zone) return;
        el.classList.toggle(`zone-${zone}`, this.showFingers);
      });
    }

    resolveKeyCode(char) {
      if (!char) return null;
      if (char === " ") return " ";
      if (char === "Enter") return "enter";
      const lower = char.toLowerCase();
      if (this.keyEls.has(lower)) return lower;
      const base = TA.Words.normalizeForFlexible(lower);
      if (this.keyEls.has(base)) return base;
      if (SYMBOL_TO_KEY[char]) return SYMBOL_TO_KEY[char];
      return null;
    }

    highlightTarget(char) {
      if (this.currentTargetEl) {
        this.currentTargetEl.classList.remove("target-next");
        this.currentTargetEl = null;
      }

      if (!char) {
        if (this.nextKeyLabelEl) this.nextKeyLabelEl.textContent = "—";
        if (this.nextFingerLabelEl) this.nextFingerLabelEl.textContent = "Posición base";
        if (this.fingerDotEl) this.fingerDotEl.style.background = "#00f0ff";
        return;
      }

      const code = this.resolveKeyCode(char);
      const el = code ? this.keyEls.get(code) : null;
      if (el) {
        el.classList.add("target-next");
        this.currentTargetEl = el;
      }

      const zone = code ? this.keyZones.get(code) : null;
      const finger = zone && FINGER_LABELS[zone] ? FINGER_LABELS[zone] : { text: "Libre", color: "#00f0ff" };

      if (this.nextKeyLabelEl) {
        if (char === " ") {
          this.nextKeyLabelEl.textContent = "ESPACIO";
        } else if (/[áéíóúüÁÉÍÓÚÜ]/.test(char)) {
          const base = TA.Words.normalizeForFlexible(char).toUpperCase();
          this.nextKeyLabelEl.textContent = `${char.toUpperCase()} (´ + ${base})`;
        } else {
          this.nextKeyLabelEl.textContent = char === char.toUpperCase() && /[A-ZÑ]/.test(char)
            ? `SHIFT + ${char}`
            : char.toUpperCase();
        }
      }

      if (this.nextFingerLabelEl) this.nextFingerLabelEl.textContent = finger.text;
      if (this.fingerDotEl) this.fingerDotEl.style.background = finger.color;
    }

    flashKey(char, isHit) {
      const code = this.resolveKeyCode(char);
      const el = code ? this.keyEls.get(code) : null;
      if (!el) return;
      const cls = isHit ? "pressed-hit" : "pressed-miss";
      el.classList.remove("pressed-hit", "pressed-miss");
      // Force reflow for rapid repeated strokes
      void el.offsetWidth;
      el.classList.add(cls);
      setTimeout(() => {
        el.classList.remove(cls);
      }, 140);
    }
  }

  TA.VirtualKeyboard = VirtualKeyboard;
})();
