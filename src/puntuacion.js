const STORAGE_KEY = 'tiro-con-arco-scores';

/**
 * Calcula la puntuación: 3 aciertos a 200ms = 1000 puntos.
 * Cada tiro acertado: (200 / tiempoReaccion) * (1000 / 3)
 * Los fallos suman 0. Se puede superar 1000 con tiempos < 250ms.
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
    // fallos suman 0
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

export function guardarPuntuacion(nombre, resultado) {
  const scores = cargarPuntuaciones();

  if (!scores[nombre]) {
    scores[nombre] = {
      mejorPuntuacion: 0,
      partidasTotales: 0,
      partidaRecord: 0,
    };
  }

  const jugador = scores[nombre];
  jugador.partidasTotales++;

  const esRecord = resultado.puntuacion > jugador.mejorPuntuacion;
  if (esRecord) {
    jugador.mejorPuntuacion = resultado.puntuacion;
    jugador.partidaRecord = jugador.partidasTotales;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // localStorage no disponible
  }

  return { esRecord, scores };
}

export function obtenerTablaPuntuaciones() {
  const scores = cargarPuntuaciones();
  const tabla = Object.entries(scores)
    .map(([nombre, datos]) => ({
      nombre,
      mejorPuntuacion: datos.mejorPuntuacion,
      partidasTotales: datos.partidasTotales || 0,
      partidaRecord: datos.partidaRecord || 0,
    }))
    .sort((a, b) => b.mejorPuntuacion - a.mejorPuntuacion);

  return tabla.slice(0, 10);
}
