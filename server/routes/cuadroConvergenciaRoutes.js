const express = require('express');
const router = express.Router();
const verifyToken = require('../middlewares/verifyToken');
const { pacienteDelUsuario, sesionDelUsuario } = require('../middlewares/duenoClinico');
const {
  guardarCuadroConvergencia,
  obtenerCuadroConvergencia
} = require('../controllers/cuadroConvergenciaController');

router.post('/:pacienteId', verifyToken, pacienteDelUsuario(), guardarCuadroConvergencia);
router.get('/:pacienteId', verifyToken, pacienteDelUsuario(), obtenerCuadroConvergencia);

module.exports = router;