import { calcularPuntuacion, guardarPuntuacion, obtenerTablaPuntuaciones, obtenerNivelDesbloqueado } from './puntuacion.js';
import { lanzarConfeti, detenerConfeti } from './confeti.js';
import { NIVELES } from './diana.js';

let nombreJugador = '';
let esTactil = false;
let nivelSeleccionado = 1;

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
  btnDisparar: null,
  teclaDisparo: null,
  indicadorNivel: null,
  nivelActual: null,
  btnNivelMenos: null,
  btnNivelMas: null,
};

function detectarTactil() {
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

export function initUI() {
  esTactil = detectarTactil();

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
  els.btnDisparar = document.getElementById('btn-disparar');
  els.teclaDisparo = document.getElementById('tecla-disparo');
  els.indicadorNivel = document.getElementById('indicador-nivel');
  els.nivelActual = document.getElementById('nivel-actual');
  els.btnNivelMenos = document.getElementById('btn-nivel-menos');
  els.btnNivelMas = document.getElementById('btn-nivel-mas');

  if (esTactil) {
    els.teclaDisparo.textContent = 'botón DISPARO';
  }
}

export function esDispositivoTactil() {
  return esTactil;
}

export function getNivelSeleccionado() {
  return nivelSeleccionado;
}

export function mostrarInicio(callback) {
  ocultarTodo();
  els.pantallaInicio.classList.remove('oculto');
  els.overlay.classList.add('interactivo');
  els.hud.classList.add('oculto');
  els.btnDisparar.classList.add('oculto');
  els.indicadorNivel.classList.add('oculto');
  detenerConfeti(els.canvasConfeti);
  els.canvasConfeti.classList.add('oculto');

  // Cargar último nombre
  const ultimo = localStorage.getItem('tiro-con-arco-ultimo-nombre');
  if (ultimo) els.nombreJugador.value = ultimo;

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

  els.nombreJugador.focus();
}

function actualizarSelectorNivel() {
  const nivel = NIVELES.find(n => n.nivel === nivelSeleccionado) || NIVELES[0];
  els.nivelActual.textContent = `Nivel ${nivel.nivel} — ${nivel.distancia}m`;

  els.btnNivelMenos.disabled = nivelSeleccionado <= 1;
  els.btnNivelMenos.title = nivelSeleccionado > 1 ? `Bajar a nivel ${nivelSeleccionado - 1}` : '';

  const nombreInput = els.nombreJugador.value.trim();
  const maxNivel = nombreInput ? obtenerNivelDesbloqueado(nombreInput) : 1;
  const bloqueado = nivelSeleccionado >= maxNivel;
  els.btnNivelMas.disabled = bloqueado;

  if (!bloqueado) {
    els.btnNivelMas.title = `Subir a nivel ${nivelSeleccionado + 1}`;
  } else if (nivelSeleccionado >= NIVELES.length) {
    els.btnNivelMas.title = 'Nivel máximo alcanzado';
  } else {
    const umbral = nivelSeleccionado === 1 ? 500 : 750;
    const sigNivel = nivelSeleccionado + 1;
    els.btnNivelMas.title = `Consigue ${umbral} puntos en nivel ${nivelSeleccionado} para desbloquear el nivel ${sigNivel}`;
  }
}

export function getNombreJugador() {
  return nombreJugador;
}

export function iniciarPartidaUI(tiroNumero, zonaObjetivo, formatearZonaFn, nivel) {
  mostrarHUD(tiroNumero, zonaObjetivo, formatearZonaFn, nivel);
}

export function mostrarHUD(tiroNumero, zonaObjetivo, formatearZonaFn, nivel = nivelSeleccionado) {
  ocultarTodo();
  els.overlay.classList.remove('interactivo');
  els.hud.classList.remove('oculto');
  els.btnDisparar.classList.remove('oculto');

  nivelSeleccionado = nivel;
  const infoNivel = NIVELES.find(n => n.nivel === nivel) || NIVELES[0];
  els.indicadorNivel.classList.remove('oculto');
  els.indicadorNivel.textContent = `${infoNivel.distancia}m — Nivel ${infoNivel.nivel}`;

  els.tiroActual.textContent = tiroNumero;
  els.objetivoTexto.textContent = formatearZonaFn(zonaObjetivo);
}

export function ocultarHUD() {
  els.hud.classList.add('oculto');
  els.btnDisparar.classList.add('oculto');
  els.indicadorNivel.classList.add('oculto');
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
  const { esRecord, scores, nivelDesbloqueado } = guardarPuntuacion(nombreJugador, resultado, nivelSeleccionado);

  // Guardar último nombre
  localStorage.setItem('tiro-con-arco-ultimo-nombre', nombreJugador);

  const nivel = NIVELES.find(n => n.nivel === nivelSeleccionado) || NIVELES[0];

  els.finPuntuacion.textContent = resultado.puntuacion;
  els.finDetalle.innerHTML = `
    Aciertos: ${resultado.aciertos}/${resultado.total} &nbsp;|&nbsp;
    Tiempo medio: ${resultado.tiempoPromedio} ms &nbsp;|&nbsp;
    ${nivel.distancia}m
  `;

  const jugador = scores[nombreJugador];

  let mensajeExtra = '';
  if (nivelDesbloqueado) {
    const nuevoNivel = NIVELES.find(n => n.nivel === jugador.nivelDesbloqueado);
    mensajeExtra = `<br><span style="color:#ffd700;">🏆 ¡Nivel ${nuevoNivel.nivel} desbloqueado (${nuevoNivel.distancia}m)!</span>`;
  }

  if (esRecord) {
    els.finRecord.innerHTML = '🎉 ¡NUEVO RÉCORD PERSONAL! 🎉' + mensajeExtra;
    els.finRecord.style.color = '#ffd700';
    els.canvasConfeti.classList.remove('oculto');
    lanzarConfeti(els.canvasConfeti);
  } else if (nivelDesbloqueado) {
    els.finRecord.innerHTML = mensajeExtra;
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
      const nivelInfo = entry.nivelRecord || entry.nivelDesbloqueado || 1;
      return `
        <tr class="${clase}">
          <td>${i + 1}</td>
          <td>${escapeHtml(entry.nombre)}</td>
          <td>${entry.mejorPuntuacion}</td>
          <td>${nivelInfo}</td>
          <td>${recordInfo}</td>
        </tr>
      `;
    })
    .join('');

  if (tabla.length === 0) {
    els.tablaBody.innerHTML = '<tr><td colspan="5" style="color:#888">Sin puntuaciones todavía</td></tr>';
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
