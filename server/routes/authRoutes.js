// server/routes/authRoutes.js
const express = require("express");
const router = express.Router();

const {
  login,
  recuperar,
  primerCambio,
  resetPassword,
  cambiarPassword,
} = require("../controllers/authController");

const verifyToken = require("../middlewares/verifyToken");
const limiteIntentos = require("../middlewares/limiteIntentos");

// Sin registro público: las cuentas las crean el súper usuario, el admin de
// carrera y la importación. Antes aceptaba el `rol` del cuerpo y cualquiera
// podía crearse una cuenta "super".
router.post("/login", limiteIntentos({ nombre: "login", max: 10 }), login);

// recuperación por correo
router.post("/recuperar", limiteIntentos({ nombre: "recuperar", max: 5 }), recuperar);

// primer cambio (password genérica)
router.post("/primer-cambio", limiteIntentos({ nombre: "primer-cambio", max: 10 }), primerCambio);

// reset por token del email
router.post("/reset-password", limiteIntentos({ nombre: "reset", max: 10 }), resetPassword);

// 🔒 Cambio de contraseña con la sesión ya iniciada
router.put("/cambiar-password", verifyToken, cambiarPassword);

module.exports = router;