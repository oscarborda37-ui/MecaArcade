(function () {
  const TA = (window.TypingArcade = window.TypingArcade || {});

  const WORD_PACKS = {
    es_general: {
      tier1: [
        "sol", "luz", "mar", "red", "voz", "paz", "pan", "sal", "rey", "ley",
        "eco", "era", "ojo", "pie", "flor", "tren", "casa", "luna", "dato", "nube",
        "mano", "paso", "viento", "fuego", "agua", "roca", "mapa", "vela", "mesa",
        "tecla", "nave", "rayo", "zona", "cielo", "dato", "silla", "puerta", "meta",
        "arte", "nota", "faro", "gris", "azul", "verde", "oro", "alto", "lento",
        "puro", "vivo", "ruta", "rama", "hoja", "lago", "canto", "ritmo", "nivel"
      ],
      tier2: [
        "órbita", "teclado", "escudo", "planeta", "estrella", "cometa", "energía",
        "código", "señal", "ráfaga", "impulso", "cráter", "galaxia", "motor",
        "pantalla", "sistema", "velocidad", "precisión", "memoria", "futuro",
        "bosque", "montaña", "océano", "desierto", "horizonte", "brújula",
        "ventana", "sendero", "espejo", "misterio", "triunfo", "batalla",
        "mañana", "sueño", "otoño", "cabaña", "diseño", "español", "música",
        "rápido", "ágil", "fácil", "lógica", "cámara", "número", "público"
      ],
      tier3: [
        "constelación", "relámpago", "navegación", "inteligencia", "propulsión",
        "supernova", "tecnología", "arquitectura", "sincronización", "estrategia",
        "asteroide", "cibernética", "universidad", "creatividad", "observatorio",
        "telemetría", "resistencia", "intergaláctico", "magnetismo", "transformación",
        "electroimán", "comunicación", "exploración", "descubrimiento", "extraordinario",
        "maravilloso", "equilibrio", "pensamiento", "conocimiento", "perseverancia"
      ],
      bossPhrases: [
        "reactor orbital", "escudo de plasma", "núcleo cuántico", "salto hiperespacial",
        "defensa planetaria", "tormenta solar", "código maestro", "impacto crítico"
      ]
    },

    es_tech: {
      tier1: [
        "bit", "byte", "red", "api", "web", "app", "git", "css", "dom", "sql",
        "nube", "nodo", "dato", "hash", "test", "bug", "chip", "link", "ruta",
        "json", "html", "http", "loop", "tipo", "pila", "cola", "rama", "tag"
      ],
      tier2: [
        "variable", "función", "objeto", "arreglo", "servidor", "cliente", "puerto",
        "consulta", "índice", "módulo", "paquete", "archivo", "evento", "estado",
        "promesa", "interfaz", "compilar", "depurar", "desplegar", "formato",
        "memoria", "caché", "sesión", "token", "clave", "sintaxis", "lógica",
        "código", "método", "clase", "herencia", "puntero", "binario"
      ],
      tier3: [
        "algoritmo", "arquitectura", "asíncrono", "concurrencia", "repositorio",
        "microservicio", "autenticación", "renderizado", "optimización",
        "infraestructura", "contenedor", "virtualización", "criptografía",
        "escalabilidad", "automatización", "serialización", "refactorizar",
        "observabilidad", "dependencia", "documentación", "recursividad"
      ],
      bossPhrases: [
        "despliegue continuo", "control de versiones", "base de datos", "flujo asíncrono",
        "código limpio", "prueba unitaria", "estructura de datos", "inyección segura"
      ]
    },

    en_general: {
      tier1: [
        "sun", "star", "core", "ship", "fire", "wind", "code", "byte", "grid",
        "wave", "bolt", "beam", "jump", "fast", "dash", "zero", "hero", "lock",
        "node", "sync", "ping", "scan", "glow", "nova", "warp", "neon", "void",
        "link", "data", "flux", "apex", "zone", "echo", "path", "gear", "key"
      ],
      tier2: [
        "planet", "galaxy", "rocket", "shield", "plasma", "system", "vector",
        "module", "binary", "signal", "sensor", "thruster", "orbital", "circuit",
        "matrix", "horizon", "quantum", "neutron", "velocity", "phantom",
        "dynamic", "cluster", "photon", "beacon", "reactor", "kinetic",
        "gravity", "eclipse", "network", "protocol", "browser", "keyboard"
      ],
      tier3: [
        "constellation", "hyperdrive", "cybernetic", "telemetry", "synchronizer",
        "algorithmic", "accelerator", "architecture", "atmosphere", "encryption",
        "interference", "superconductor", "nanotechnology", "simulation",
        "transmission", "optimization", "equilibrium", "interstellar"
      ],
      bossPhrases: [
        "orbital defense", "plasma shield", "quantum core", "system override",
        "photon barrage", "critical strike", "hyper jump", "stellar pulse"
      ]
    },

    code_snippets: {
      tier1: [
        "let", "var", "const", "if", "else", "for", "map", "set", "def", "int",
        "str", "len", "sum", "zip", "max", "min", "new", "try", "run", "key",
        "true", "null", "void", "char", "this", "self", "list", "dict"
      ],
      tier2: [
        "return", "async", "await", "import", "export", "filter", "reduce",
        "splice", "concat", "typeof", "switch", "breaks", "lambda", "assert",
        "yields", "object", "string", "number", "window", "canvas", "render",
        "update", "vector", "matrix", "stream", "buffer", "socket", "router"
      ],
      tier3: [
        "addEventListener", "querySelector", "localStorage", "requestAnimation",
        "Promise.all", "Array.from", "JSON.stringify", "Object.entries",
        "setTimeout", "Math.random", "console.log", "document.body",
        "function()", "=> return", "try/catch", "import * as"
      ],
      bossPhrases: [
        "const res = await", "return data.map", "if (score > max)", "for (let i = 0)",
        "export default app", "new AudioContext()", "ctx.fillRect(0, 0)", "arr.filter(Boolean)"
      ]
    }
  };

  const RPG_PHRASES = {
    es: [
      "La velocidad nace de la precisión constante en cada pulsación.",
      "Mantén los dedos en la fila guía para dominar el teclado sin mirar.",
      "Cada error corrige tu memoria muscular y fortalece tus reflejos.",
      "Los sistemas orbitales responden al ritmo perfecto de tus manos.",
      "Un buen programador escribe código claro antes que código apresurado.",
      "Las estrellas iluminan la ruta del piloto que domina la oscuridad.",
      "Respira tranquilo, enfoca la vista una palabra adelante y acelera.",
      "La práctica diaria convierte teclas difíciles en movimientos naturales.",
      "El escudo de energía resiste cuando tu concentración permanece intacta.",
      "El conocimiento y la técnica forman la mejor armadura cibernética.",
      "Pequeños avances cada día construyen una habilidad extraordinaria.",
      "Sincroniza mente y teclado para liberar todo el poder de sobrecarga."
    ],
    en: [
      "Speed is a natural side effect of calm and consistent accuracy.",
      "Keep your fingers anchored on the home row to glide across keys.",
      "Every clean word charges your shield and weakens the cyber guardian.",
      "Focus one word ahead while your hands maintain a steady rhythm.",
      "Precision builds muscle memory faster than rushing through mistakes.",
      "Stay relaxed and let your fingertips trace each syllable smoothly."
    ],
    code: [
      "const result = items.filter((item) => item.active).map((x) => x.id);",
      "async function fetchMission(url) { return await fetch(url); }",
      "for (let i = 0; i < enemies.length; i++) { updateEnemy(enemies[i]); }",
      "if (combo >= 10 && energy === 100) { triggerNovaBlast(); }",
      "const stats = Object.entries(scores).sort((a, b) => b[1] - a[1]);"
    ]
  };

  const DRILLS = [
    {
      id: "home_row",
      title: "Fila Guía (Posición Base)",
      desc: "Ancla los dedos índices en F y J. Domina A S D F y J K L Ñ.",
      text: "asa las fajas; falla la sala; jala la lana; cada hada salda la nada; falsa gala; las alas de la casa;"
    },
    {
      id: "top_row",
      title: "Fila Superior (Q-P)",
      desc: "Estira los dedos desde la fila guía y regresa siempre al centro.",
      text: "quiero escribir rápido pero tranquilo; puerto abierto; ruta europea; equipo operativo; torre oportuna;"
    },
    {
      id: "bottom_row",
      title: "Fila Inferior (Z-M)",
      desc: "Controla los movimientos descendentes sin desplazar las muñecas.",
      text: "zona mixta; brazo firme; cambio básico; caza nocturna; máximo avance; vecino cercano; música vibrante;"
    },
    {
      id: "accents_enye",
      title: "Tildes y Ñ en Español",
      desc: "Practica acentuación precisa y la letra Ñ con fluidez.",
      text: "mañana rápida; canción mágica; corazón cálido; señal única; montaña lejana; código óptimo; sueño útil;"
    },
    {
      id: "numbers_symbols",
      title: "Números y Símbolos de Código",
      desc: "Ideal para programadores: paréntesis, llaves, operadores y cifras.",
      text: "let x = 42; if (a >= 10 && b != 0) { return [1, 2, 3]; } // 100% ok!"
    },
    {
      id: "weak_keys",
      title: "🎯 Tus Teclas Débiles",
      desc: "Lección dinámica generada con las teclas donde cometiste más errores.",
      text: ""
    }
  ];

  function normalizeForFlexible(ch) {
    if (!ch) return "";
    // Strip acute accent and diaeresis only, preserving ñ / Ñ
    return ch.normalize("NFD").replace(/[\u0301\u0308]/g, "").normalize("NFC");
  }

  function matchChar(typed, expected, accentMode = "flexible") {
    if (!typed || !expected) return false;
    if (typed === expected) return true;
    if (accentMode === "flexible") {
      return normalizeForFlexible(typed) === normalizeForFlexible(expected);
    }
    return false;
  }

  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function buildWeakKeysDrill(weakKeys) {
    if (!weakKeys || weakKeys.length === 0) {
      return "aún no tienes suficientes errores registrados; juega una partida en invasión orbital o duelo rpg y vuelve aquí para entrenar tus teclas más débiles;";
    }
    const chars = weakKeys.map((w) => w.char);
    const vowels = ["a", "e", "i", "o", "u"];
    const words = [];
    for (let i = 0; i < 18; i++) {
      const target = chars[i % chars.length];
      const v1 = vowels[i % vowels.length];
      const v2 = vowels[(i + 2) % vowels.length];
      const other = chars[(i + 1) % chars.length];
      if (i % 3 === 0) {
        words.push(`${target}${v1}${target}${v2}`);
      } else if (i % 3 === 1) {
        words.push(`${v1}${target}${other}${v2}`);
      } else {
        words.push(`${target}${target}${v1}${other}`);
      }
    }
    return words.join(" ");
  }

  TA.Words = {
    WORD_PACKS,
    RPG_PHRASES,
    DRILLS,
    matchChar,
    pickRandom,
    buildWeakKeysDrill,
    normalizeForFlexible,
  };
})();
