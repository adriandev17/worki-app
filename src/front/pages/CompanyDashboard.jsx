import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useGlobalReducer from "../hooks/useGlobalReducer.jsx";

export const CompanyDashboard = () => {
    const { store } = useGlobalReducer();
    const navigate = useNavigate();

    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Modal de ficha completa + feedback
    const [selectedApp, setSelectedApp] = useState(null);
    const [modalStatus, setModalStatus] = useState("pendiente");
    const [modalFeedback, setModalFeedback] = useState("");
    const [savingModal, setSavingModal] = useState(false);

    // Filtros del panel
    const [jobFilter, setJobFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [updatingId, setUpdatingId] = useState(null);

    // Notificación flotante (Toast)
    const [toast, setToast] = useState(null);
    const toastTimerRef = useRef(null);

    const showToast = (message, type = "success") => {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        setToast({ message, type });
        toastTimerRef.current = setTimeout(() => setToast(null), 3500);
    };

    useEffect(() => {
        return () => {
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        };
    }, []);

    useEffect(() => {
        const fetchApplications = async () => {
            const token = sessionStorage.getItem("token");
            try {
                const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/company/applications`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                if (response.ok) {
                    const data = await response.json();
                    setApplications(data);
                } else {
                    const errData = await response.json();
                    setError(errData.msg || "No se pudieron cargar las postulaciones");
                }
            } catch (err) {
                console.error("Error cargando postulaciones:", err);
                setError("Error de conexión con el servidor");
            } finally {
                setLoading(false);
            }
        };

        if (store.user && store.user.role === "company") {
            fetchApplications();
        } else {
            setLoading(false);
        }
    }, [store.user]);

    const openCandidateModal = (app) => {
        setSelectedApp(app);
        setModalStatus(app.status || "pendiente");
        setModalFeedback(app.company_feedback || "");
    };

    const handleQuickStatusChange = async (applicationId, newStatus) => {
        const token = sessionStorage.getItem("token");
        setUpdatingId(applicationId);

        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/application/${applicationId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ status: newStatus })
            });

            if (response.ok) {
                const data = await response.json();
                setApplications((prev) =>
                    prev.map((app) => (app.id === applicationId ? data.application : app))
                );
                if (selectedApp && selectedApp.id === applicationId) {
                    setSelectedApp(data.application);
                    setModalStatus(data.application.status);
                }
                showToast(`Estado actualizado a "${newStatus}"`, "success");
            } else {
                const errData = await response.json();
                showToast(errData.msg || "Error al actualizar el estado", "danger");
            }
        } catch (err) {
            console.error("Error actualizando estado:", err);
            showToast("Error de conexión con el servidor", "danger");
        } finally {
            setUpdatingId(null);
        }
    };

    const handleSaveModalReview = async (e) => {
        e.preventDefault();
        if (!selectedApp) return;

        const token = sessionStorage.getItem("token");
        setSavingModal(true);

        try {
            const response = await fetch(
                `${import.meta.env.VITE_BACKEND_URL}/api/application/${selectedApp.id}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        status: modalStatus,
                        company_feedback: modalFeedback
                    })
                }
            );

            const data = await response.json();
            if (response.ok) {
                setApplications((prev) =>
                    prev.map((app) => (app.id === selectedApp.id ? data.application : app))
                );
                setSelectedApp(data.application);
                showToast("Estado y mensaje guardados correctamente", "success");
            } else {
                showToast(data.msg || "No se pudo guardar la evaluación", "danger");
            }
        } catch (err) {
            console.error("Error guardando evaluación:", err);
            showToast("Error de conexión con el servidor", "danger");
        } finally {
            setSavingModal(false);
        }
    };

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

    if (!store.user || store.user.role !== "company") {
        return (
            <div className="container py-5 text-center">
                <div className="card border rounded-4 shadow-sm p-5 mx-auto" style={{ maxWidth: "480px" }}>
                    <h3 className="fw-bold text-danger mb-2">Acceso Denegado</h3>
                    <p className="text-muted small mb-4">
                        Esta sección es exclusiva para empresas registradas en Worki.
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

    const uniqueJobs = [...new Set(applications.map((a) => a.job_title).filter(Boolean))];

    const filteredApps = applications.filter((app) => {
        const matchesJob = !jobFilter || app.job_title === jobFilter;
        const matchesStatus = !statusFilter || app.status === statusFilter;
        return matchesJob && matchesStatus;
    });

    return (
        <div className="container mt-4">
            {toast && (
                <div
                    className="position-fixed top-0 end-0 p-3"
                    style={{ zIndex: 1080, maxWidth: "360px" }}
                >
                    <div
                        className={`alert alert-${toast.type} fade show shadow mb-0 d-flex align-items-center justify-content-between gap-2 rounded-3`}
                        role="alert"
                    >
                        <span className="fw-semibold small">{toast.message}</span>
                        <button
                            type="button"
                            className="btn-close btn-sm position-static p-1"
                            aria-label="Cerrar"
                            onClick={() => setToast(null)}
                        ></button>
                    </div>
                </div>
            )}

            {/* Encabezado */}
            <div className="bg-white border rounded-4 p-4 mb-4 shadow-sm d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                <div>
                    <span className="badge bg-primary-subtle text-primary mb-2">Gestión de Candidatos</span>
                    <h2 className="fw-bold mb-1">Postulantes Recibidos</h2>
                    <p className="text-muted small mb-0">
                        Revisa el perfil académico, CV y respuestas de cada estudiante y envíales feedback directo.
                    </p>
                </div>
                <div className="d-flex flex-wrap gap-2">
                    <Link to="/create-job" className="btn btn-worki px-3">
                        + Nueva vacante
                    </Link>
                    <button
                        className="btn btn-outline-secondary rounded-3 px-3"
                        onClick={() => navigate("/")}
                    >
                        ← Mis vacantes
                    </button>
                </div>
            </div>

            {/* Tarjetas de métricas */}
            <div className="row g-3 mb-4">
                <div className="col-6 col-lg-3">
                    <div className="bg-white border rounded-4 p-3 shadow-sm">
                        <div className="text-muted small fw-medium">Total postulantes</div>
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
                        <div className="text-muted small fw-medium">Aceptados</div>
                        <div className="fs-3 fw-bold text-success">{acceptedCount}</div>
                    </div>
                </div>
            </div>

            {/* Filtros */}
            {applications.length > 0 && (
                <div className="worki-filter-bar p-3 mb-4">
                    <div className="row g-2 align-items-center">
                        <div className="col-md-5">
                            <select
                                className="form-select border-0 bg-light rounded-3 py-2"
                                value={jobFilter}
                                onChange={(e) => setJobFilter(e.target.value)}
                            >
                                <option value="">Todas las vacantes</option>
                                {uniqueJobs.map((title) => (
                                    <option key={title} value={title}>
                                        {title}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="col-md-4">
                            <select
                                className="form-select border-0 bg-light rounded-3 py-2"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="">Todos los estados</option>
                                <option value="pendiente">Pendiente</option>
                                <option value="revisado">Revisado</option>
                                <option value="aceptado">Aceptado</option>
                                <option value="rechazado">Rechazado</option>
                            </select>
                        </div>
                        <div className="col-md-3 text-end">
                            <button
                                className="btn btn-outline-secondary btn-sm w-100 py-2 rounded-3"
                                onClick={() => {
                                    setJobFilter("");
                                    setStatusFilter("");
                                }}
                                disabled={!jobFilter && !statusFilter}
                            >
                                Limpiar filtros
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {error && <div className="alert alert-danger rounded-3">{error}</div>}

            {loading ? (
                <div className="bg-white border rounded-4 p-5 text-center shadow-sm">
                    <div className="spinner-border text-primary" role="status"></div>
                    <p className="text-muted small mt-3 mb-0">Cargando postulaciones...</p>
                </div>
            ) : applications.length === 0 ? (
                <div className="bg-white border rounded-4 p-5 text-center shadow-sm">
                    <h5 className="fw-bold mb-2">Aún no tienes postulantes</h5>
                    <p className="text-muted small mb-4">
                        Cuando los estudiantes apliquen a tus vacantes, verás sus perfiles, CVs y respuestas aquí.
                    </p>
                    <Link to="/create-job" className="btn btn-worki px-4">
                        Publicar una vacante
                    </Link>
                </div>
            ) : filteredApps.length === 0 ? (
                <div className="bg-white border rounded-4 p-5 text-center shadow-sm">
                    <h6 className="fw-bold mb-1">Sin resultados con esos filtros</h6>
                    <p className="text-muted small mb-0">
                        Prueba cambiando la vacante o el estado seleccionado.
                    </p>
                </div>
            ) : (
                <div className="bg-white border rounded-4 shadow-sm overflow-hidden">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light">
                                <tr className="small text-uppercase text-muted">
                                    <th className="ps-4 py-3">Candidato</th>
                                    <th className="py-3">Vacante</th>
                                    <th className="py-3">Fecha</th>
                                    <th className="py-3">Perfil y CV</th>
                                    <th className="py-3">Estado</th>
                                    <th className="pe-4 py-3">Cambio rápido</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredApps.map((app) => {
                                    const answersList = app.answers || [];
                                    const initial = app.candidate_name
                                        ? app.candidate_name.charAt(0).toUpperCase()
                                        : "C";

                                    return (
                                        <tr key={app.id}>
                                            <td className="ps-4 py-3">
                                                <div className="d-flex align-items-center gap-2">
                                                    <span className="worki-avatar flex-shrink-0">{initial}</span>
                                                    <div>
                                                        <div className="fw-semibold text-dark">
                                                            {app.candidate_name}
                                                        </div>
                                                        <div className="text-muted small">
                                                            {app.candidate_email}
                                                        </div>
                                                        {(app.candidate_career || app.candidate_university) && (
                                                            <div className="text-primary" style={{ fontSize: "0.75rem" }}>
                                                                {[app.candidate_career, app.candidate_university]
                                                                    .filter(Boolean)
                                                                    .join(" · ")}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="fw-semibold text-dark">{app.job_title}</td>
                                            <td className="text-muted small">{formatDate(app.created_at)}</td>
                                            <td>
                                                <div className="d-flex flex-wrap gap-1">
                                                    <button
                                                        className="btn btn-sm btn-worki px-2 py-1"
                                                        onClick={() => openCandidateModal(app)}
                                                    >
                                                        Ver ficha{answersList.length > 0 ? ` (${answersList.length})` : ""}
                                                    </button>
                                                    <a
                                                        href={formatUrl(app.cv_link)}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="btn btn-sm btn-outline-primary rounded-3"
                                                    >
                                                        PDF
                                                    </a>
                                                </div>
                                            </td>
                                            <td>
                                                <span
                                                    className={`badge rounded-pill px-3 py-2 text-capitalize ${getStatusBadgeClass(
                                                        app.status
                                                    )}`}
                                                >
                                                    {app.status}
                                                </span>
                                                {app.company_feedback && (
                                                    <div className="text-muted mt-1" style={{ fontSize: "0.72rem" }}>
                                                        💬 Mensaje enviado
                                                    </div>
                                                )}
                                            </td>
                                            <td className="pe-4" style={{ minWidth: "145px" }}>
                                                <select
                                                    className="form-select form-select-sm bg-light border-0 rounded-3"
                                                    value={app.status}
                                                    disabled={updatingId === app.id}
                                                    onChange={(e) => handleQuickStatusChange(app.id, e.target.value)}
                                                >
                                                    <option value="pendiente">Pendiente</option>
                                                    <option value="revisado">Revisado</option>
                                                    <option value="aceptado">Aceptado</option>
                                                    <option value="rechazado">Rechazado</option>
                                                </select>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Modal de Ficha Completa del Candidato + Feedback */}
            {selectedApp && (
                <div
                    className="modal show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: "rgba(15, 23, 42, 0.55)" }}
                    onClick={() => !savingModal && setSelectedApp(null)}
                >
                    <div
                        className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-content shadow-lg">
                            <div className="modal-header bg-light border-bottom px-4 py-3">
                                <div>
                                    <h5 className="modal-title fw-bold mb-0">{selectedApp.candidate_name}</h5>
                                    <small className="text-muted">
                                        {selectedApp.job_title} · {selectedApp.candidate_email}
                                    </small>
                                </div>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setSelectedApp(null)}
                                    disabled={savingModal}
                                ></button>
                            </div>

                            <div className="modal-body p-4">
                                {/* Perfil académico */}
                                <div className="p-3 bg-light rounded-4 border mb-4">
                                    <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
                                        <h6 className="fw-bold mb-0">Perfil del estudiante</h6>
                                        <div className="d-flex gap-2">
                                            {selectedApp.candidate_portfolio_url && (
                                                <a
                                                    href={formatUrl(selectedApp.candidate_portfolio_url)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="btn btn-outline-secondary btn-sm rounded-3"
                                                >
                                                    Portafolio / LinkedIn ↗
                                                </a>
                                            )}
                                            <a
                                                href={formatUrl(selectedApp.cv_link)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn btn-outline-primary btn-sm rounded-3"
                                            >
                                                Abrir CV en PDF
                                            </a>
                                        </div>
                                    </div>

                                    {selectedApp.candidate_bio && (
                                        <p className="text-secondary small mb-3">{selectedApp.candidate_bio}</p>
                                    )}

                                    <div className="row g-2 small mb-2">
                                        <div className="col-sm-6">
                                            <span className="text-muted">Universidad: </span>
                                            <strong className="text-dark">
                                                {selectedApp.candidate_university || "No especificada"}
                                            </strong>
                                        </div>
                                        <div className="col-sm-6">
                                            <span className="text-muted">Carrera: </span>
                                            <strong className="text-dark">
                                                {selectedApp.candidate_career || "No especificada"}
                                            </strong>
                                        </div>
                                        <div className="col-sm-6">
                                            <span className="text-muted">Semestre / Año: </span>
                                            <strong className="text-dark">
                                                {selectedApp.candidate_semester || "No especificado"}
                                            </strong>
                                        </div>
                                        <div className="col-sm-6">
                                            <span className="text-muted">Disponibilidad: </span>
                                            <strong className="text-dark">
                                                {selectedApp.candidate_availability || "No especificada"}
                                            </strong>
                                        </div>
                                    </div>

                                    {selectedApp.candidate_skills && selectedApp.candidate_skills.length > 0 && (
                                        <div className="mt-3 pt-2 border-top">
                                            <div className="text-muted small mb-2">Habilidades:</div>
                                            <div className="d-flex flex-wrap gap-1">
                                                {selectedApp.candidate_skills.map((skill) => (
                                                    <span
                                                        key={skill}
                                                        className="badge bg-white text-primary border border-primary-subtle rounded-pill px-2 py-1"
                                                    >
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Respuestas al cuestionario */}
                                {selectedApp.answers && selectedApp.answers.length > 0 && (
                                    <div className="mb-4">
                                        <h6 className="fw-bold mb-2">Respuestas a preguntas filtro</h6>
                                        {selectedApp.answers.map((item, index) => (
                                            <div className="mb-2 p-3 bg-light rounded-3 border" key={index}>
                                                <div className="fw-bold small text-primary mb-1">
                                                    {index + 1}. {item.question}
                                                </div>
                                                <div className="text-dark small mb-0" style={{ whiteSpace: "pre-line" }}>
                                                    {item.answer}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Evaluación y mensaje para el estudiante */}
                                <form onSubmit={handleSaveModalReview} className="p-3 bg-primary-subtle bg-opacity-25 rounded-4 border border-primary-subtle">
                                    <h6 className="fw-bold mb-3">Evaluación y mensaje para el candidato</h6>
                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Estado de la postulación
                                        </label>
                                        <select
                                            className="form-select bg-white rounded-3"
                                            value={modalStatus}
                                            onChange={(e) => setModalStatus(e.target.value)}
                                            disabled={savingModal}
                                        >
                                            <option value="pendiente">Pendiente</option>
                                            <option value="revisado">Revisado</option>
                                            <option value="aceptado">Aceptado</option>
                                            <option value="rechazado">Rechazado</option>
                                        </select>
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Mensaje o próximos pasos (opcional, visible para el estudiante)
                                        </label>
                                        <textarea
                                            className="form-control bg-white rounded-3"
                                            rows="3"
                                            placeholder="Ej: ¡Hola! Nos encantó tu perfil. Te escribiremos mañana por correo para coordinar una entrevista corta."
                                            value={modalFeedback}
                                            onChange={(e) => setModalFeedback(e.target.value)}
                                            disabled={savingModal}
                                        />
                                    </div>

                                    <div className="d-flex justify-content-end gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary btn-sm rounded-3 px-3"
                                            onClick={() => setSelectedApp(null)}
                                            disabled={savingModal}
                                        >
                                            Cerrar
                                        </button>
                                        <button
                                            type="submit"
                                            className="btn btn-worki btn-sm px-4"
                                            disabled={savingModal}
                                        >
                                            {savingModal ? "Guardando..." : "Guardar evaluación"}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
