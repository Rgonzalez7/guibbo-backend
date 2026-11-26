// server/middlewares/duenoClinico.js
//
// La parte clínica (pacientes, sus sesiones, consentimientos, hipótesis,
// diagnóstico, cuadro de convergencia) buscaba los datos solo por el id que
// manda el navegador: cualquiera con sesión leía o cambiaba los de otro.
// Estos controles van DESPUÉS de verifyToken y responden 404 (no 403) para no
// confirmar que el id existe.
const mongoose = require("mongoose");
const Paciente = require("../models/paciente");
const Session = require("../models/session");

function idDe(req) {
  return String(req.user?.id || req.user?._id || "");
}

function valido(id) {
  return mongoose.Types.ObjectId.isValid(String(id || ""));
}

// El paciente (de params o del body) es del usuario.
function pacienteDelUsuario(campo = "pacienteId", donde = "params") {
  return async (req, res, next) => {
    try {
      const pacienteId = (donde === "body" ? req.body : req.params)?.[campo];
      const usuario = idDe(req);
      if (!usuario || !valido(pacienteId)) {
        return res.status(404).json({ message: "Paciente no encontrado." });
      }
      const existe = await Paciente.exists({ _id: pacienteId, usuarioId: usuario });
      if (!existe) return res.status(404).json({ message: "Paciente no encontrado." });
      next();
    } catch (err) {
      console.error("[pacienteDelUsuario]", err?.message || err);
      res.status(500).json({ message: "Error verificando el paciente." });
    }
  };
}

// La sesión clínica (de params o del body) es del usuario.
function sesionDelUsuario(campo = "id", donde = "params") {
  return async (req, res, next) => {
    try {
      const sessionId = (donde === "body" ? req.body : req.params)?.[campo];
      const usuario = idDe(req);
      if (!usuario || !valido(sessionId)) {
        return res.status(404).json({ message: "Sesión no encontrada." });
      }
      const existe = await Session.exists({ _id: sessionId, userId: usuario });
      if (!existe) return res.status(404).json({ message: "Sesión no encontrada." });
      next();
    } catch (err) {
      console.error("[sesionDelUsuario]", err?.message || err);
      res.status(500).json({ message: "Error verificando la sesión." });
    }
  };
}

module.exports = { pacienteDelUsuario, sesionDelUsuario };
