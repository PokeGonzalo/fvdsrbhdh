const db = require("../config/db")

// ======================
// OBTENER ITEMS
// ======================

const getStoreItems = (req, res) => {

    const query = `
    SELECT *
    FROM itemtienda
    WHERE activo = TRUE
    AND tipoItem != 'APODO_LOGRO'
`

    db.query(
        query,
        (err, result) => {

            if (err) {
                return res
                    .status(500)
                    .json(err)
            }

            res.json(result)
        }
    )
}

// ======================
// COMPRAR ITEM
// ======================

const buyItem = (req, res) => {

    const {
        idUsuario,
        idItem
    } = req.body

    const itemQuery = `
        SELECT *
        FROM itemtienda
        WHERE idItem = ?
    `

    db.query(
        itemQuery,
        [idItem],

        (err, itemResult) => {

            if (
                err ||
                itemResult.length === 0
            ) {
                return res
                    .status(404)
                    .json({
                        message:
                            "Item no encontrado"
                    })
            }

            const item =
                itemResult[0]

            const userQuery = `
                SELECT monedas
                FROM usuario
                WHERE idUsuario = ?
            `

            db.query(
                userQuery,
                [idUsuario],

                (
                    err,
                    userResult
                ) => {

                    if (
                        err ||
                        userResult.length === 0
                    ) {
                        return res
                            .status(404)
                            .json({
                                message:
                                    "Usuario no encontrado"
                            })
                    }

                    const monedas =
                        userResult[0]
                            .monedas

                    if (
                        monedas <
                        item.precioMonedas
                    ) {
                        return res
                            .status(400)
                            .json({
                                message:
                                    "Monedas insuficientes"
                            })
                    }

                    // ======================
                    // FUNCIÓN DE COMPRA
                    // ======================

                    const realizarCompra = () => {

                        // Descontar monedas

                        db.query(
                            `
                            UPDATE usuario
                            SET monedas = monedas - ?
                            WHERE idUsuario = ?
                            `,
                            [
                                item.precioMonedas,
                                idUsuario
                            ]
                        )

                        // Inventario

                        if (
                            item.tipoItem ===
                            "APODO"
                        ) {

                            db.query(
                                `
                                INSERT INTO usuarioitem
                                (
                                    idUsuario,
                                    idItem,
                                    cantidad
                                )
                                VALUES
                                (
                                    ?,
                                    ?,
                                    1
                                )
                                `,
                                [
                                    idUsuario,
                                    idItem
                                ]
                            )

                        } else {

                            db.query(
                                `
                                INSERT INTO usuarioitem
                                (
                                    idUsuario,
                                    idItem,
                                    cantidad
                                )
                                VALUES
                                (
                                    ?,
                                    ?,
                                    1
                                )
                                ON DUPLICATE KEY UPDATE
                                cantidad =
                                    cantidad + 1
                                `,
                                [
                                    idUsuario,
                                    idItem
                                ]
                            )
                        }

                        // Registrar movimiento

                        db.query(
                            `
                            INSERT INTO movimientomoneda
                            (
                                idUsuario,
                                cantidad,
                                tipoMovimiento,
                                descripcion
                            )
                            VALUES
                            (
                                ?,
                                ?,
                                'COMPRA',
                                ?
                            )
                            `,
                            [
                                idUsuario,
                                -item.precioMonedas,
                                item.nombreItem
                            ]
                        )

                        return res.json({

                            message:
                                "Compra realizada",

                            monedasRestantes:
                                monedas -
                                item.precioMonedas
                        })
                    }

                    // ======================
                    // VALIDAR APODOS
                    // ======================

                    if (
                        item.tipoItem ===
                        "APODO"
                    ) {

                        db.query(
                            `
                            SELECT *
                            FROM usuarioitem
                            WHERE idUsuario = ?
                            AND idItem = ?
                            `,
                            [
                                idUsuario,
                                idItem
                            ],

                            (
                                err,
                                existing
                            ) => {

                                if (err) {
                                    return res
                                        .status(500)
                                        .json(err)
                                }

                                if (
                                    existing.length > 0
                                ) {

                                    return res
                                        .status(400)
                                        .json({
                                            message:
                                                "Ya tienes este apodo"
                                        })
                                }

                                realizarCompra()
                            }
                        )

                    } else {

                        realizarCompra()
                    }
                }
            )
        }
    )
}

const activateBooster = (req, res) => {
    const { idUsuario, idItem } = req.body;

    // 1. Verificar si ya tiene un booster activo
    const checkActiveQuery = `
        SELECT *
        FROM usuarioboosteractivo
        WHERE idUsuario = ?
        AND activo = 1
        AND fechaExpiracion > NOW()
    `;

    db.query(checkActiveQuery, [idUsuario], (err, activeResult) => {
        if (err) {
            return res.status(500).json(err);
        }

        if (activeResult.length > 0) {
            return res.status(400).json({
                message: "Ya tienes un booster activo"
            });
        }

        // 2. Obtener el multiplicador del item
        const getItemQuery = `
            SELECT valorItem
            FROM itemtienda
            WHERE idItem = ?
            AND tipoItem = 'BOOSTER'
        `;

        db.query(getItemQuery, [idItem], (err, itemResult) => {
            if (err) {
                return res.status(500).json(err);
            }

            if (itemResult.length === 0) {
                return res.status(404).json({
                    message: "Booster no encontrado"
                });
            }

            const multiplicador = itemResult[0].valorItem;

            // 3. Verificar que tenga unidades disponibles
            const checkInventoryQuery = `
                SELECT cantidad
                FROM usuarioitem
                WHERE idUsuario = ?
                AND idItem = ?
            `;

            db.query(
                checkInventoryQuery,
                [idUsuario, idItem],
                (err, inventoryResult) => {
                    if (err) {
                        return res.status(500).json(err);
                    }

                    if (
                        inventoryResult.length === 0 ||
                        inventoryResult[0].cantidad <= 0
                    ) {
                        return res.status(400).json({
                            message: "No tienes unidades disponibles"
                        });
                    }

                    // 4. Descontar una unidad del inventario
                    const discountQuery = `
                        UPDATE usuarioitem
                        SET cantidad = cantidad - 1
                        WHERE idUsuario = ?
                        AND idItem = ?
                        AND cantidad > 0
                    `;

                    db.query(
                        discountQuery,
                        [idUsuario, idItem],
                        (err, discountResult) => {
                            if (err) {
                                return res.status(500).json(err);
                            }

                            if (discountResult.affectedRows === 0) {
                                return res.status(400).json({
                                    message: "No tienes unidades disponibles"
                                });
                            }

                            // 5. Registrar el booster activo
                            const insertQuery = `
                                INSERT INTO usuarioboosteractivo
                                (
                                    idUsuario,
                                    idItem,
                                    multiplicador,
                                    activo,
                                    fechaExpiracion
                                )
                                VALUES (
                                    ?,
                                    ?,
                                    ?,
                                    1,
                                    DATE_ADD(NOW(), INTERVAL 5 MINUTE)
                                )
                            `;

                            db.query(
                                insertQuery,
                                [
                                    idUsuario,
                                    idItem,
                                    multiplicador
                                ],
                                (err) => {
                                    if (err) {
                                        // Devolver la unidad si falla el registro
                                        db.query(
                                            `
                                            UPDATE usuarioitem
                                            SET cantidad = cantidad + 1
                                            WHERE idUsuario = ?
                                            AND idItem = ?
                                            `,
                                            [idUsuario, idItem]
                                        );

                                        return res.status(500).json(err);
                                    }

                                    return res.json({
                                        message: "Booster activado durante 5 minutos",
                                        multiplicador
                                    });
                                }
                            );
                        }
                    );
                }
            );
        });
    });
};

const getInventory = (req, res) => {

    const { idUsuario } = req.params

    const query = `

        SELECT

    i.idItem,
    i.nombreItem,
    i.descripcion,
    i.tipoItem,

    ui.cantidad

FROM usuarioitem ui

INNER JOIN itemtienda i
    ON ui.idItem = i.idItem

WHERE ui.idUsuario = ?
    `

    db.query(
        query,
        [idUsuario],

        (err, result) => {

            if (err) {
                return res
                    .status(500)
                    .json(err)
            }

            res.json(result)
        }
    )
}

const getActiveBooster = (req, res) => {

    const { idUsuario } = req.params

    const query = `
        SELECT
            multiplicador,
            fechaExpiracion
        FROM usuarioboosteractivo
        WHERE idUsuario = ?
        AND activo = 1
        AND fechaExpiracion > NOW()
        LIMIT 1
    `

    db.query(
        query,
        [idUsuario],
        (err, result) => {

            if (err)
                return res.status(500).json(err)

            if (result.length === 0) {

                return res.json({
                    multiplicador: 1,
                    activo: false
                })
            }

            res.json({
                activo: true,
                multiplicador:
                    result[0].multiplicador,
                fechaExpiracion:
                    result[0].fechaExpiracion
            })
        }
    )
}

module.exports = {
    getStoreItems,
    buyItem,
    getInventory,
    activateBooster,
    getActiveBooster
}