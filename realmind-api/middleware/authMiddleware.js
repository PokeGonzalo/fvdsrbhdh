
const jwt = require("jsonwebtoken");
const db = require("../config/db");

const verificarToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "No autorizado. Falta el token." });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || "REALMIND_SECRET"
        );

        req.usuarioId = decoded.id;

        next();
    } catch (error) {
        return res.status(401).json({ message: "Token inválido o expirado." });
    }
};

const verificarAdmin = (req, res, next) => {
    const query = "SELECT idRol FROM usuario WHERE idUsuario = ?";

    db.query(query, [req.usuarioId], (err, results) => {
        if (err) {
            console.error("Error verificando rol:", err);
            return res.status(500).json({ message: "Error al verificar permisos." });
        }

        if (results.length === 0 || results[0].idRol !== 1) {
            return res.status(403).json({
                message: "No tenés permisos para acceder a esta sección."
            });
        }

        next();
    });
};

module.exports = { verificarToken, verificarAdmin };
