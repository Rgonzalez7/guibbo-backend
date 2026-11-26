// routes/sesionesIntervencionRoutes.js

const express = require('express');
const router = express.Router();
const verifyToken = require('../middlewares/verifyToken');
const { pacienteDelUsuario, sesionDelUsuario } = require('../middlewares/duenoClinico');
const {
  crearSesionIntervencion,
  obtenerSesionesPorPaciente,
  eliminarSesion
} = require('../controllers/sesionesIntervencionController');

router.post('/', verifyToken, pacienteDelUsuario('pacienteId', 'body'), crearSesionIntervencion);
router.get('/:pacienteId', verifyToken, pacienteDelUsuario(), obtenerSesionesPorPaciente);
router.delete('/eliminar/:id', verifyToken, eliminarSesion);

module.exports = router;