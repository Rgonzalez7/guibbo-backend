const express = require('express');
const router = express.Router();
const { guardarConsentimiento, obtenerConsentimiento } = require('../controllers/consentimientoController');
const verifyToken = require('../middlewares/verifyToken');
const { pacienteDelUsuario, sesionDelUsuario } = require('../middlewares/duenoClinico');

router.post('/guardar/:pacienteId', verifyToken, pacienteDelUsuario(), guardarConsentimiento);
router.get('/obtener/:pacienteId', verifyToken, pacienteDelUsuario(), obtenerConsentimiento);

module.exports = router;