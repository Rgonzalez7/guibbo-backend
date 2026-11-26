const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Extrae el token después de 'Bearer'

  if (!token)
    return res.status(401).json({ message: 'Acceso denegado. Token no proporcionado.' });

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    // El token del enlace de «olvidé mi contraseña» no sirve como sesión.
    if (verified?.purpose) return res.status(401).json({ message: 'Token inválido.' });
    req.user = verified;
    next();
  } catch (err) {
    res.status(403).json({ message: 'Token inválido.' });
  }
};

module.exports = verifyToken;
