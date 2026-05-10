const PARTICULAS = 150;
const GRAVEDAD = 0.15;
const COLORS = ['#ffd700', '#ff6b6b', '#4ecdc4', '#45b7d1', '#f9ca24',
  '#6c5ce7', '#a29bfe', '#fd79a8', '#00b894', '#e17055'];

let particulas = [];
let animando = false;
let animId = null;

function crearParticula(cx, cy) {
  const angulo = Math.random() * Math.PI * 2;
  const velocidad = 3 + Math.random() * 8;
  return {
    x: cx,
    y: cy,
    vx: Math.cos(angulo) * velocidad,
    vy: Math.sin(angulo) * velocidad - 4,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    tamaño: 4 + Math.random() * 6,
    rotacion: Math.random() * 360,
    velRotacion: (Math.random() - 0.5) * 15,
    vida: 1,
    decaimiento: 0.005 + Math.random() * 0.015,
  };
}

export function lanzarConfeti(canvas) {
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  particulas = [];
  for (let i = 0; i < PARTICULAS; i++) {
    particulas.push(crearParticula(cx, cy - 50));
  }

  if (!animando) {
    animando = true;
    animar(canvas);
  }
}

function animar(canvas) {
  const ctx = canvas.getContext('2d');

  function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let vivas = false;

    for (const p of particulas) {
      if (p.vida <= 0) continue;
      vivas = true;

      p.vy += GRAVEDAD;
      p.x += p.vx;
      p.y += p.vy;
      p.rotacion += p.velRotacion;
      p.vida -= p.decaimiento;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotacion * Math.PI) / 180);
      ctx.globalAlpha = Math.max(0, p.vida);
      ctx.fillStyle = p.color;

      // Forma de rectángulo (papelito)
      ctx.fillRect(-p.tamaño / 2, -p.tamaño / 4, p.tamaño, p.tamaño / 2);

      ctx.restore();
    }

    if (vivas) {
      animId = requestAnimationFrame(frame);
    } else {
      animando = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  if (animId) cancelAnimationFrame(animId);
  animId = requestAnimationFrame(frame);
}

export function detenerConfeti(canvas) {
  if (animId) {
    cancelAnimationFrame(animId);
    animId = null;
  }
  animando = false;
  particulas = [];
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}
