
const express = require("express");
const router = express.Router();

const {
    obtenerUsuarios,
    eliminarUsuario
} = require("../controllers/adminController");

const {
    verificarToken,
    verificarAdmin
} = require("../middleware/authMiddleware");

router.get("/usuarios", verificarToken, verificarAdmin, obtenerUsuarios);
router.delete("/usuarios/:id", verificarToken, verificarAdmin, eliminarUsuario);

module.exports = router;
