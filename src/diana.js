// Colores de la diana (de fuera hacia dentro)
const COLORES = ['blanco', 'negro', 'azul', 'rojo', 'amarillo'];
const COLORES_HEX = ['#f5f5f5', '#222222', '#1565c0', '#c62828', '#fdd835'];

// Nombres de cuadrantes
const CUADRANTES = ['superior izquierda', 'superior derecha', 'inferior derecha', 'inferior izquierda'];

const ANILLOS = 5;
let RADIO_MAX = 280;

// Niveles de dificultad
export const NIVELES = [
  { nivel: 1, distancia: 20, escala: 1.0 },
  { nivel: 2, distancia: 35, escala: 20 / 35 },
  { nivel: 3, distancia: 50, escala: 20 / 50 },
];

export function setRadioMax(radio) { RADIO_MAX = radio; }
export function getRadioMax() { return RADIO_MAX; }
export function radioParaNivel(nivel) {
  const n = NIVELES.find(nv => nv.nivel === nivel) || NIVELES[0];
  return 280 * n.escala;
}

/**
 * Determina en qué zona (color + cuadrante) está un punto (x, y)
 * Origen = centro del canvas (cx, cy)
 */
export function obtenerZona(x, y, cx, cy) {
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);

  const anchoAnillo = RADIO_MAX / ANILLOS;
  const anilloDesdeDentro = Math.floor(dist / anchoAnillo);

  if (anilloDesdeDentro >= ANILLOS) return null; // fuera de la diana

  // anillo 0 (más externo = blanco) ... anillo 4 (centro = amarillo)
  const anillo = (ANILLOS - 1) - anilloDesdeDentro;

  // Calcular cuadrante (0 = sup-izq, 1 = sup-der, 2 = inf-der, 3 = inf-izq)
  let cuadrante;
  if (dx <= 0 && dy <= 0) cuadrante = 0;
  else if (dx > 0 && dy <= 0) cuadrante = 1;
  else if (dx > 0 && dy > 0) cuadrante = 2;
  else cuadrante = 3;

  return {
    color: COLORES[anillo],
    colorHex: COLORES_HEX[anillo],
    cuadrante: CUADRANTES[cuadrante],
    indiceColor: anillo,
    indiceCuadrante: cuadrante,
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

/**
 * Renderiza la diana en el canvas
 */
export function renderizarDiana(ctx, cx, cy) {
  const anchoAnillo = RADIO_MAX / ANILLOS;
  const escala = RADIO_MAX / 280;

  // Dibujar círculos (de fuera hacia dentro: primero el más grande)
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

  // Líneas de cuadrantes
  ctx.beginPath();
  ctx.moveTo(cx - RADIO_MAX, cy);
  ctx.lineTo(cx + RADIO_MAX, cy);
  ctx.moveTo(cx, cy - RADIO_MAX);
  ctx.lineTo(cx, cy + RADIO_MAX);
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

/**
 * Resalta visualmente la zona objetivo en la diana
 */
export function resaltarZona(ctx, cx, cy, zonaObjetivo) {
  if (!zonaObjetivo) return;

  const anchoAnillo = RADIO_MAX / ANILLOS;
  // indiceColor 0 = exterior (blanco), 4 = centro (amarillo)
  const radioInterno = (ANILLOS - 1 - zonaObjetivo.indiceColor) * anchoAnillo;
  const radioExterno = (ANILLOS - zonaObjetivo.indiceColor) * anchoAnillo;

  // Mapeo de cuadrantes a ángulos (canvas: y crece hacia abajo)
  // 0=sup-izq(π..3π/2), 1=sup-der(3π/2..2π), 2=inf-der(0..π/2), 3=inf-izq(π/2..π)
  const ANG_CUAD = [Math.PI, 3 * Math.PI / 2, 0, Math.PI / 2];
  const angInicio = ANG_CUAD[zonaObjetivo.indiceCuadrante];
  const angFin = angInicio + Math.PI / 2;

  // Relleno semitransparente
  ctx.beginPath();
  ctx.arc(cx, cy, radioExterno, angInicio, angFin);
  ctx.arc(cx, cy, radioInterno, angFin, angInicio, true);
  ctx.closePath();

  const pulso = 0.5 + Math.sin(performance.now() * 0.005) * 0.2;
  const escala = RADIO_MAX / 280;

  // Sombra exterior para contraste en fondos claros
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
  ctx.shadowBlur = 8 * escala;
  ctx.strokeStyle = '#00ffff';
  ctx.lineWidth = Math.max(1.5, 4 * escala);
  ctx.stroke();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  // Brillo interior
  ctx.fillStyle = `rgba(255, 255, 255, ${pulso * 0.3})`;
  ctx.fill();
}

/**
 * Genera una posición aleatoria dentro de una zona específica
 */
export function posicionAleatoriaEnZona(cx, cy, indiceColor, indiceCuadrante) {
  const anchoAnillo = RADIO_MAX / ANILLOS;
  // indiceColor 0 = exterior (blanco), 4 = centro (amarillo)
  const radioInterno = (ANILLOS - 1 - indiceColor) * anchoAnillo;
  const radioExterno = (ANILLOS - indiceColor) * anchoAnillo;

  // Radio aleatorio dentro del anillo
  const radio = radioInterno + Math.random() * (radioExterno - radioInterno);

  // Ángulo según cuadrante (mismo mapeo que resaltarZona)
  const ANG_CUAD = [Math.PI, 3 * Math.PI / 2, 0, Math.PI / 2];
  const angBase = ANG_CUAD[indiceCuadrante];
  const anguloAleatorio = angBase + Math.random() * (Math.PI / 2);

  return {
    x: cx + radio * Math.cos(anguloAleatorio),
    y: cy + radio * Math.sin(anguloAleatorio),
  };
}

/**
 * Genera una zona objetivo aleatoria
 */
export function zonaAleatoria() {
  return {
    indiceColor: Math.floor(Math.random() * ANILLOS),
    indiceCuadrante: Math.floor(Math.random() * 4),
  };
}

export function generarZonasObjetivo(cantidad) {
  const zonas = [];
  while (zonas.length < cantidad) {
    const z = zonaAleatoria();
    // Evitar duplicados
    if (!zonas.some(e => e.indiceColor === z.indiceColor && e.indiceCuadrante === z.indiceCuadrante)) {
      zonas.push(z);
    }
  }
  return zonas;
}

export function formatearZona(zona) {
  return `${COLORES[zona.indiceColor]}, zona ${CUADRANTES[zona.indiceCuadrante]}`;
}
