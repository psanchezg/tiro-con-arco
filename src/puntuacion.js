import { multiplicadorParaNivel } from './diana.js';

const STORAGE_KEY = 'tiro-con-arco-scores';

// Umbral para desbloquear el siguiente nivel: 450 × multiplicador del nivel actual
export function umbralParaNivel(nivel) {
  return Math.round(450 * multiplicadorParaNivel(nivel));
}

/**
 * Calcula la puntuación: 3 aciertos a 200ms = 1000 puntos.
 * Fórmula: precisión (aciertos/total) × velocidad media × base.
 * La velocidad se limita a 2x para que la precisión sea el factor dominante.
 * Multiplicada por el factor del nivel (distancia × cuadrantes).
 */
export function calcularPuntuacion(tiros, nivel) {
  const PUNTUACION_BASE = 1000;
  const TIEMPO_REFERENCIA = 200;
  const MAX_BONUS_VELOCIDAD = 2.0;

  let aciertos = 0;
  let sumaVelocidad = 0;

  for (const tiro of tiros) {
    if (tiro.resultado === 'acierto') {
      aciertos++;
      const factorVelocidad = Math.min(TIEMPO_REFERENCIA / tiro.tiempoReaccion, MAX_BONUS_VELOCIDAD);
      sumaVelocidad += factorVelocidad;
    }
  }

  const factorPrecision = aciertos / tiros.length;
  const velocidadMedia = aciertos > 0 ? sumaVelocidad / aciertos : 1.0;

  let puntuacion = PUNTUACION_BASE * factorPrecision * velocidadMedia;
  puntuacion *= multiplicadorParaNivel(nivel || 1);

  const tiempoPromedio = aciertos > 0
    ? Math.round(tiros.filter(t => t.resultado === 'acierto').reduce((s, t) => s + t.tiempoReaccion, 0) / aciertos)
    : 0;

  return {
    puntuacion: Math.round(puntuacion),
    aciertos,
    total: tiros.length,
    tiempoPromedio,
  };
}

export function cargarPuntuaciones() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
}

export function guardarPuntuacion(nombre, resultado, nivelJugado, cuadrantes) {
  const scores = cargarPuntuaciones();

  if (!scores[nombre]) {
    scores[nombre] = {
      mejorPuntuacion: 0,
      partidasTotales: 0,
      partidaRecord: 0,
      nivelDesbloqueado: 1,
      nivelRecord: 1,
      cuadrantesRecord: 4,
    };
  }

  const jugador = scores[nombre];

  // Inicializar campos legacy si no existen
  if (jugador.nivelDesbloqueado == null) jugador.nivelDesbloqueado = 1;
  if (jugador.nivelRecord == null) jugador.nivelRecord = 1;
  if (jugador.cuadrantesRecord == null) jugador.cuadrantesRecord = 4;

  jugador.partidasTotales++;

  const esRecord = resultado.puntuacion > jugador.mejorPuntuacion;
  if (esRecord) {
    jugador.mejorPuntuacion = resultado.puntuacion;
    jugador.partidaRecord = jugador.partidasTotales;
    jugador.nivelRecord = nivelJugado;
    jugador.cuadrantesRecord = cuadrantes || 4;
  }

  // Verificar desbloqueo de nivel
  const puntosNecesarios = umbralParaNivel(nivelJugado);
  if (resultado.puntuacion >= puntosNecesarios) {
    const siguienteNivel = nivelJugado + 1;
    if (jugador.nivelDesbloqueado < siguienteNivel) {
      jugador.nivelDesbloqueado = siguienteNivel;
    }
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // localStorage no disponible
  }

  const nivelDesbloqueado = jugador.nivelDesbloqueado > nivelJugado;

  return { esRecord, scores, nivelDesbloqueado };
}

export function obtenerNivelDesbloqueado(nombre) {
  const scores = cargarPuntuaciones();
  return scores[nombre]?.nivelDesbloqueado || 1;
}

export function obtenerTablaPuntuaciones(nombreJugador) {
  const scores = cargarPuntuaciones();
  const tabla = Object.entries(scores)
    .map(([nombre, datos]) => ({
      nombre,
      mejorPuntuacion: datos.mejorPuntuacion,
      partidasTotales: datos.partidasTotales || 0,
      partidaRecord: datos.partidaRecord || 0,
      nivelDesbloqueado: datos.nivelDesbloqueado || 1,
      nivelRecord: datos.nivelRecord || 1,
      cuadrantesRecord: datos.cuadrantesRecord || 4,
    }))
    .sort((a, b) => b.mejorPuntuacion - a.mejorPuntuacion);

  return tabla.slice(0, 10).map((e, i) => ({
    ...e,
    posicion: i + 1,
    esActual: e.nombre === nombreJugador,
  }));
}
