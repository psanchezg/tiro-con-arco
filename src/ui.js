import { calcularPuntuacion, guardarPuntuacion, obtenerTablaPuntuaciones } from './puntuacion.js';
import { lanzarConfeti, detenerConfeti } from './confeti.js';

let nombreJugador = '';

// Referencias a elementos DOM
const els = {
  hud: null,
  tiroActual: null,
  objetivoTexto: null,
  overlay: null,
  pantallaInicio: null,
  pantallaResultado: null,
  pantallaFin: null,
  nombreJugador: null,
  btnEmpezar: null,
  btnSiguiente: null,
  btnOtraRonda: null,
  btnInicio: null,
  resultadoIcono: null,
  resultadoTexto: null,
  resultadoReaccion: null,
  finTitulo: null,
  finPuntuacion: null,
  finDetalle: null,
  finRecord: null,
  tablaBody: null,
  canvasConfeti: null,
};

export function initUI() {
  els.hud = document.getElementById('hud');
  els.tiroActual = document.getElementById('tiro-actual');
  els.objetivoTexto = document.getElementById('objetivo-texto');
  els.overlay = document.getElementById('ui-overlay');
  els.pantallaInicio = document.getElementById('pantalla-inicio');
  els.pantallaResultado = document.getElementById('pantalla-resultado');
  els.pantallaFin = document.getElementById('pantalla-fin');
  els.nombreJugador = document.getElementById('nombre-jugador');
  els.btnEmpezar = document.getElementById('btn-empezar');
  els.btnSiguiente = document.getElementById('btn-siguiente');
  els.btnOtraRonda = document.getElementById('btn-otra-ronda');
  els.btnInicio = document.getElementById('btn-inicio');
  els.resultadoIcono = document.getElementById('resultado-icono');
  els.resultadoTexto = document.getElementById('resultado-texto');
  els.resultadoReaccion = document.getElementById('resultado-reaccion');
  els.finTitulo = document.getElementById('fin-titulo');
  els.finPuntuacion = document.getElementById('fin-puntuacion');
  els.finDetalle = document.getElementById('fin-detalle');
  els.finRecord = document.getElementById('fin-record');
  els.tablaBody = document.getElementById('tabla-body');
  els.canvasConfeti = document.getElementById('canvas-confeti');
}

export function mostrarInicio(callback) {
  ocultarTodo();
  els.pantallaInicio.classList.remove('oculto');
  els.overlay.classList.add('interactivo');
  els.hud.classList.add('oculto');
  detenerConfeti(els.canvasConfeti);
  els.canvasConfeti.classList.add('oculto');

  els.btnEmpezar.onclick = () => {
    const nombre = els.nombreJugador.value.trim();
    if (!nombre) {
      els.nombreJugador.focus();
      els.nombreJugador.style.borderColor = '#f44336';
      return;
    }
    els.nombreJugador.style.borderColor = '#444';
    nombreJugador = nombre;
    callback(nombre);
  };

  els.nombreJugador.onkeydown = (e) => {
    if (e.key === 'Enter') els.btnEmpezar.click();
  };

  // Cargar último nombre
  const ultimo = localStorage.getItem('tiro-con-arco-ultimo-nombre');
  if (ultimo) els.nombreJugador.value = ultimo;
  els.nombreJugador.focus();
}

export function getNombreJugador() {
  return nombreJugador;
}

export function iniciarPartidaUI(tiroNumero, zonaObjetivo, formatearZonaFn) {
  mostrarHUD(tiroNumero, zonaObjetivo, formatearZonaFn);
}

export function mostrarHUD(tiroNumero, zonaObjetivo, formatearZonaFn) {
  ocultarTodo();
  els.overlay.classList.remove('interactivo');
  els.hud.classList.remove('oculto');
  els.tiroActual.textContent = tiroNumero;
  els.objetivoTexto.textContent = formatearZonaFn(zonaObjetivo);
}

export function ocultarHUD() {
  els.hud.classList.add('oculto');
}

export function mostrarResultadoTiro(resultado, callback) {
  ocultarTodo();
  els.pantallaResultado.classList.remove('oculto');
  els.overlay.classList.add('interactivo');

  if (resultado.acierto) {
    els.resultadoIcono.innerHTML = '<span class="resultado-acierto">¡ACERTASTE!</span>';
    els.resultadoTexto.textContent = '¡Buen disparo!';
    els.resultadoReaccion.textContent = `Tiempo de reacción: ${resultado.tiempoReaccion} ms`;
  } else if (resultado.tipo === 'fallo_equivocado') {
    els.resultadoIcono.innerHTML = '<span class="resultado-fallo">¡FALLASTE!</span>';
    els.resultadoTexto.textContent = 'Disparaste en la zona equivocada.';
    els.resultadoReaccion.innerHTML = resultado.debugInfo || '';
  } else {
    els.resultadoIcono.innerHTML = '<span class="resultado-fallo">¡SE TE PASÓ!</span>';
    els.resultadoTexto.textContent = 'No disparaste a tiempo.';
    els.resultadoReaccion.innerHTML = resultado.debugInfo || '';
  }

  els.btnSiguiente.textContent = resultado.esUltimoTiro ? 'Ver puntuación' : 'Siguiente tiro';
  els.btnSiguiente.onclick = () => callback();
  els.btnSiguiente.focus();
}

export function mostrarFinRonda(tiros, callbackJugar, callbackInicio) {
  ocultarTodo();
  els.pantallaFin.classList.remove('oculto');
  els.overlay.classList.add('interactivo');

  const resultado = calcularPuntuacion(tiros);
  const { esRecord, scores } = guardarPuntuacion(nombreJugador, resultado);

  // Guardar último nombre
  localStorage.setItem('tiro-con-arco-ultimo-nombre', nombreJugador);

  els.finPuntuacion.textContent = resultado.puntuacion;
  els.finDetalle.innerHTML = `
    Aciertos: ${resultado.aciertos}/${resultado.total} &nbsp;|&nbsp;
    Tiempo medio: ${resultado.tiempoPromedio} ms
  `;

  const jugador = scores[nombreJugador];

  if (esRecord) {
    els.finRecord.textContent = '🎉 ¡NUEVO RÉCORD PERSONAL! 🎉';
    els.finRecord.style.color = '#ffd700';
    els.canvasConfeti.classList.remove('oculto');
    lanzarConfeti(els.canvasConfeti);
  } else {
    els.finRecord.textContent = `Tu récord: ${jugador?.mejorPuntuacion || 0} pts`;
    els.finRecord.style.color = '#4caf50';
  }

  if (resultado.puntuacion >= 1000) {
    els.finTitulo.textContent = '¡Increíble!';
  } else if (resultado.puntuacion >= 700) {
    els.finTitulo.textContent = '¡Buen trabajo!';
  } else if (resultado.puntuacion >= 400) {
    els.finTitulo.textContent = 'No está mal';
  } else {
    els.finTitulo.textContent = 'Sigue practicando';
  }

  // Tabla de puntuaciones
  actualizarTabla();

  els.btnOtraRonda.onclick = () => {
    detenerConfeti(els.canvasConfeti);
    els.canvasConfeti.classList.add('oculto');
    callbackJugar();
  };
  els.btnInicio.onclick = () => {
    detenerConfeti(els.canvasConfeti);
    els.canvasConfeti.classList.add('oculto');
    callbackInicio();
  };
  els.btnOtraRonda.focus();
}

function actualizarTabla() {
  const tabla = obtenerTablaPuntuaciones();
  els.tablaBody.innerHTML = tabla
    .map((entry, i) => {
      const esJugadorActual = entry.nombre === nombreJugador;
      const clase = esJugadorActual ? 'mejor' : '';
      const recordInfo = entry.partidaRecord > 0
        ? `${entry.partidaRecord}/${entry.partidasTotales}`
        : '—';
      return `
        <tr class="${clase}">
          <td>${i + 1}</td>
          <td>${escapeHtml(entry.nombre)}</td>
          <td>${entry.mejorPuntuacion}</td>
          <td>${recordInfo}</td>
        </tr>
      `;
    })
    .join('');

  if (tabla.length === 0) {
    els.tablaBody.innerHTML = '<tr><td colspan="4" style="color:#888">Sin puntuaciones todavía</td></tr>';
  }
}

function ocultarTodo() {
  els.pantallaInicio.classList.add('oculto');
  els.pantallaResultado.classList.add('oculto');
  els.pantallaFin.classList.add('oculto');
}

function escapeHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}
