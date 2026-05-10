const STORAGE_KEY = 'tiro-con-arco-scores';

// Umbrales para desbloquear niveles
const UMBRALES = [
  { desdeNivel: 1, puntos: 500, desbloqueaNivel: 2 },
  { desdeNivel: 2, puntos: 750, desbloqueaNivel: 3 },
];

/**
 * Calcula la puntuación: 3 aciertos a 200ms = 1000 puntos.
 * Cada tiro acertado: (200 / tiempoReaccion) * (1000 / 3)
 * Los fallos suman 0. Se puede superar 1000 con tiempos < 200ms.
 */
export function calcularPuntuacion(tiros) {
  const PUNTUACION_BASE = 1000;
  const TIEMPO_REFERENCIA = 200;

  let puntuacion = 0;
  let aciertos = 0;

  for (const tiro of tiros) {
    if (tiro.resultado === 'acierto') {
      aciertos++;
      puntuacion += (TIEMPO_REFERENCIA / tiro.tiempoReaccion) * (PUNTUACION_BASE / 3);
    }
  }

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

export function guardarPuntuacion(nombre, resultado, nivelJugado) {
  const scores = cargarPuntuaciones();

  if (!scores[nombre]) {
    scores[nombre] = {
      mejorPuntuacion: 0,
      partidasTotales: 0,
      partidaRecord: 0,
      nivelDesbloqueado: 1,
      nivelRecord: 1,
    };
  }

  const jugador = scores[nombre];

  // Inicializar campos legacy si no existen
  if (jugador.nivelDesbloqueado == null) jugador.nivelDesbloqueado = 1;
  if (jugador.nivelRecord == null) jugador.nivelRecord = 1;

  jugador.partidasTotales++;

  const esRecord = resultado.puntuacion > jugador.mejorPuntuacion;
  if (esRecord) {
    jugador.mejorPuntuacion = resultado.puntuacion;
    jugador.partidaRecord = jugador.partidasTotales;
    jugador.nivelRecord = nivelJugado;
  }

  // Verificar desbloqueo de nivel
  for (const umbral of UMBRALES) {
    if (nivelJugado === umbral.desdeNivel && resultado.puntuacion >= umbral.puntos) {
      if (jugador.nivelDesbloqueado < umbral.desbloqueaNivel) {
        jugador.nivelDesbloqueado = umbral.desbloqueaNivel;
      }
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

export function obtenerTablaPuntuaciones() {
  const scores = cargarPuntuaciones();
  const tabla = Object.entries(scores)
    .map(([nombre, datos]) => ({
      nombre,
      mejorPuntuacion: datos.mejorPuntuacion,
      partidasTotales: datos.partidasTotales || 0,
      partidaRecord: datos.partidaRecord || 0,
      nivelDesbloqueado: datos.nivelDesbloqueado || 1,
      nivelRecord: datos.nivelRecord || 1,
    }))
    .sort((a, b) => b.mejorPuntuacion - a.mejorPuntuacion);

  return tabla.slice(0, 10);
}
