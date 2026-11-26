const express = require('express');
const router = express.Router();
const {
  obtenerDiagnosticoFinal,
  guardarDiagnosticoFinal
} = require('../controllers/diagnosticoFinalController');

const verifyToken = require('../middlewares/verifyToken');
const { pacienteDelUsuario, sesionDelUsuario } = require('../middlewares/duenoClinico');

router.get('/:pacienteId', verifyToken, pacienteDelUsuario(), obtenerDiagnosticoFinal);
router.post('/:pacienteId', verifyToken, pacienteDelUsuario(), guardarDiagnosticoFinal);

module.exports = router;