// server/middlewares/sinOperadores.js
//
// Quita del body las claves que empiezan con "$".
// Sin esto, mandar { "email": { "$ne": null } } convertía un campo en una
// consulta de Mongo (inyección NoSQL).
function limpiar(v, prof = 0) {
  if (prof > 20 || v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) v[i] = limpiar(v[i], prof + 1);
    return v;
  }
  for (const k of Object.keys(v)) {
    if (k.startsWith("$")) delete v[k];
    else v[k] = limpiar(v[k], prof + 1);
  }
  return v;
}

module.exports = function sinOperadores(req, _res, next) {
  if (req.body && typeof req.body === "object") limpiar(req.body);
  // La query no hace falta: Express 5 la lee con el parser simple, que no arma
  // objetos anidados (?email[$ne]= llega como una clave de texto).
  next();
};
