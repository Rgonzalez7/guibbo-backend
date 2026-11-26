// server/routes/userRoutes.js
const express = require("express");
const router = express.Router();

const multer = require("multer");
const path = require("path");

const verifyToken = require("../middlewares/verifyToken");
const {
  getPerfil,
  updatePerfil,
  actualizarFotoPerfil,
} = require("../controllers/userController");

// ===== Multer config =====
const EXT_IMAGEN = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "public/uploads"),
  filename: (req, file, cb) => {
    // La extensión sale del tipo, nunca del nombre: un .html subido como
    // «foto» se serviría como página desde /uploads.
    const ext = EXT_IMAGEN[file.mimetype] || ".jpg";
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    if (EXT_IMAGEN[file.mimetype]) return cb(null, true);
    cb(new Error("Solo se aceptan imágenes JPG, PNG o WebP."));
  },
});

// ===== Perfil =====
router.get("/perfil", verifyToken, getPerfil);
router.put("/perfil", verifyToken, updatePerfil);

// ===== Foto (match con frontend: PUT /usuarios/foto) =====
router.put("/foto", verifyToken, upload.single("foto"), actualizarFotoPerfil);

module.exports = router;