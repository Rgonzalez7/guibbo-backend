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

// Sin registro público: las cuentas las crean el súper usuario, el admin de
// carrera y la importación. Antes aceptaba el `rol` del cuerpo y cualquiera
// podía crearse una cuenta "super".
router.post("/login", login);

// recuperación por correo
router.post("/recuperar", recuperar);

// primer cambio (password genérica)
router.post("/primer-cambio", primerCambio);

// reset por token del email
router.post("/reset-password", resetPassword);

// 🔒 Cambio de contraseña con la sesión ya iniciada
router.put("/cambiar-password", verifyToken, cambiarPassword);

module.exports = router;