import { initUI, mostrarInicio, getNombreJugador, iniciarPartidaUI, mostrarHUD, ocultarHUD, mostrarResultadoTiro, mostrarFinRonda } from './ui.js';
import { renderizarDiana, resaltarZona, generarZonasObjetivo, formatearZona, obtenerZona, nombreZona, zonasIguales, radioParaNivel, cuadrantesParaNivel, setRadioMax, setNumCuadrantes } from './diana.js';
import { crearCursor, actualizarCursor, prepararSiguienteTiro, renderizarCursor } from './cursor.js';
import { obtenerNivelDesbloqueado } from './puntuacion.js';
import { obtenerNivelDesbloqueadoFirestore } from './firebase.js';

const DEBUG = false;
const NIVEL_FORZADO = 0; // 0 = automático, 1/2/3 = forzar nivel
const CUADRANTES_FORZADO = 0; // 0 = valor por defecto de diana.js, 4/6/8 = forzar cuadrantes

const ESTADOS = {
  INICIO: 'inicio',
  NUEVA_RONDA: 'nueva_ronda',
  APUNTANDO: 'apuntando',
  ESPERANDO_DISPARO: 'esperando_disparo',
  RESULTADO_TIRO: 'resultado_tiro',
  FIN_RONDA: 'fin_ronda',
};

export function iniciarJuego() {
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  initUI();

  let estado = ESTADOS.INICIO;
  let cursor = null;
  let zonasObjetivo = [];
  let tiroActual = 0;
  let tirosResultados = [];
  let ultimoTiempo = performance.now();
  let radioMax = 280;
  let nivelActual = 1;

  function gameLoop(ahora) {
    const dt = ahora - ultimoTiempo;
    ultimoTiempo = ahora;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    renderizarDiana(ctx, cx, cy);

    const enJuego = estado === ESTADOS.APUNTANDO || estado === ESTADOS.ESPERANDO_DISPARO;
    if (enJuego && zonasObjetivo[tiroActual]) {
      resaltarZona(ctx, cx, cy, zonasObjetivo[tiroActual]);
    }

    if (enJuego && cursor) {
      const resultado = actualizarCursor(cursor, cx, cy, radioMax, zonasObjetivo[tiroActual], dt);

      if (resultado.evento === 'tiempo_agotado') {
        tirosResultados.push({
          resultado: 'fallo_no_disparo',
          zonaObjetivo: zonasObjetivo[tiroActual],
        });
        estado = ESTADOS.RESULTADO_TIRO;
        ocultarHUD();
        mostrarResultadoTiro({ acierto: false, tipo: 'fallo_no_disparo', esUltimoTiro: tiroActual >= 2 }, avanzarTiro);
      } else {
        // Actualizar estado del juego según fase del cursor
        if (cursor.faseActual === 'merodeando' && cursor.enZonaObjetivo) {
          estado = ESTADOS.ESPERANDO_DISPARO;
        } else if (cursor.faseActual !== 'merodeando') {
          estado = ESTADOS.APUNTANDO;
        }
      }

      renderizarCursor(ctx, cursor);

      // Debug visual (activar con DEBUG=true)
      if (DEBUG && cursor) {
        const zonaActual = obtenerZona(cursor.x, cursor.y, cx, cy);
        const zonaObj = zonasObjetivo[tiroActual];
        const coincide = zonaActual && zonasIguales(zonaActual, zonaObj);

        const yBase = 560;
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillRect(10, yBase - 10, 580, 45);

        ctx.font = '12px monospace';
        ctx.textAlign = 'left';

        ctx.fillStyle = '#aaa';
        ctx.fillText('DEBUG — Zona actual:', 20, yBase + 5);
        ctx.fillStyle = zonaActual ? '#fff' : '#f44';
        ctx.fillText(zonaActual ? nombreZona(zonaActual) : 'FUERA DE DIANA', 170, yBase + 5);

        ctx.fillStyle = '#aaa';
        ctx.fillText('Objetivo:', 20, yBase + 22);
        ctx.fillStyle = '#ffd700';
        ctx.fillText(zonaObj ? formatearZona(zonaObj) : '—', 170, yBase + 22);

        ctx.fillStyle = coincide ? '#4caf50' : '#f44336';
        ctx.fillText(coincide ? '✓ COINCIDEN' : '✗ NO COINCIDEN', 380, yBase + 14);
      }
    }

    requestAnimationFrame(gameLoop);
  }

  function disparar() {
    if ((estado !== ESTADOS.APUNTANDO && estado !== ESTADOS.ESPERANDO_DISPARO) || !cursor) return;

    const enMerodeo = cursor.enZonaObjetivo && cursor._entroEnZona > 0;

    if (enMerodeo) {
      const tiempoReaccion = Math.round(performance.now() - cursor._entroEnZona);
      tirosResultados.push({
        resultado: 'acierto',
        tiempoReaccion,
        zonaObjetivo: zonasObjetivo[tiroActual],
      });
      estado = ESTADOS.RESULTADO_TIRO;
      ocultarHUD();
      mostrarResultadoTiro({ acierto: true, tiempoReaccion, esUltimoTiro: tiroActual >= 2 }, avanzarTiro);
    } else {
      const zonaActual = obtenerZona(cursor.x, cursor.y, cx, cy);
      const zonaObj = zonasObjetivo[tiroActual];
      const debugInfo = DEBUG ? `
        <div style="font-size:11px;color:#aaa;margin-top:4px;line-height:1.4">
          Cursor: (${Math.round(cursor.x)}, ${Math.round(cursor.y)})<br>
          Zona actual: ${zonaActual ? nombreZona(zonaActual) : 'fuera de diana'}<br>
          Zona objetivo: ${zonaObj ? formatearZona(zonaObj) : '?'}<br>
          Fase: ${cursor.faseActual} | enZonaObj: ${cursor.enZonaObjetivo}<br>
          _entroEnZona: ${cursor._entroEnZona > 0 ? Math.round(performance.now() - cursor._entroEnZona) + 'ms' : 'no iniciado'}
        </div>
      ` : '';

      tirosResultados.push({
        resultado: 'fallo_equivocado',
        zonaObjetivo: zonasObjetivo[tiroActual],
      });
      estado = ESTADOS.RESULTADO_TIRO;
      ocultarHUD();
      mostrarResultadoTiro({ acierto: false, tipo: 'fallo_equivocado', debugInfo, esUltimoTiro: tiroActual >= 2 }, avanzarTiro);
    }
  }

  function onKeyDown(e) {
    if (e.code === 'Space' || e.key === ' ') {
      // No interceptar si el foco está en un elemento interactivo (botón, input)
      const tag = document.activeElement?.tagName;
      const isInput = document.activeElement?.isContentEditable
        || tag === 'INPUT'
        || tag === 'TEXTAREA'
        || tag === 'SELECT'
        || tag === 'BUTTON';
      if (isInput) return;

      e.preventDefault();
      disparar();
    }
  }

  function avanzarTiro() {
    tiroActual++;
    if (tiroActual >= 3) {
      estado = ESTADOS.FIN_RONDA;
      ocultarHUD();
      mostrarFinRonda(tirosResultados, empezarNuevaRonda, volverInicio);
    } else {
      prepararSiguienteTiro(cursor, cx, cy, radioMax, zonasObjetivo[tiroActual]);
      estado = ESTADOS.APUNTANDO;
      mostrarHUD(tiroActual + 1, zonasObjetivo[tiroActual], formatearZona, nivelActual);
    }
  }

  async function empezarNuevaRonda(nivelElegido) {
    // Recalcular nivel por si se ha desbloqueado uno nuevo
    const nombre = getNombreJugador();
    if (NIVEL_FORZADO > 0) {
      nivelActual = NIVEL_FORZADO;
    } else if (nivelElegido) {
      nivelActual = nivelElegido;
    } else {
      try {
        nivelActual = await obtenerNivelDesbloqueadoFirestore(nombre);
      } catch {
        nivelActual = obtenerNivelDesbloqueado(nombre);
      }
    }
    aplicarNivel();

    zonasObjetivo = generarZonasObjetivo(3);
    tiroActual = 0;
    tirosResultados = [];
    cursor = crearCursor(cx, cy);
    prepararSiguienteTiro(cursor, cx, cy, radioMax, zonasObjetivo[0]);
    estado = ESTADOS.APUNTANDO;
    iniciarPartidaUI(1, zonasObjetivo[0], formatearZona, nivelActual);
  }

  function volverInicio() {
    estado = ESTADOS.INICIO;
    cursor = null;
    zonasObjetivo = [];
    tiroActual = 0;
    tirosResultados = [];
    mostrarInicio(onEmpezar);
  }

  async function onEmpezar(nombre, nivelDesbloqueado) {
    nivelActual = NIVEL_FORZADO > 0 ? NIVEL_FORZADO : (nivelDesbloqueado || obtenerNivelDesbloqueado(nombre));
    aplicarNivel();
    await empezarNuevaRonda(nivelActual);
  }

  function aplicarNivel() {
    radioMax = radioParaNivel(nivelActual);
    setRadioMax(radioMax);
    const c = CUADRANTES_FORZADO > 0 ? CUADRANTES_FORZADO : cuadrantesParaNivel(nivelActual);
    setNumCuadrantes(c);
  }

  document.addEventListener('keydown', onKeyDown);

  // Botón de disparo táctil
  const btnDisparar = document.getElementById('btn-disparar');
  btnDisparar.addEventListener('click', (e) => {
    e.preventDefault();
    disparar();
  });
  btnDisparar.addEventListener('touchstart', (e) => {
    e.preventDefault();
    disparar();
  });

  mostrarInicio(onEmpezar);
  requestAnimationFrame(gameLoop);
}
