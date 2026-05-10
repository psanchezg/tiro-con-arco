import { calcularPuntuacion, guardarPuntuacion, obtenerTablaPuntuaciones, obtenerNivelDesbloqueado, umbralParaNivel } from './puntuacion.js';
import { getNumCuadrantes } from './diana.js';
import { lanzarConfeti, detenerConfeti } from './confeti.js';
import { NIVELES } from './diana.js';
import { login as firebaseLogin, registrarUsuario, guardarPuntuacionFirestore, obtenerNivelDesbloqueadoFirestore, obtenerLeaderboard } from './firebase.js';

let nombreJugador = '';
let esTactil = false;
let nivelSeleccionado = 1;
let usandoFirestore = false;
let esperandoElegirNivel = false;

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
  pinJugador: null,
  loginError: null,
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
  cuentaAtras: null,
  selectorNivel: null,
  selectorNivelFin: null,
  btnNivelMenosFin: null,
  btnNivelMasFin: null,
  nivelActualFin: null,
};

let cuentaAtrasTimer = null;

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
  els.pinJugador = document.getElementById('pin-jugador');
  els.loginError = document.getElementById('login-error');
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
  els.cuentaAtras = document.getElementById('cuenta-atras');
  els.selectorNivel = document.getElementById('selector-nivel');
  els.selectorNivelFin = document.getElementById('selector-nivel-fin');
  els.btnNivelMenosFin = document.getElementById('btn-nivel-menos-fin');
  els.btnNivelMasFin = document.getElementById('btn-nivel-mas-fin');
  els.nivelActualFin = document.getElementById('nivel-actual-fin');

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
  if (cuentaAtrasTimer) { clearInterval(cuentaAtrasTimer); cuentaAtrasTimer = null; }
  esperandoElegirNivel = false;
  els.btnEmpezar.textContent = 'Entrar / Registrarse';
  ocultarTodo();
  els.pantallaInicio.classList.remove('oculto');
  els.overlay.classList.add('interactivo');
  els.hud.classList.add('oculto');
  els.btnDisparar.classList.add('oculto');
  els.indicadorNivel.classList.add('oculto');
  els.loginError.style.display = 'none';
  detenerConfeti(els.canvasConfeti);
  els.canvasConfeti.classList.add('oculto');

  // Cargar último nombre
  const ultimo = localStorage.getItem('tiro-con-arco-ultimo-nombre');
  if (ultimo) els.nombreJugador.value = ultimo;

  // Configurar selector de nivel (visible solo si tiene todo desbloqueado)
  const nivelMaximo = 9;
  els.selectorNivel.classList.add('oculto');
  actualizarSelectorNivel();

  els.btnNivelMenos.onclick = () => {
    if (nivelSeleccionado > 1) { nivelSeleccionado--; actualizarSelectorNivel(); }
  };
  els.btnNivelMas.onclick = () => {
    if (nivelSeleccionado < nivelMaximo) { nivelSeleccionado++; actualizarSelectorNivel(); }
  };

  const hacerLogin = async () => {
    // Si ya hizo login y está eligiendo nivel, jugar con el nivel seleccionado
    if (esperandoElegirNivel) {
      esperandoElegirNivel = false;
      els.selectorNivel.classList.add('oculto');
      await callback(nombreJugador, nivelSeleccionado);
      return;
    }

    const nombre = els.nombreJugador.value.trim();
    const pin = els.pinJugador.value.trim();

    if (!nombre) {
      els.nombreJugador.focus();
      els.nombreJugador.style.borderColor = '#f44336';
      return;
    }
    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      els.pinJugador.focus();
      els.pinJugador.style.borderColor = '#f44336';
      els.loginError.style.display = 'block';
      els.loginError.textContent = 'El PIN deben ser 4 dígitos';
      return;
    }

    els.nombreJugador.style.borderColor = '#444';
    els.pinJugador.style.borderColor = '#444';
    els.loginError.style.display = 'none';
    els.btnEmpezar.disabled = true;
    els.btnEmpezar.textContent = 'Conectando...';

    try {
      // Intentar login
      const result = await firebaseLogin(nombre, pin);

      if (result.ok) {
        usandoFirestore = true;
        nombreJugador = result.nombre;
        nivelSeleccionado = result.nivelDesbloqueado;

        // Si tiene todo desbloqueado, mostrar selector de nivel
        if (result.nivelDesbloqueado >= nivelMaximo) {
          esperandoElegirNivel = true;
          nivelSeleccionado = result.nivelDesbloqueado;
          els.selectorNivel.classList.remove('oculto');
          actualizarSelectorNivel();
          els.btnEmpezar.textContent = 'Jugar';
          els.btnEmpezar.disabled = false;
          els.btnEmpezar.focus();
          return; // Esperar a que elija nivel y pulse Jugar
        }

        await callback(nombre, result.nivelDesbloqueado);
        return;
      }

      // Usuario no existe → registrar
      if (result.error === 'Usuario no encontrado') {
        const creado = await registrarUsuario(nombre, pin);
        if (creado) {
          usandoFirestore = true;
          nombreJugador = nombre;
          nivelSeleccionado = 1;
          await callback(nombre, 1);
          return;
        }
      }

      // Error de PIN o red
      els.loginError.style.display = 'block';
      els.loginError.textContent = result.error || 'Error de conexión';
    } catch (err) {
      console.error('Firestore no disponible, usando localStorage:', err);
      usandoFirestore = false;
      nombreJugador = nombre;
      nivelSeleccionado = obtenerNivelDesbloqueado(nombre);
      await callback(nombre, nivelSeleccionado);
    } finally {
      els.btnEmpezar.disabled = false;
      els.btnEmpezar.textContent = 'Entrar / Registrarse';
    }
  };

  els.btnEmpezar.onclick = hacerLogin;

  const onEnter = (e) => {
    if (e.key === 'Enter') {
      if (e.target === els.nombreJugador) els.pinJugador.focus();
      else hacerLogin();
    }
  };
  els.nombreJugador.onkeydown = onEnter;
  els.pinJugador.onkeydown = onEnter;

  // Restringir PIN a solo dígitos
  els.pinJugador.oninput = () => {
    els.pinJugador.value = els.pinJugador.value.replace(/\D/g, '');
    els.pinJugador.style.borderColor = '#444';
    els.loginError.style.display = 'none';
  };

  els.nombreJugador.oninput = () => {
    if (esperandoElegirNivel) {
      esperandoElegirNivel = false;
      els.selectorNivel.classList.add('oculto');
      els.btnEmpezar.textContent = 'Entrar / Registrarse';
    }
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
    const umbral = umbralParaNivel(nivelSeleccionado);
    const sigNivel = nivelSeleccionado + 1;
    els.btnNivelMas.title = `Consigue ${umbral} puntos en nivel ${nivelSeleccionado} para desbloquear el nivel ${sigNivel}`;
  }
}

function actualizarSelectorNivelFin() {
  const nivel = NIVELES.find(n => n.nivel === nivelSeleccionado) || NIVELES[0];
  els.nivelActualFin.textContent = `Nivel ${nivel.nivel} — ${nivel.distancia}m`;

  els.btnNivelMenosFin.disabled = nivelSeleccionado <= 1;
  els.btnNivelMasFin.disabled = nivelSeleccionado >= NIVELES.length;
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
  const zonas = getNumCuadrantes();
  els.indicadorNivel.classList.remove('oculto');
  els.indicadorNivel.textContent = `${infoNivel.distancia}m — Nivel ${infoNivel.nivel} — ${zonas} zonas`;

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

  // Cuenta atrás de 3 segundos para auto-avanzar
  if (cuentaAtrasTimer) clearInterval(cuentaAtrasTimer);
  let segundos = 3;
  els.cuentaAtras.textContent = `Siguiente en ${segundos}s...`;

  const avanzar = () => {
    if (cuentaAtrasTimer) {
      clearInterval(cuentaAtrasTimer);
      cuentaAtrasTimer = null;
    }
    els.cuentaAtras.textContent = '';
    callback();
  };

  els.btnSiguiente.onclick = avanzar;

  cuentaAtrasTimer = setInterval(() => {
    segundos--;
    if (segundos <= 0) {
      avanzar();
    } else {
      els.cuentaAtras.textContent = `Siguiente en ${segundos}s...`;
    }
  }, 1000);

  els.btnSiguiente.focus();
}

export async function mostrarFinRonda(tiros, callbackJugar, callbackInicio) {
  ocultarTodo();
  els.pantallaFin.classList.remove('oculto');
  els.overlay.classList.add('interactivo');

  const resultado = calcularPuntuacion(tiros, nivelSeleccionado);
  const cuadrantes = getNumCuadrantes();

  let esRecord, scores, nivelDesbloqueado, jugador;

  if (usandoFirestore) {
    try {
      const res = await guardarPuntuacionFirestore(nombreJugador, resultado, nivelSeleccionado, cuadrantes);
      esRecord = res.esRecord;
      scores = res.scores;
      nivelDesbloqueado = res.nivelDesbloqueado;
      jugador = scores[nombreJugador] || {};
    } catch {
      // Fallback a localStorage
      const res = guardarPuntuacion(nombreJugador, resultado, nivelSeleccionado, cuadrantes);
      esRecord = res.esRecord;
      scores = res.scores;
      nivelDesbloqueado = res.nivelDesbloqueado;
      jugador = scores[nombreJugador] || {};
    }
  } else {
    const res = guardarPuntuacion(nombreJugador, resultado, nivelSeleccionado, cuadrantes);
    esRecord = res.esRecord;
    scores = res.scores;
    nivelDesbloqueado = res.nivelDesbloqueado;
    jugador = scores[nombreJugador] || {};
  }

  // Guardar último nombre
  localStorage.setItem('tiro-con-arco-ultimo-nombre', nombreJugador);

  const nivel = NIVELES.find(n => n.nivel === nivelSeleccionado) || NIVELES[0];

  els.finPuntuacion.textContent = resultado.puntuacion;
  els.finDetalle.innerHTML = `
    Aciertos: ${resultado.aciertos}/${resultado.total} &nbsp;|&nbsp;
    Tiempo medio: ${resultado.tiempoPromedio} ms &nbsp;|&nbsp;
    ${nivel.distancia}m &nbsp;|&nbsp;
    ${cuadrantes} zonas
  `;

  let mensajeExtra = '';
  if (nivelDesbloqueado) {
    const nuevoNivel = NIVELES.find(n => n.nivel === (jugador.nivelDesbloqueado || 2));
    if (nuevoNivel) {
      mensajeExtra = `<br><span style="color:#ffd700;">🏆 ¡Nivel ${nuevoNivel.nivel} desbloqueado (${nuevoNivel.distancia}m, ${nuevoNivel.cuadrantes} zonas)!</span>`;
    }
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

  // Tabla de puntuaciones (Firestore si disponible, sino localStorage)
  await actualizarTabla();

  // Mostrar selector de nivel si tiene todos los niveles desbloqueados
  const tieneTodoDesbloqueado = (jugador.nivelDesbloqueado || 1) >= NIVELES.length;
  if (tieneTodoDesbloqueado) {
    nivelSeleccionado = nivelSeleccionado; // mantener el nivel actual
    actualizarSelectorNivelFin();
    els.selectorNivelFin.classList.remove('oculto');

    els.btnNivelMenosFin.onclick = () => {
      if (nivelSeleccionado > 1) {
        nivelSeleccionado--;
        actualizarSelectorNivelFin();
      }
    };
    els.btnNivelMasFin.onclick = () => {
      if (nivelSeleccionado < NIVELES.length) {
        nivelSeleccionado++;
        actualizarSelectorNivelFin();
      }
    };
  } else {
    els.selectorNivelFin.classList.add('oculto');
  }

  els.btnOtraRonda.onclick = async () => {
    detenerConfeti(els.canvasConfeti);
    els.canvasConfeti.classList.add('oculto');
    await callbackJugar(tieneTodoDesbloqueado ? nivelSeleccionado : undefined);
  };
  els.btnInicio.onclick = () => {
    detenerConfeti(els.canvasConfeti);
    els.canvasConfeti.classList.add('oculto');
    callbackInicio();
  };
  els.btnOtraRonda.focus();
}

async function actualizarTabla() {
  let tabla;
  try {
    tabla = usandoFirestore ? await obtenerLeaderboard(nombreJugador) : obtenerTablaPuntuaciones(nombreJugador);
  } catch {
    tabla = obtenerTablaPuntuaciones(nombreJugador);
  }

  if (!tabla || tabla.length === 0) {
    els.tablaBody.innerHTML = '<tr><td colspan="6" style="color:#888">Sin puntuaciones todavía</td></tr>';
    return;
  }

  els.tablaBody.innerHTML = tabla
    .map((entry) => {
      if (entry.separador) {
        return '<tr><td colspan="6" style="text-align:center;color:#888;padding:4px;">···</td></tr>';
      }
      const clase = entry.esActual ? 'mejor' : '';
      const recordInfo = entry.partidaRecord > 0
        ? `${entry.partidaRecord}/${entry.partidasTotales}`
        : '—';
      const nivelInfo = entry.nivelRecord || entry.nivelDesbloqueado || 1;
      const cuadInfo = entry.cuadrantesRecord || 4;
      return `
        <tr class="${clase}">
          <td>${entry.posicion || '?'}</td>
          <td>${escapeHtml(entry.nombre)}</td>
          <td>${entry.mejorPuntuacion}</td>
          <td>${nivelInfo}</td>
          <td>${cuadInfo}</td>
          <td>${recordInfo}</td>
        </tr>
      `;
    })
    .join('');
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
