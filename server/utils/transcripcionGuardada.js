// server/utils/transcripcionGuardada.js
//
// En la simulación, cada turno lo guarda el servidor en
// respuestas.rolePlaying.transcripcion.turns, pero el texto que leen los
// análisis (payload.transcripcion) lo arma el navegador. Si la página se
// recargó o el navegador no lo mandó, el payload queda vacío y el análisis se
// rechazaba aunque la sesión sí estaba guardada. Aquí se rehace desde lo
// guardado, con el mismo formato que usa el navegador.

const ETIQUETA = { terapeuta: "Terapeuta", ter: "Terapeuta", estudiante: "Terapeuta", paciente: "Paciente", pac: "Paciente" };

function textoDeTurnos(turns) {
  if (!Array.isArray(turns)) return "";
  return turns
    .map((t) => {
      const texto = String(t?.text || t?.texto || "").trim();
      if (!texto) return "";
      const quien = ETIQUETA[String(t?.speaker || "").trim().toLowerCase()];
      return quien ? `${quien}: ${texto}` : texto;
    })
    .filter(Boolean)
    .join("\n");
}

function transcripcionGuardada(rp) {
  const t = rp?.transcripcion;
  if (typeof t === "string") return t.trim();
  if (!t || typeof t !== "object") return "";
  return (
    String(t?.depuracion?.finalText || "").trim() ||
    textoDeTurnos(t.turns) ||
    String(t?.raw?.text || "").trim()
  );
}

// Los datos de la sesión guardados en la instancia, con la transcripción
// rehecha si el payload no la trae.
function datosDeSesion(inst) {
  const rp = inst?.respuestas?.rolePlaying || {};
  const base = rp?.payload || rp?.sessionData || rp?.data || {};
  const tiene = String(base?.transcripcion || base?.transcription || base?.textoTranscripcion || "").trim();
  if (tiene) return base;
  const guardada = transcripcionGuardada(rp);
  return guardada ? { ...base, transcripcion: guardada } : base;
}

module.exports = { datosDeSesion, transcripcionGuardada, textoDeTurnos };
