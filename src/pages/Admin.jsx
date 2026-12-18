
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/admin.css";

const API_URL = "https://realmind-api.onrender.com/api/admin";

function Admin() {
    const navigate = useNavigate();

    const [usuarios, setUsuarios] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const cerrarSesion = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
    };

    const obtenerUsuarios = async () => {
        const token = localStorage.getItem("token");

        if (!token) {
            navigate("/");
            return;
        }

        try {
            setCargando(true);
            setError("");

            const response = await fetch(`${API_URL}/usuarios`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (response.status === 401) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                navigate("/");
                return;
            }

            if (response.status === 403) {
                navigate("/home");
                return;
            }

            if (!response.ok) {
                throw new Error(data.message || "No se pudieron cargar los usuarios.");
            }

            setUsuarios(data);
        } catch (err) {
            setError(err.message || "Error al conectar con el servidor.");
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        const usuario = JSON.parse(localStorage.getItem("user") || "null");

        if (!usuario || Number(usuario.idRol) !== 1) {
            navigate("/");
            return;
        }

        obtenerUsuarios();
    }, []);

    const eliminarUsuario = async (idUsuario, nombre) => {
        const confirmar = window.confirm(
            `¿Estás seguro de que querés eliminar a ${nombre}?\n\nSe eliminarán también sus datos asociados. Esta acción no se puede deshacer.`
        );

        if (!confirmar) return;

        const token = localStorage.getItem("token");

        try {
            const response = await fetch(`${API_URL}/usuarios/${idUsuario}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || "No se pudo eliminar el usuario.");
                return;
            }

            setUsuarios((actuales) =>
                actuales.filter((usuario) => usuario.idUsuario !== idUsuario)
            );

            alert("Usuario eliminado correctamente.");
        } catch (err) {
            alert("No se pudo conectar con el servidor.");
        }
    };

    const formatearFecha = (fecha) => {
        if (!fecha) return "—";

        return new Date(fecha).toLocaleDateString("es-AR");
    };

    return (
        <div className="admin-container">
            <header className="admin-header">
                <div>
                    <h1>Panel de Administración</h1>
                    <p>Gestioná los usuarios registrados en RealMind.</p>
                </div>

                <button
                    className="admin-home-button"
                    onClick={cerrarSesion}
                >
                    Cerrar sesión
                </button>
            </header>

            <section className="admin-content">
                <div className="admin-section-header">
                    <h2>Usuarios registrados</h2>
                    <button
                        className="admin-refresh-button"
                        onClick={obtenerUsuarios}
                    >
                        Actualizar
                    </button>
                </div>

                {cargando ? (
                    <p className="admin-message">Cargando usuarios...</p>
                ) : error ? (
                    <p className="admin-error">{error}</p>
                ) : usuarios.length === 0 ? (
                    <p className="admin-message">
                        No hay usuarios registrados.
                    </p>
                ) : (
                    <div className="admin-table-wrapper">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Nombre</th>
                                    <th>Email</th>
                                    <th>Fecha de registro</th>
                                    <th>Rol</th>
                                    <th>Plan</th>
                                    <th>Monedas</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>

                            <tbody>
                                {usuarios.map((usuario) => (
                                    <tr key={usuario.idUsuario}>
                                        <td>{usuario.nombre}</td>
                                        <td>{usuario.email}</td>
                                        <td>{formatearFecha(usuario.fechaRegistro)}</td>
                                        <td>{usuario.nombreRol}</td>
                                        <td>{usuario.nombrePlan}</td>
                                        <td>{usuario.monedas}</td>
                                        <td>
                                            {Number(usuario.idRol) === 1 ? (
                                                <span className="admin-protected">
                                                    Protegido
                                                </span>
                                            ) : (
                                                <button
                                                    className="admin-delete-button"
                                                    onClick={() =>
                                                        eliminarUsuario(
                                                            usuario.idUsuario,
                                                            usuario.nombre
                                                        )
                                                    }
                                                >
                                                    Eliminar
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {!cargando && !error && (
                    <p className="admin-total">
                        Total de usuarios: {usuarios.length}
                    </p>
                )}
            </section>
        </div>
    );
}

export default Admin;
