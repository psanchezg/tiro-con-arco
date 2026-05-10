import { initializeApp } from 'firebase/app';
import {
  getFirestore, doc, getDoc, setDoc, collection, query,
  orderBy, limit, getDocs, serverTimestamp
} from 'firebase/firestore';
import firebaseConfig from './firebase-config.json';
import { umbralParaNivel } from './puntuacion.js';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Hash simple del PIN (SHA-256) — en el lado del cliente
async function hashPin(pin) {
  const encoder = new TextEncoder();
  const data = encoder.encode(pin);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Registrar un nuevo usuario. Retorna true si se creó, false si ya existe.
 */
export async function registrarUsuario(nombre, pin) {
  const userId = nombre.toLowerCase().trim();
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) return false;

  const pinHash = await hashPin(pin);
  await setDoc(userRef, {
    nombre: nombre.trim(),
    pinHash,
    nivelDesbloqueado: 1,
    createdAt: serverTimestamp(),
  });

  return true;
}

/**
 * Iniciar sesión. Retorna { ok, nombre, nivelDesbloqueado } o { ok: false, error }.
 */
export async function login(nombre, pin) {
  const userId = nombre.toLowerCase().trim();
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) return { ok: false, error: 'Usuario no encontrado' };

  const data = userSnap.data();
  const pinHash = await hashPin(pin);

  if (pinHash !== data.pinHash) return { ok: false, error: 'PIN incorrecto' };

  return {
    ok: true,
    nombre: data.nombre,
    nivelDesbloqueado: data.nivelDesbloqueado || 1,
  };
}

/**
 * Guardar puntuación y actualizar high score si corresponde.
 */
export async function guardarPuntuacionFirestore(nombre, resultado, nivel, cuadrantes) {
  const userId = nombre.toLowerCase().trim();
  const highScoreRef = doc(db, 'highScores', userId);

  // Leer estado actual
  const snap = await getDoc(highScoreRef);
  const actual = snap.exists() ? snap.data() : {
    nombre: nombre.trim(),
    mejorPuntuacion: 0,
    partidasTotales: 0,
    partidaRecord: 0,
    nivelRecord: 1,
    nivelDesbloqueado: 1,
    cuadrantesRecord: 4,
  };

  const partidasTotales = (actual.partidasTotales || 0) + 1;
  let mejorPuntuacion = actual.mejorPuntuacion || 0;
  let partidaRecord = actual.partidaRecord || 0;
  let nivelRecord = actual.nivelRecord || 1;
  let cuadrantesRecord = actual.cuadrantesRecord || 4;
  let nivelDesbloqueado = actual.nivelDesbloqueado || 1;

  const esRecord = resultado.puntuacion > mejorPuntuacion;
  if (esRecord) {
    mejorPuntuacion = resultado.puntuacion;
    partidaRecord = partidasTotales;
    nivelRecord = nivel;
    cuadrantesRecord = cuadrantes;
  }

  // Verificar desbloqueo de nivel
  const umbralNivel = umbralParaNivel(nivel);
  if (resultado.puntuacion >= umbralNivel && nivelDesbloqueado < (nivel + 1)) {
    nivelDesbloqueado = nivel + 1;
  }

  // Guardar
  await setDoc(highScoreRef, {
    nombre: nombre.trim(),
    mejorPuntuacion,
    partidasTotales,
    partidaRecord,
    nivelRecord,
    nivelDesbloqueado,
    cuadrantesRecord,
    updatedAt: Date.now(),
  });

  // También actualizar nivelDesbloqueado en perfil
  const userRef = doc(db, 'users', userId);
  try {
    await setDoc(userRef, { nivelDesbloqueado }, { merge: true });
  } catch {
    // Si el perfil no existe, no pasa nada
  }

  return {
    esRecord,
    scores: { [nombre]: { mejorPuntuacion, partidasTotales, partidaRecord, nivelRecord, nivelDesbloqueado, cuadrantesRecord } },
    nivelDesbloqueado: nivelDesbloqueado > nivel,
  };
}

/**
 * Obtener el nivel desbloqueado de un usuario.
 */
export async function obtenerNivelDesbloqueadoFirestore(nombre) {
  const userId = nombre.toLowerCase().trim();
  const snap = await getDoc(doc(db, 'highScores', userId));
  return snap.exists() ? (snap.data().nivelDesbloqueado || 1) : 1;
}

function formatearEntrada(doc) {
  const d = doc.data();
  return {
    nombre: d.nombre,
    mejorPuntuacion: d.mejorPuntuacion || 0,
    partidasTotales: d.partidasTotales || 0,
    partidaRecord: d.partidaRecord || 0,
    nivelDesbloqueado: d.nivelDesbloqueado || 1,
    nivelRecord: d.nivelRecord || 1,
    cuadrantesRecord: d.cuadrantesRecord || 4,
  };
}

/**
 * Obtener tabla de puntuaciones con contexto del jugador actual.
 * - Top 10
 * - Si el jugador no está en el top 10: "..." + 2 vecinos arriba + jugador + 2 vecinos abajo
 */
export async function obtenerLeaderboard(nombreJugador) {
  const col = collection(db, 'highScores');

  // Leer todas las puntuaciones ordenadas (para juegos pequeños esto es viable)
  const snap = await getDocs(query(col, orderBy('mejorPuntuacion', 'desc'), limit(50)));
  const todas = snap.docs.map(formatearEntrada);

  const top10 = todas.slice(0, 10).map((e, i) => ({
    ...e,
    posicion: i + 1,
    esActual: e.nombre === nombreJugador,
  }));

  const idxJugador = todas.findIndex(e => e.nombre === nombreJugador);
  if (idxJugador === -1 || idxJugador < 10) {
    // Jugador no encontrado o ya está en el top 10
    return top10;
  }

  // Jugador fuera del top 10 — mostrar contexto
  const posicion = idxJugador + 1;
  const inicio = Math.max(10, idxJugador - 2);
  const fin = Math.min(todas.length, idxJugador + 3);
  const contexto = todas.slice(inicio, fin).map((e, i) => ({
    ...e,
    posicion: inicio + i + 1,
    esActual: e.nombre === nombreJugador,
  }));

  // Solo mostrar separador si hay hueco entre el top 10 y el contexto
  const hayHueco = inicio > 10;
  return [
    ...top10,
    ...(hayHueco ? [{ separador: true }] : []),
    ...contexto,
  ];
}

export { db };
