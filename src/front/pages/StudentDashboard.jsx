import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useGlobalReducer from "../hooks/useGlobalReducer.jsx";

export const StudentDashboard = () => {
    const { store } = useGlobalReducer();
    const navigate = useNavigate();

    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedApp, setSelectedApp] = useState(null);

    useEffect(() => {
        const fetchMyApplications = async () => {
            const token = sessionStorage.getItem("token");
            try {
                const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/student/applications`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (response.ok) {
                    const data = await response.json();
                    setApplications(data);
                } else {
                    const errData = await response.json();
                    setError(errData.msg || "No se pudieron cargar tus postulaciones");
                }
            } catch (err) {
                console.error("Error cargando tus postulaciones:", err);
                setError("Error de conexión con el servidor");
            } finally {
                setLoading(false);
            }
        };

        if (store.user && store.user.role === "candidate") {
            fetchMyApplications();
        } else {
            setLoading(false);
        }
    }, [store.user]);

    const getStatusBadgeClass = (status) => {
        switch (status) {
            case "aceptado":
                return "bg-success-subtle text-success border border-success-subtle";
            case "rechazado":
                return "bg-danger-subtle text-danger border border-danger-subtle";
            case "revisado":
                return "bg-info-subtle text-info-emphasis border border-info-subtle";
            default:
                return "bg-warning-subtle text-warning-emphasis border border-warning-subtle";
        }
    };

    const getStatusDescription = (status) => {
        switch (status) {
            case "aceptado":
                return "¡Felicidades! La empresa avanzó tu perfil.";
            case "rechazado":
                return "Proceso cerrado para esta vacante.";
            case "revisado":
                return "La empresa ya revisó tu perfil y CV.";
            default:
                return "Esperando revisión de la empresa.";
        }
    };

    const formatUrl = (url) => {
        if (!url) return "#";
        return url.startsWith("http://") || url.startsWith("https://") ? url : `https://${url}`;
    };

    const formatDate = (isoDate) => {
        if (!isoDate) return "—";
        return new Date(isoDate).toLocaleDateString("es-ES", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    if (!store.user || store.user.role !== "candidate") {
        return (
            <div className="container py-5 text-center">
                <div className="card border rounded-4 shadow-sm p-5 mx-auto" style={{ maxWidth: "480px" }}>
                    <h3 className="fw-bold text-danger mb-2">Acceso Denegado</h3>
                    <p className="text-muted small mb-4">
                        Esta sección es exclusiva para estudiantes registrados en Worki.
                    </p>
                    <button className="btn btn-worki px-4" onClick={() => navigate("/")}>
                        Volver al inicio
                    </button>
                </div>
            </div>
        );
    }

    const totalCount = applications.length;
    const pendingCount = applications.filter((a) => a.status === "pendiente").length;
    const reviewedCount = applications.filter((a) => a.status === "revisado").length;
    const acceptedCount = applications.filter((a) => a.status === "aceptado").length;

    return (
        <div className="container mt-4">
            {/* Encabezado */}
            <div className="bg-white border rounded-4 p-4 mb-4 shadow-sm d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                <div>
                    <span className="badge bg-success-subtle text-success mb-2">Seguimiento Personal</span>
                    <h2 className="fw-bold mb-1">Mis Postulaciones</h2>
                    <p className="text-muted small mb-0">
                        Consulta el estado actualizado y los mensajes de cada empresa donde has aplicado.
                    </p>
                </div>
                <div className="d-flex flex-wrap gap-2">
                    <Link to="/profile" className="btn btn-outline-secondary rounded-3 px-3">
                        Completar perfil / CV
                    </Link>
                    <Link to="/" className="btn btn-worki px-4">
                        Explorar vacantes
                    </Link>
                </div>
            </div>

            {/* Aviso útil si aún no guarda su CV predeterminado */}
            {!store.user.default_cv_url && (
                <div className="alert alert-primary border-0 rounded-4 d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-4 shadow-sm">
                    <div className="small">
                        <strong>Tip Worki:</strong> guarda tu currículum en PDF y tus datos académicos en tu perfil para aplicar en 1 clic a futuras vacantes.
                    </div>
                    <Link to="/profile" className="btn btn-sm btn-primary rounded-3 flex-shrink-0">
                        Configurar perfil →
                    </Link>
                </div>
            )}

            {/* Tarjetas de métricas */}
            <div className="row g-3 mb-4">
                <div className="col-6 col-lg-3">
                    <div className="bg-white border rounded-4 p-3 shadow-sm">
                        <div className="text-muted small fw-medium">Total enviadas</div>
                        <div className="fs-3 fw-bold text-dark">{totalCount}</div>
                    </div>
                </div>
                <div className="col-6 col-lg-3">
                    <div className="bg-white border rounded-4 p-3 shadow-sm">
                        <div className="text-muted small fw-medium">Pendientes</div>
                        <div className="fs-3 fw-bold text-warning">{pendingCount}</div>
                    </div>
                </div>
                <div className="col-6 col-lg-3">
                    <div className="bg-white border rounded-4 p-3 shadow-sm">
                        <div className="text-muted small fw-medium">En revisión</div>
                        <div className="fs-3 fw-bold text-info">{reviewedCount}</div>
                    </div>
                </div>
                <div className="col-6 col-lg-3">
                    <div className="bg-white border rounded-4 p-3 shadow-sm">
                        <div className="text-muted small fw-medium">Aceptadas</div>
                        <div className="fs-3 fw-bold text-success">{acceptedCount}</div>
                    </div>
                </div>
            </div>

            {error && <div className="alert alert-danger rounded-3">{error}</div>}

            {loading ? (
                <div className="bg-white border rounded-4 p-5 text-center shadow-sm">
                    <div className="spinner-border text-primary" role="status"></div>
                    <p className="text-muted small mt-3 mb-0">Cargando tus postulaciones...</p>
                </div>
            ) : applications.length === 0 ? (
                <div className="bg-white border rounded-4 p-5 text-center shadow-sm">
                    <h5 className="fw-bold mb-2">Todavía no te has postulado a ninguna vacante</h5>
                    <p className="text-muted small mb-4">
                        Revisa las ofertas activas en Worki y da el primer paso hacia tu próxima experiencia.
                    </p>
                    <Link to="/" className="btn btn-worki px-4">
                        Ver vacantes disponibles
                    </Link>
                </div>
            ) : (
                <div className="bg-white border rounded-4 shadow-sm overflow-hidden">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light">
                                <tr className="small text-uppercase text-muted">
                                    <th className="ps-4 py-3">Vacante y Empresa</th>
                                    <th className="py-3">Fecha</th>
                                    <th className="py-3">Estado y respuesta</th>
                                    <th className="pe-4 py-3 text-end">Mi envío</th>
                                </tr>
                            </thead>
                            <tbody>
                                {applications.map((app) => {
                                    const answersList = app.answers || [];
                                    const companyInitial = app.company_name
                                        ? app.company_name.charAt(0).toUpperCase()
                                        : "E";

                                    return (
                                        <tr key={app.id}>
                                            <td className="ps-4 py-3">
                                                <div className="d-flex align-items-center gap-3">
                                                    <div className="worki-company-icon">
                                                        {app.company_logo ? (
                                                            <img src={app.company_logo} alt={app.company_name} />
                                                        ) : (
                                                            companyInitial
                                                        )}
                                                    </div>
                                                    <div>
                                                        <Link
                                                            to={`/jobs/${app.job_id}`}
                                                            className="fw-bold text-dark text-decoration-none d-block"
                                                        >
                                                            {app.job_title}
                                                        </Link>
                                                        <div className="text-muted small">{app.company_name}</div>
                                                        <div className="text-muted" style={{ fontSize: "0.74rem" }}>
                                                            {[app.job_modality, app.job_schedule, app.job_location]
                                                                .filter(Boolean)
                                                                .join(" · ")}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="text-muted small">{formatDate(app.created_at)}</td>
                                            <td style={{ maxWidth: "340px" }}>
                                                <div>
                                                    <span
                                                        className={`badge rounded-pill px-3 py-2 text-capitalize ${getStatusBadgeClass(
                                                            app.status
                                                        )}`}
                                                    >
                                                        {app.status}
                                                    </span>
                                                </div>
                                                <div className="text-muted mt-1" style={{ fontSize: "0.75rem" }}>
                                                    {getStatusDescription(app.status)}
                                                </div>
                                                {app.company_feedback && (
                                                    <div
                                                        className="mt-2 p-2 bg-light border-start border-3 border-primary rounded-end-3 small text-dark"
                                                        style={{ whiteSpace: "pre-line" }}
                                                    >
                                                        <span className="fw-bold text-primary d-block" style={{ fontSize: "0.72rem" }}>
                                                            Mensaje de {app.company_name}:
                                                        </span>
                                                        {app.company_feedback}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="pe-4 text-end">
                                                <div className="d-flex justify-content-end flex-wrap gap-1">
                                                    <a
                                                        href={formatUrl(app.cv_link)}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="btn btn-sm btn-outline-primary rounded-3"
                                                    >
                                                        Ver mi CV
                                                    </a>
                                                    {answersList.length > 0 && (
                                                        <button
                                                            className="btn btn-sm btn-outline-secondary rounded-3"
                                                            onClick={() => setSelectedApp(app)}
                                                        >
                                                            Respuestas ({answersList.length})
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Modal para ver las respuestas enviadas por el estudiante */}
            {selectedApp && (
                <div
                    className="modal show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: "rgba(15, 23, 42, 0.55)" }}
                    onClick={() => setSelectedApp(null)}
                >
                    <div
                        className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-content shadow-lg">
                            <div className="modal-header bg-light border-bottom px-4 py-3">
                                <div>
                                    <h5 className="modal-title fw-bold mb-0">Detalle de mi postulación</h5>
                                    <small className="text-muted">
                                        {selectedApp.job_title} · {selectedApp.company_name}
                                    </small>
                                </div>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setSelectedApp(null)}
                                ></button>
                            </div>

                            <div className="modal-body p-4">
                                {selectedApp.company_feedback && (
                                    <div className="p-3 bg-primary-subtle bg-opacity-25 border border-primary-subtle rounded-3 mb-4">
                                        <div className="fw-bold small text-primary mb-1">
                                            Mensaje de {selectedApp.company_name}
                                        </div>
                                        <div className="small text-dark" style={{ whiteSpace: "pre-line" }}>
                                            {selectedApp.company_feedback}
                                        </div>
                                    </div>
                                )}

                                <h6 className="fw-bold mb-2">Mis respuestas enviadas</h6>
                                {(selectedApp.answers || []).map((item, index) => (
                                    <div className="mb-3 p-3 bg-light rounded-3 border" key={index}>
                                        <div className="fw-bold small text-primary mb-1">
                                            {index + 1}. {item.question}
                                        </div>
                                        <div className="text-dark small mb-0" style={{ whiteSpace: "pre-line" }}>
                                            {item.answer}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="modal-footer border-top px-4 py-3">
                                <button
                                    type="button"
                                    className="btn btn-secondary btn-sm rounded-3 px-3"
                                    onClick={() => setSelectedApp(null)}
                                >
                                    Cerrar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
