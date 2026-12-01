
const db = require("../config/db");

// Obtener todos los usuarios, sin exponer contraseñas ni hashes.
const obtenerUsuarios = (req, res) => {
    const query = `
        SELECT
            u.idUsuario,
            u.nombre,
            u.email,
            u.fechaRegistro,
            u.idRol,
            r.nombreRol,
            u.idPlan,
            p.nombrePlan,
            u.monedas
        FROM usuario u
        INNER JOIN rolusuario r ON u.idRol = r.idRol
        INNER JOIN planpago p ON u.idPlan = p.idPlan
        ORDER BY u.fechaRegistro DESC
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.error("Error obteniendo usuarios:", err);
            return res.status(500).json({
                message: "No se pudieron obtener los usuarios."
            });
        }

        res.json(results);
    });
};

// Eliminar un usuario y sus datos asociados.
const eliminarUsuario = (req, res) => {
    const idUsuario = Number(req.params.id);

    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
        return res.status(400).json({ message: "ID de usuario inválido." });
    }

    if (idUsuario === Number(req.usuarioId)) {
        return res.status(400).json({
            message: "No podés eliminar tu propia cuenta de administrador."
        });
    }

    db.beginTransaction((transactionError) => {
        if (transactionError) {
            console.error("Error iniciando transacción:", transactionError);
            return res.status(500).json({ message: "No se pudo iniciar la eliminación." });
        }

        const rollbackError = (error, message) => {
            console.error(message, error);
            db.rollback(() => {
                res.status(500).json({
                    message: "No se pudo eliminar el usuario. No se guardaron los cambios."
                });
            });
        };

        db.query(
            "SELECT idUsuario, idRol FROM usuario WHERE idUsuario = ? FOR UPDATE",
            [idUsuario],
            (err, users) => {
                if (err) return rollbackError(err, "Error buscando usuario:");
                
                if (users.length === 0) {
                    return db.rollback(() => {
                        res.status(404).json({ message: "El usuario no existe." });
                    });
                }

                if (users[0].idRol === 1) {
                    return db.rollback(() => {
                        res.status(403).json({
                            message: "No está permitido eliminar cuentas de administrador."
                        });
                    });
                }

                const tareas = [
                    ["DELETE FROM amigo WHERE idUsuario1 = ? OR idUsuario2 = ?", [idUsuario, idUsuario]],
                    ["DELETE FROM likepublicacion WHERE idUsuario = ? OR idPublicacion IN (SELECT idPublicacion FROM publicacion WHERE idUsuario = ?)", [idUsuario, idUsuario]],
                    ["DELETE FROM respuestausuario WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM respuestausuario WHERE idPartida IN (SELECT idPartida FROM partida WHERE idUsuario = ?)", [idUsuario]],
                    ["DELETE FROM partida WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM publicacion WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM ranking WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM logactividad WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM movimientomoneda WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM notificacion WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM usuarioboosteractivo WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM usuariohistoria WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM usuariohistoriapregunta WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM usuarioitem WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM usuariologro WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM avatar WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM perfilusuario WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM sesionusuario WHERE idUsuario = ?", [idUsuario]],
                    ["DELETE FROM usuario WHERE idUsuario = ?", [idUsuario]]
                ];

                const ejecutarTarea = (index) => {
                    if (index >= tareas.length) {
                        return db.commit((commitError) => {
                            if (commitError) {
                                return rollbackError(commitError, "Error confirmando eliminación:");
                            }

                            res.json({
                                message: "Usuario y sus datos asociados eliminados correctamente."
                            });
                        });
                    }

                    const [sql, params] = tareas[index];

                    db.query(sql, params, (queryError) => {
                        if (queryError) {
                            return rollbackError(queryError, "Error eliminando datos del usuario:");
                        }

                        ejecutarTarea(index + 1);
                    });
                };

                ejecutarTarea(0);
            }
        );
    });
};

module.exports = { obtenerUsuarios, eliminarUsuario };
