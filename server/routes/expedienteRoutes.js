const express = require('express');
const router = express.Router();
const verifyToken = require('../middlewares/auth');
const { pacienteDelUsuario, sesionDelUsuario } = require('../middlewares/duenoClinico');
const { crearExpediente, obtenerExpedientePorSesion, editarExpediente, listarExpedientesDelUsuario } = require('../controllers/expedienteController');

router.post('/crear', verifyToken, sesionDelUsuario('sessionId', 'body'), crearExpediente);
router.get('/sesion/:sessionId', verifyToken, sesionDelUsuario('sessionId'), obtenerExpedientePorSesion);
router.get('/mios', verifyToken, listarExpedientesDelUsuario);
router.put('/editar/:id', verifyToken, editarExpediente);

module.exports = router;
