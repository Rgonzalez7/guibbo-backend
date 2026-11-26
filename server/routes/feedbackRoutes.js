const express = require('express');
const router = express.Router();
const verifyToken = require('../middlewares/auth');
const { pacienteDelUsuario, sesionDelUsuario } = require('../middlewares/duenoClinico');
const {
    generarRetroalimentacion,
    obtenerRetroalimentacion
  } = require('../controllers/feedbackController');
  

// Ruta protegida
router.get('/sesion/:sessionId', verifyToken, sesionDelUsuario('sessionId'), generarRetroalimentacion);
router.get('/consultar/:sessionId', verifyToken, sesionDelUsuario('sessionId'), obtenerRetroalimentacion);

module.exports = router;
