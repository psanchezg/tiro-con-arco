// Colores de la diana (de fuera hacia dentro)
const COLORES = ['blanco', 'negro', 'azul', 'rojo', 'amarillo'];
const COLORES_HEX = ['#f5f5f5', '#222222', '#1565c0', '#c62828', '#fdd835'];

const ANILLOS = 5;
let RADIO_MAX = 280;
let NUM_CUADRANTES = 4;

// Niveles de dificultad: 3 distancias × 3 cuadrantes = 9 niveles
// Multiplicador total = multDist × multCuad
export const NIVELES = [
  { nivel: 1, distancia: 20, escala: 1.0,      cuadrantes: 4, multDist: 1.0,  multCuad: 1.0 },
  { nivel: 2, distancia: 35, escala: 20 / 35,  cuadrantes: 4, multDist: 1.35, multCuad: 1.0 },
  { nivel: 3, distancia: 50, escala: 20 / 50,  cuadrantes: 4, multDist: 1.89, multCuad: 1.0 },
  { nivel: 4, distancia: 20, escala: 1.0,      cuadrantes: 6, multDist: 1.0,  multCuad: 1.35 },
  { nivel: 5, distancia: 35, escala: 20 / 35,  cuadrantes: 6, multDist: 1.35, multCuad: 1.35 },
  { nivel: 6, distancia: 50, escala: 20 / 50,  cuadrantes: 6, multDist: 1.89, multCuad: 1.35 },
  { nivel: 7, distancia: 20, escala: 1.0,      cuadrantes: 8, multDist: 1.0,  multCuad: 1.89 },
  { nivel: 8, distancia: 35, escala: 20 / 35,  cuadrantes: 8, multDist: 1.35, multCuad: 1.89 },
  { nivel: 9, distancia: 50, escala: 20 / 50,  cuadrantes: 8, multDist: 1.89, multCuad: 1.89 },
];

function infoNivel(nivel) {
  return NIVELES.find(nv => nv.nivel === nivel) || NIVELES[0];
}

export function setRadioMax(radio) { RADIO_MAX = radio; }
export function getRadioMax() { return RADIO_MAX; }
export function radioParaNivel(nivel) {
  return 280 * infoNivel(nivel).escala;
}
export function cuadrantesParaNivel(nivel) {
  return infoNivel(nivel).cuadrantes;
}
export function multiplicadorParaNivel(nivel) {
  const n = infoNivel(nivel);
  return n.multDist * n.multCuad;
}

export function setNumCuadrantes(n) { NUM_CUADRANTES = n > 0 ? n : 4; }
export function getNumCuadrantes() { return NUM_CUADRANTES; }

// ---------------------------------------------------------------------------
// Nombres de cuadrantes para cada cantidad
// ---------------------------------------------------------------------------
const NOMBRES_CUADRANTES = {
  4: ['inferior derecha', 'inferior izquierda', 'superior izquierda', 'superior derecha'],
  6: ['derecha', 'inferior derecha', 'inferior izquierda', 'izquierda', 'superior izquierda', 'superior derecha'],
  8: ['derecha', 'inferior derecha', 'abajo', 'inferior izquierda', 'izquierda', 'superior izquierda', 'arriba', 'superior derecha'],
};

function nombreCuadrante(idx) {
  const nombres = NOMBRES_CUADRANTES[NUM_CUADRANTES] || NOMBRES_CUADRANTES[4];
  return nombres[idx] || `zona ${idx + 1}`;
}

// Ángulo de inicio de un cuadrante (radianes, 0 = derecha, sentido horario)
function anguloCuadrante(idx) {
  return idx * ((2 * Math.PI) / NUM_CUADRANTES);
}

// ---------------------------------------------------------------------------
// Determina en qué zona (color + cuadrante) está un punto (x, y)
// ---------------------------------------------------------------------------
export function obtenerZona(x, y, cx, cy) {
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);

  const anchoAnillo = RADIO_MAX / ANILLOS;
  const anilloDesdeDentro = Math.floor(dist / anchoAnillo);

  if (anilloDesdeDentro >= ANILLOS) return null;

  const anillo = (ANILLOS - 1) - anilloDesdeDentro;

  // Cuadrante por ángulo (0 = derecha, crece en sentido horario)
  let angulo = Math.atan2(dy, dx);
  if (angulo < 0) angulo += 2 * Math.PI;
  const cuadrante = Math.floor(angulo / ((2 * Math.PI) / NUM_CUADRANTES));
  const idx = Math.min(cuadrante, NUM_CUADRANTES - 1);

  return {
    color: COLORES[anillo],
    colorHex: COLORES_HEX[anillo],
    cuadrante: nombreCuadrante(idx),
    indiceColor: anillo,
    indiceCuadrante: idx,
  };
}

export function nombreZona(zona) {
  if (!zona) return 'fuera de la diana';
  return `${zona.color}, zona ${zona.cuadrante}`;
}

export function zonasIguales(a, b) {
  if (!a || !b) return false;
  return a.indiceColor === b.indiceColor && a.indiceCuadrante === b.indiceCuadrante;
}

// ---------------------------------------------------------------------------
// Renderizado de la diana
// ---------------------------------------------------------------------------
export function renderizarDiana(ctx, cx, cy) {
  const anchoAnillo = RADIO_MAX / ANILLOS;
  const escala = RADIO_MAX / 280;

  // Círculos concéntricos
  for (let i = 0; i < ANILLOS; i++) {
    const radio = anchoAnillo * (ANILLOS - i);
    ctx.beginPath();
    ctx.arc(cx, cy, radio, 0, Math.PI * 2);
    ctx.fillStyle = COLORES_HEX[i];
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = Math.max(0.8, 1.5 * escala);
    ctx.stroke();
  }

  // Líneas divisorias (radios)
  ctx.beginPath();
  for (let i = 0; i < NUM_CUADRANTES; i++) {
    const a = anguloCuadrante(i);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + RADIO_MAX * Math.cos(a), cy + RADIO_MAX * Math.sin(a));
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = Math.max(1, 2 * escala);
  ctx.stroke();

  // Borde exterior
  ctx.beginPath();
  ctx.arc(cx, cy, RADIO_MAX, 0, Math.PI * 2);
  ctx.strokeStyle = '#555';
  ctx.lineWidth = Math.max(1.5, 3 * escala);
  ctx.stroke();

  return { cx, cy, radioMax: RADIO_MAX };
}

// ---------------------------------------------------------------------------
// Resalte de zona objetivo
// ---------------------------------------------------------------------------
export function resaltarZona(ctx, cx, cy, zonaObjetivo) {
  if (!zonaObjetivo) return;

  const anchoAnillo = RADIO_MAX / ANILLOS;
  const radioInterno = (ANILLOS - 1 - zonaObjetivo.indiceColor) * anchoAnillo;
  const radioExterno = (ANILLOS - zonaObjetivo.indiceColor) * anchoAnillo;

  const angInicio = anguloCuadrante(zonaObjetivo.indiceCuadrante);
  const angFin = angInicio + (2 * Math.PI) / NUM_CUADRANTES;

  ctx.beginPath();
  ctx.arc(cx, cy, radioExterno, angInicio, angFin);
  ctx.arc(cx, cy, radioInterno, angFin, angInicio, true);
  ctx.closePath();

  const pulso = 0.5 + Math.sin(performance.now() * 0.005) * 0.2;
  const escala = RADIO_MAX / 280;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
  ctx.shadowBlur = 8 * escala;
  ctx.strokeStyle = '#00ffff';
  ctx.lineWidth = Math.max(1.5, 4 * escala);
  ctx.stroke();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  ctx.fillStyle = `rgba(255, 255, 255, ${pulso * 0.3})`;
  ctx.fill();
}

// ---------------------------------------------------------------------------
// Posición aleatoria dentro de una zona
// ---------------------------------------------------------------------------
export function posicionAleatoriaEnZona(cx, cy, indiceColor, indiceCuadrante) {
  const anchoAnillo = RADIO_MAX / ANILLOS;
  const radioInterno = (ANILLOS - 1 - indiceColor) * anchoAnillo;
  const radioExterno = (ANILLOS - indiceColor) * anchoAnillo;

  const radio = radioInterno + Math.random() * (radioExterno - radioInterno);

  const angBase = anguloCuadrante(indiceCuadrante);
  const anguloAleatorio = angBase + Math.random() * ((2 * Math.PI) / NUM_CUADRANTES);

  return {
    x: cx + radio * Math.cos(anguloAleatorio),
    y: cy + radio * Math.sin(anguloAleatorio),
  };
}

// ---------------------------------------------------------------------------
// Generación de zonas objetivo
// ---------------------------------------------------------------------------
export function zonaAleatoria() {
  return {
    indiceColor: Math.floor(Math.random() * ANILLOS),
    indiceCuadrante: Math.floor(Math.random() * NUM_CUADRANTES),
  };
}

export function generarZonasObjetivo(cantidad) {
  const zonas = [];
  const maxIntentos = cantidad * 20;
  let intentos = 0;
  while (zonas.length < cantidad && intentos < maxIntentos) {
    intentos++;
    const z = zonaAleatoria();
    if (!zonas.some(e => e.indiceColor === z.indiceColor && e.indiceCuadrante === z.indiceCuadrante)) {
      zonas.push(z);
    }
  }
  return zonas;
}

export function formatearZona(zona) {
  const nombre = NOMBRES_CUADRANTES[NUM_CUADRANTES] || NOMBRES_CUADRANTES[4];
  const cuad = nombre[zona.indiceCuadrante] || `zona ${zona.indiceCuadrante + 1}`;
  return `${COLORES[zona.indiceColor]}, zona ${cuad}`;
}
