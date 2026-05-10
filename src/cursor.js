import { obtenerZona, zonasIguales, posicionAleatoriaEnZona } from './diana.js';

const RADIO_CURSOR = 8;
const VELOCIDAD_BASE = 0.03;
const VELOCIDAD_TRANSICION = 0.025;

export function crearCursor(cx, cy) {
  return {
    x: cx,
    y: cy,
    objetivoX: cx,
    objetivoY: cy,
    enZonaObjetivo: false,
    duracionZona: 1000 + Math.random() * 1000,
    pasosFuera: 0,
    pasosNecesarios: 1 + Math.floor(Math.random() * 10),
    faseActual: 'buscando', // 'buscando' | 'transicion' | 'merodeando'
    _zonaObjetivoActual: null,
    _zonaCache: null,
    _entroEnZona: 0, // performance.now() cuando entró por primera vez en la zona
    temblorX: 0,
    temblorY: 0,
  };
}

export function actualizarCursor(cursor, cx, cy, radioMax, zonaObjetivo, dt) {
  // Actualizar temblor (movimiento errático del pulso)
  cursor.temblorX += (Math.random() - 0.5) * 1.5;
  cursor.temblorY += (Math.random() - 0.5) * 1.5;
  cursor.temblorX = Math.max(-4, Math.min(4, cursor.temblorX * 0.85));
  cursor.temblorY = Math.max(-4, Math.min(4, cursor.temblorY * 0.85));

  const tx = cursor.temblorX;
  const ty = cursor.temblorY;

  if (cursor.faseActual === 'buscando') {
    return actualizarBuscando(cursor, cx, cy, radioMax, tx, ty, dt);
  } else if (cursor.faseActual === 'transicion') {
    return actualizarTransicion(cursor, cx, cy, tx, ty, dt);
  } else if (cursor.faseActual === 'merodeando') {
    return actualizarMerodeando(cursor, cx, cy, radioMax, tx, ty, dt);
  }

  return { evento: null };
}

function actualizarBuscando(cursor, cx, cy, radioMax, tx, ty, dt) {
  const dx = cursor.objetivoX - cursor.x;
  const dy = cursor.objetivoY - cursor.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < 8) {
    cursor.pasosFuera++;
    if (cursor.pasosFuera >= cursor.pasosNecesarios) {
      // Toca ir a la zona objetivo
      cursor.faseActual = 'transicion';
      const pos = posicionAleatoriaEnZona(
        cx, cy,
        cursor._zonaObjetivoActual.indiceColor,
        cursor._zonaObjetivoActual.indiceCuadrante
      );
      cursor.objetivoX = pos.x;
      cursor.objetivoY = pos.y;
      cursor._zonaCache = pos;
      cursor.pasosFuera = 0;
      cursor.pasosNecesarios = 1 + Math.floor(Math.random() * 10);
    } else {
      generarDestinoFueraDeZona(cursor, cx, cy, radioMax);
    }
  }

  const factor = dt * 0.06;
  cursor.x += ((dx * VELOCIDAD_BASE) + tx) * factor;
  cursor.y += ((dy * VELOCIDAD_BASE) + ty) * factor;

  mantenerEnCanvas(cursor);

  // Si el cursor pisa la zona objetivo durante el trayecto, iniciar merodeo
  const zonaActual = obtenerZona(cursor.x, cursor.y, cx, cy);
  if (zonaActual && zonasIguales(zonaActual, cursor._zonaObjetivoActual)) {
    cursor.faseActual = 'merodeando';
    cursor.enZonaObjetivo = true;
    cursor.duracionZona = 1000 + Math.random() * 1000;
    cursor._entroEnZona = performance.now();
    cursor._zonaCache = { x: cursor.x, y: cursor.y };
  }

  return { evento: null };
}

function actualizarTransicion(cursor, cx, cy, tx, ty, dt) {
  const dx = cursor.objetivoX - cursor.x;
  const dy = cursor.objetivoY - cursor.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < 12) {
    cursor.faseActual = 'merodeando';
    cursor.enZonaObjetivo = true;
    cursor.duracionZona = 1000 + Math.random() * 1000;
    cursor._entroEnZona = performance.now();
  }

  const factor = dt * 0.06;
  cursor.x += ((dx * VELOCIDAD_TRANSICION) + tx) * factor;
  cursor.y += ((dy * VELOCIDAD_TRANSICION) + ty) * factor;

  mantenerEnCanvas(cursor);

  // Si el cursor pisa la zona objetivo durante la transición, iniciar merodeo
  if (cursor.faseActual !== 'merodeando') {
    const zonaActual = obtenerZona(cursor.x, cursor.y, cx, cy);
    if (zonaActual && zonasIguales(zonaActual, cursor._zonaObjetivoActual)) {
      cursor.faseActual = 'merodeando';
      cursor.enZonaObjetivo = true;
      cursor.duracionZona = 1000 + Math.random() * 1000;
      cursor._entroEnZona = performance.now();
      cursor._zonaCache = { x: cursor.x, y: cursor.y };
    }
  }

  return { evento: null };
}

function actualizarMerodeando(cursor, cx, cy, radioMax, tx, ty, dt) {
  // Micro-movimientos dentro de la zona
  cursor.x += (Math.random() - 0.5) * 2.5 + tx * 0.3;
  cursor.y += (Math.random() - 0.5) * 2.5 + ty * 0.3;

  // Si se sale de la zona, atraer de vuelta (pero NO reiniciar el temporizador)
  const za = obtenerZona(cursor.x, cursor.y, cx, cy);
  if (!za || !zonasIguales(za, cursor._zonaObjetivoActual)) {
    if (cursor._zonaCache) {
      cursor.x += (cursor._zonaCache.x - cursor.x) * 0.25;
      cursor.y += (cursor._zonaCache.y - cursor.y) * 0.25;
    }
  }

  mantenerEnCanvas(cursor);

  const tiempoEnZona = performance.now() - cursor._entroEnZona;
  if (tiempoEnZona >= cursor.duracionZona) {
    cursor.faseActual = 'buscando';
    cursor.enZonaObjetivo = false;
    cursor.pasosFuera = 0;
    cursor.pasosNecesarios = 1 + Math.floor(Math.random() * 10);
    generarDestinoFueraDeZona(cursor, cx, cy, radioMax);
    return { evento: 'tiempo_agotado' };
  }

  return { evento: null };
}

function generarDestinoFueraDeZona(cursor, cx, cy, radioMax) {
  for (let i = 0; i < 20; i++) {
    const nx = cx + (Math.random() - 0.5) * 2 * radioMax;
    const ny = cy + (Math.random() - 0.5) * 2 * radioMax;
    const z = obtenerZona(nx, ny, cx, cy);
    if (!z || !zonasIguales(z, cursor._zonaObjetivoActual)) {
      cursor.objetivoX = nx;
      cursor.objetivoY = ny;
      return;
    }
  }
  // Fallback
  cursor.objetivoX = cx + (Math.random() - 0.5) * 2 * radioMax;
  cursor.objetivoY = cy + (Math.random() - 0.5) * 2 * radioMax;
}

function mantenerEnCanvas(cursor) {
  cursor.x = Math.max(15, Math.min(585, cursor.x));
  cursor.y = Math.max(15, Math.min(585, cursor.y));
}

export function prepararSiguienteTiro(cursor, cx, cy, radioMax, zonaObjetivo) {
  cursor._zonaObjetivoActual = {
    indiceColor: zonaObjetivo.indiceColor,
    indiceCuadrante: zonaObjetivo.indiceCuadrante,
  };
  cursor.faseActual = 'buscando';
  cursor.enZonaObjetivo = false;
  cursor.pasosFuera = 0;
  cursor.pasosNecesarios = 1 + Math.floor(Math.random() * 10);
  cursor._zonaCache = null;
  cursor._entroEnZona = 0;
  generarDestinoFueraDeZona(cursor, cx, cy, radioMax);
}

export function renderizarCursor(ctx, cursor) {
  // Sombra
  ctx.beginPath();
  ctx.arc(cursor.x, cursor.y, RADIO_CURSOR + 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fill();

  // Círculo exterior
  ctx.beginPath();
  ctx.arc(cursor.x, cursor.y, RADIO_CURSOR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cruz interior
  const largo = RADIO_CURSOR + 5;
  ctx.beginPath();
  ctx.moveTo(cursor.x - largo, cursor.y);
  ctx.lineTo(cursor.x + largo, cursor.y);
  ctx.moveTo(cursor.x, cursor.y - largo);
  ctx.lineTo(cursor.x, cursor.y + largo);
  ctx.strokeStyle = '#ffd700';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Punto central
  ctx.beginPath();
  ctx.arc(cursor.x, cursor.y, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ff0000';
  ctx.fill();

  // Indicador de zona objetivo activa
  if (cursor.enZonaObjetivo) {
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, RADIO_CURSOR + 7, 0, Math.PI * 2);
    ctx.strokeStyle = '#4caf50';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#4caf50';
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('¡DISPARA!', cursor.x, cursor.y - 24);
  }
}

export function cursorEnZonaObjetivo(cursor, cx, cy) {
  if (!cursor._zonaObjetivoActual) return false;
  const zona = obtenerZona(cursor.x, cursor.y, cx, cy);
  if (!zona) return false;
  return zonasIguales(zona, cursor._zonaObjetivoActual);
}
