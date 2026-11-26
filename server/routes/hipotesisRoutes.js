const express = require('express');
const router = express.Router();
const verifyToken = require('../middlewares/verifyToken');
const { pacienteDelUsuario, sesionDelUsuario } = require('../middlewares/duenoClinico');
const {
  guardarHipotesis,
  obtenerHipotesis
} = require('../controllers/hipotesisController');

router.post('/:pacienteId', verifyToken, pacienteDelUsuario(), guardarHipotesis);
router.get('/:pacienteId', verifyToken, pacienteDelUsuario(), obtenerHipotesis);

module.exports = router;