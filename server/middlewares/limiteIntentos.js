// server/middlewares/limiteIntentos.js
//
// Límite de intentos en memoria (Fly corre una sola máquina). Frena la fuerza
// bruta sobre el login y la recuperación: N intentos por IP y por correo en la
// ventana; pasado el tope, 429 con los segundos que faltan.
const cubetas = new Map();

function ipDe(req) {
  return String(req.headers["fly-client-ip"] || req.ip || req.socket?.remoteAddress || "");
}

function limiteIntentos({ nombre, max = 10, ventanaMs = 15 * 60 * 1000 }) {
  return (req, res, next) => {
    const ahora = Date.now();
    const correo = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const claves = [`${nombre}:ip:${ipDe(req)}`];
    if (correo) claves.push(`${nombre}:correo:${correo}`);

    for (const k of claves) {
      let c = cubetas.get(k);
      if (!c || c.hasta <= ahora) {
        c = { n: 0, hasta: ahora + ventanaMs };
        cubetas.set(k, c);
      }
      c.n += 1;
      if (c.n > max) {
        const seg = Math.ceil((c.hasta - ahora) / 1000);
        res.set("Retry-After", String(seg));
        return res.status(429).json({
          message: `Demasiados intentos. Probá de nuevo en ${Math.ceil(seg / 60)} min.`,
        });
      }
    }
    next();
  };
}

// Limpieza para que el mapa no crezca sin fin.
setInterval(() => {
  const ahora = Date.now();
  for (const [k, c] of cubetas) if (c.hasta <= ahora) cubetas.delete(k);
}, 5 * 60 * 1000).unref();

module.exports = limiteIntentos;
