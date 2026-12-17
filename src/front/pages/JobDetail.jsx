import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useGlobalReducer from "../hooks/useGlobalReducer.jsx";

export const JobDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { store } = useGlobalReducer();

    const [job, setJob] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [hasApplied, setHasApplied] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [savingToggle, setSavingToggle] = useState(false);

    // Modal de postulación
    const [showApplyModal, setShowApplyModal] = useState(false);
    const [answers, setAnswers] = useState([]);
    const [useSavedCv, setUseSavedCv] = useState(false);
    const [cvFile, setCvFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [applyError, setApplyError] = useState("");

    // Toast
    const [toast, setToast] = useState(null);
    const toastTimerRef = useRef(null);

    const isCandidate = Boolean(store.user && store.user.role === "candidate");
    const isOwner = Boolean(
        store.user &&
        store.user.role === "company" &&
        job &&
        Number(store.user.id) === Number(job.company_id)
    );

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
        const fetchJob = async () => {
            setLoading(true);
            setError("");
            try {
                const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/jobs/${id}`);
                if (response.ok) {
                    const data = await response.json();
                    setJob(data);
                } else {
                    const errData = await response.json();
                    setError(errData.msg || "No encontramos esta vacante.");
                }
            } catch (err) {
                console.error("Error cargando detalle de vacante:", err);
                setError("Error de conexión con el servidor.");
            } finally {
                setLoading(false);
            }
        };

        fetchJob();
    }, [id]);

    // Verificar si el estudiante ya se postuló o la tiene guardada
    useEffect(() => {
        if (!isCandidate || !job) {
            setHasApplied(false);
            setIsSaved(false);
            return;
        }

        const token = sessionStorage.getItem("token");
        if (!token) return;

        const fetchCandidateStatus = async () => {
            try {
                const [appsRes, savedRes] = await Promise.all([
                    fetch(`${import.meta.env.VITE_BACKEND_URL}/api/student/applications`, {
                        headers: { Authorization: `Bearer ${token}` }
                    }),
                    fetch(`${import.meta.env.VITE_BACKEND_URL}/api/saved-jobs`, {
                        headers: { Authorization: `Bearer ${token}` }
                    })
                ]);

                if (appsRes.ok) {
                    const apps = await appsRes.json();
                    setHasApplied(apps.some((a) => Number(a.job_id) === Number(job.id)));
                }
                if (savedRes.ok) {
                    const saved = await savedRes.json();
                    setIsSaved(saved.some((s) => Number(s.job_id) === Number(job.id)));
                }
            } catch (err) {
                console.error("Error verificando estado del estudiante:", err);
            }
        };

        fetchCandidateStatus();
    }, [isCandidate, job]);

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            showToast("Enlace copiado. ¡Compártelo con quien quieras!", "success");
        } catch {
            showToast("Copia la URL directamente desde la barra del navegador.", "info");
        }
    };

    const handleToggleSave = async () => {
        if (!isCandidate || !job) return;
        const token = sessionStorage.getItem("token");
        setSavingToggle(true);

        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/saved-jobs/${job.id}`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await response.json();
            if (response.ok) {
                setIsSaved(Boolean(data.saved));
                showToast(data.msg, "success");
            } else {
                showToast(data.msg || "No se pudo actualizar favoritos", "danger");
            }
        } catch (err) {
            console.error("Error guardando vacante:", err);
            showToast("Error de conexión con el servidor", "danger");
        } finally {
            setSavingToggle(false);
        }
    };

    const openApplyModal = () => {
        if (!job) return;
        const jobQuestions = job.questions || [];
        setAnswers(jobQuestions.map(() => ""));
        setUseSavedCv(Boolean(store.user?.default_cv_url));
        setCvFile(null);
        setApplyError("");
        setShowApplyModal(true);
    };

    const handleAnswerChange = (index, value) => {
        const updated = [...answers];
        updated[index] = value;
        setAnswers(updated);
    };

    const handleApply = async (e) => {
        e.preventDefault();
        if (!job) return;
        setApplyError("");

        const jobQuestions = job.questions || [];
        for (let i = 0; i < jobQuestions.length; i++) {
            if (!answers[i] || !answers[i].trim()) {
                setApplyError("Por favor, responde todas las preguntas de la empresa.");
                return;
            }
        }

        if (!useSavedCv && !cvFile) {
            setApplyError("Por favor, selecciona un archivo PDF con tu currículum.");
            return;
        }

        const formattedAnswers = jobQuestions.map((q, index) => ({
            question: q,
            answer: answers[index].trim()
        }));

        const token = sessionStorage.getItem("token");
        const formData = new FormData();
        formData.append("job_id", job.id);
        formData.append("answers", JSON.stringify(formattedAnswers));
        if (useSavedCv) {
            formData.append("use_saved_cv", "true");
        } else {
            formData.append("cv_file", cvFile);
        }

        setUploading(true);

        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/application`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` },
                body: formData
            });

            const data = await response.json();

            if (response.ok) {
                setHasApplied(true);
                setShowApplyModal(false);
                showToast(data.msg || "¡Postulación enviada con éxito!", "success");
            } else {
                setApplyError(data.msg || "No se pudo completar la postulación");
            }
        } catch (err) {
            console.error("Error al postularse:", err);
            setApplyError("Hubo un error de conexión con el servidor");
        } finally {
            setUploading(false);
        }
    };

    const formatRelativeDate = (isoDate) => {
        if (!isoDate) return "Reciente";
        const created = new Date(isoDate);
        if (Number.isNaN(created.getTime())) return "Reciente";
        const diffDays = Math.floor((Date.now() - created.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays <= 0) return "Publicada hoy";
        if (diffDays === 1) return "Publicada ayer";
        if (diffDays < 7) return `Hace ${diffDays} días`;
        return `Publicada el ${created.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })}`;
    };

    const renderFormattedSection = (text) => {
        if (!text) return null;
        const lines = text
            .split("\n")
            .map((line) => line.replace(/^[-•*]\s*/, "").trim())
            .filter(Boolean);

        if (lines.length <= 1) {
            return (
                <p className="text-secondary mb-0" style={{ whiteSpace: "pre-line", lineHeight: 1.7 }}>
                    {text}
                </p>
            );
        }

        return (
            <ul className="text-secondary mb-0 ps-3" style={{ lineHeight: 1.75 }}>
                {lines.map((line, idx) => (
                    <li key={idx} className="mb-1">
                        {line}
                    </li>
                ))}
            </ul>
        );
    };

    if (loading) {
        return (
            <div className="container py-5 text-center">
                <div className="spinner-border text-primary" role="status"></div>
                <p className="text-muted small mt-3">Cargando vacante...</p>
            </div>
        );
    }

    if (error || !job) {
        return (
            <div className="container py-5 text-center">
                <div className="card border rounded-4 shadow-sm p-5 mx-auto" style={{ maxWidth: "500px" }}>
                    <h4 className="fw-bold mb-2">Vacante no disponible</h4>
                    <p className="text-muted small mb-4">{error || "Esta oferta no existe o fue eliminada."}</p>
                    <button className="btn btn-worki px-4" onClick={() => navigate("/")}>
                        ← Volver al inicio
                    </button>
                </div>
            </div>
        );
    }

    const isClosed = job.status === "cerrada";
    const companyInitial = job.company_name ? job.company_name.charAt(0).toUpperCase() : "E";
    const questionCount = job.questions ? job.questions.length : 0;

    return (
        <div className="container mt-4 mb-5">
            {toast && (
                <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 1080, maxWidth: "380px" }}>
                    <div className={`alert alert-${toast.type} fade show shadow mb-0 d-flex align-items-center justify-content-between gap-2 rounded-3`}>
                        <span className="fw-semibold small">{toast.message}</span>
                        <button type="button" className="btn-close btn-sm position-static p-1" onClick={() => setToast(null)}></button>
                    </div>
                </div>
            )}

            {/* Barra superior de navegación */}
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
                <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm rounded-3 px-3"
                    onClick={() => navigate(-1)}
                >
                    ← Volver
                </button>

                <div className="d-flex gap-2">
                    <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm rounded-3 px-3"
                        onClick={handleCopyLink}
                    >
                        🔗 Compartir enlace
                    </button>

                    {isCandidate && (
                        <button
                            type="button"
                            className={`btn btn-sm rounded-3 px-3 ${
                                isSaved ? "btn-warning text-dark fw-semibold" : "btn-outline-secondary"
                            }`}
                            onClick={handleToggleSave}
                            disabled={savingToggle}
                        >
                            {isSaved ? "★ Guardada" : "☆ Guardar"}
                        </button>
                    )}
                </div>
            </div>

            {isClosed && (
                <div className="alert alert-warning rounded-4 mb-4">
                    Esta vacante se encuentra <strong>pausada</strong> y no recibe nuevas postulaciones en este momento.
                </div>
            )}

            <div className="row g-4">
                {/* Columna principal: Detalle completo */}
                <div className="col-lg-8">
                    <div className="bg-white border rounded-4 p-4 p-md-5 shadow-sm">
                        <div className="d-flex align-items-center gap-3 mb-3">
                            <Link to={`/company/${job.company_id}`} className="text-decoration-none">
                                <div className="worki-company-icon" style={{ width: "56px", height: "56px", fontSize: "1.35rem" }}>
                                    {job.company_logo ? (
                                        <img src={job.company_logo} alt={job.company_name} />
                                    ) : (
                                        companyInitial
                                    )}
                                </div>
                            </Link>
                            <div>
                                <Link
                                    to={`/company/${job.company_id}`}
                                    className="text-primary fw-semibold small text-decoration-none"
                                >
                                    {job.company_name} →
                                </Link>
                                <h1 className="h3 fw-bold mb-1">{job.title}</h1>
                                <div className="text-muted small">
                                    📍 {job.location} · {formatRelativeDate(job.created_at)}
                                </div>
                            </div>
                        </div>

                        <div className="d-flex flex-wrap gap-2 pb-4 mb-4 border-bottom">
                            <span className="worki-badge-modality">{job.modality}</span>
                            <span className="worki-meta-pill">⏱ {job.schedule || "Medio tiempo"}</span>
                            <span className="worki-meta-pill">🏷 {job.category || "General"}</span>
                            {job.no_experience_required && (
                                <span className="worki-badge-noexp">Apto sin experiencia</span>
                            )}
                            {questionCount > 0 && (
                                <span className="worki-badge-questions">
                                    {questionCount} {questionCount === 1 ? "pregunta filtro" : "preguntas filtro"}
                                </span>
                            )}
                        </div>

                        <div className="mb-4">
                            <h5 className="fw-bold text-dark mb-2">Resumen del puesto</h5>
                            {renderFormattedSection(job.description)}
                        </div>

                        {job.responsibilities && (
                            <div className="mb-4">
                                <h5 className="fw-bold text-dark mb-2">Responsabilidades principales</h5>
                                {renderFormattedSection(job.responsibilities)}
                            </div>
                        )}

                        {job.required_qualifications && (
                            <div className="mb-4">
                                <h5 className="fw-bold text-dark mb-2">Requisitos obligatorios</h5>
                                {renderFormattedSection(job.required_qualifications)}
                            </div>
                        )}

                        {job.desirable_qualifications && (
                            <div className="mb-4">
                                <h5 className="fw-bold text-dark mb-2">Requisitos deseables</h5>
                                {renderFormattedSection(job.desirable_qualifications)}
                            </div>
                        )}

                        {job.benefits && (
                            <div className="p-4 bg-light rounded-4 border">
                                <h5 className="fw-bold text-success mb-2">Lo que ofrecemos</h5>
                                {renderFormattedSection(job.benefits)}
                            </div>
                        )}
                    </div>
                </div>

                {/* Columna lateral: Tarjeta de acción y datos de la empresa */}
                <div className="col-lg-4">
                    <div className="bg-white border rounded-4 p-4 shadow-sm mb-4">
                        <div className="text-muted small mb-1">Compensación</div>
                        <div className="fs-4 fw-bold text-dark mb-3">
                            {job.salary || "Salario a convenir"}
                        </div>

                        <ul className="list-unstyled small text-secondary d-flex flex-column gap-2 pb-3 mb-3 border-bottom">
                            <li className="d-flex justify-content-between">
                                <span className="text-muted">Modalidad</span>
                                <span className="fw-semibold text-dark">{job.modality}</span>
                            </li>
                            <li className="d-flex justify-content-between">
                                <span className="text-muted">Jornada</span>
                                <span className="fw-semibold text-dark">{job.schedule || "Medio tiempo"}</span>
                            </li>
                            <li className="d-flex justify-content-between">
                                <span className="text-muted">Categoría</span>
                                <span className="fw-semibold text-dark">{job.category || "General"}</span>
                            </li>
                            <li className="d-flex justify-content-between">
                                <span className="text-muted">Experiencia</span>
                                <span className="fw-semibold text-dark">
                                    {job.no_experience_required ? "No requerida" : "Deseable / Previa"}
                                </span>
                            </li>
                        </ul>

                        {!store.user && !isClosed && (
                            <div className="d-grid gap-2">
                                <Link to="/login" className="btn btn-worki py-2">
                                    Iniciar sesión para postularme
                                </Link>
                                <Link to="/signup" className="btn btn-outline-primary btn-sm rounded-3">
                                    ¿Eres nuevo? Crea tu cuenta gratis
                                </Link>
                            </div>
                        )}

                        {isCandidate && (
                            hasApplied ? (
                                <div className="alert alert-success text-center py-2 mb-0 rounded-3 fw-semibold small">
                                    ✓ Ya te postulaste a esta vacante
                                </div>
                            ) : isClosed ? (
                                <button className="btn btn-secondary w-100 py-2 rounded-3" disabled>
                                    Vacante pausada
                                </button>
                            ) : (
                                <button className="btn btn-worki w-100 py-2" onClick={openApplyModal}>
                                    Postularme ahora →
                                </button>
                            )
                        )}

                        {isOwner && (
                            <div className="d-grid gap-2">
                                <Link to="/company-dashboard" className="btn btn-worki py-2">
                                    Ver postulantes ({job.applicants_count || 0})
                                </Link>
                                <Link to="/" className="btn btn-outline-secondary btn-sm rounded-3">
                                    Administrar desde Mis Vacantes
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Tarjeta sobre la empresa */}
                    <div className="bg-white border rounded-4 p-4 shadow-sm">
                        <div className="small text-muted text-uppercase fw-bold mb-2">Sobre la empresa</div>
                        <h6 className="fw-bold mb-1">{job.company_name}</h6>
                        <p className="text-muted small mb-3">
                            {job.company_bio || "Empresa registrada en Worki en búsqueda de talento joven."}
                        </p>
                        <Link
                            to={`/company/${job.company_id}`}
                            className="btn btn-outline-primary btn-sm w-100 rounded-3 fw-semibold"
                        >
                            Ver perfil y vacantes de la empresa →
                        </Link>
                    </div>
                </div>
            </div>

            {/* Modal de postulación */}
            {showApplyModal && (
                <div
                    className="modal show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: "rgba(15, 23, 42, 0.55)" }}
                    onClick={() => !uploading && setShowApplyModal(false)}
                >
                    <div
                        className="modal-dialog modal-dialog-centered modal-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-content shadow-lg">
                            <div className="modal-header bg-primary text-white border-0 px-4 py-3">
                                <div>
                                    <h5 className="modal-title fw-bold mb-0">{job.title}</h5>
                                    <small className="opacity-75">
                                        {job.company_name} · {job.location}
                                    </small>
                                </div>
                                <button
                                    type="button"
                                    className="btn-close btn-close-white"
                                    onClick={() => setShowApplyModal(false)}
                                    disabled={uploading}
                                ></button>
                            </div>

                            <form onSubmit={handleApply}>
                                <div className="modal-body p-4">
                                    {applyError && (
                                        <div className="alert alert-danger py-2 small rounded-3">{applyError}</div>
                                    )}

                                    {job.questions && job.questions.length > 0 && (
                                        <div className="mb-4">
                                            <h6 className="fw-bold mb-3 border-bottom pb-2">
                                                Preguntas de la empresa
                                            </h6>
                                            {job.questions.map((question, index) => (
                                                <div className="mb-3" key={index}>
                                                    <label className="form-label fw-semibold small">
                                                        {index + 1}. {question}
                                                    </label>
                                                    <textarea
                                                        className="form-control form-control-sm rounded-3"
                                                        rows="2"
                                                        placeholder="Escribe tu respuesta aquí..."
                                                        value={answers[index] || ""}
                                                        onChange={(e) => handleAnswerChange(index, e.target.value)}
                                                        disabled={uploading}
                                                        required
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {store.user?.default_cv_url && (
                                        <div className="p-3 bg-light rounded-3 border mb-3">
                                            <div className="form-check mb-2">
                                                <input
                                                    className="form-check-input"
                                                    type="radio"
                                                    name="cvOptionDetail"
                                                    id="useSavedCvDetail"
                                                    checked={useSavedCv}
                                                    onChange={() => {
                                                        setUseSavedCv(true);
                                                        setCvFile(null);
                                                    }}
                                                    disabled={uploading}
                                                />
                                                <label className="form-check-label small fw-semibold" htmlFor="useSavedCvDetail">
                                                    Usar mi CV guardado en el perfil (aplicación rápida)
                                                </label>
                                            </div>
                                            <div className="form-check mb-0">
                                                <input
                                                    className="form-check-input"
                                                    type="radio"
                                                    name="cvOptionDetail"
                                                    id="uploadNewCvDetail"
                                                    checked={!useSavedCv}
                                                    onChange={() => setUseSavedCv(false)}
                                                    disabled={uploading}
                                                />
                                                <label className="form-check-label small fw-semibold" htmlFor="uploadNewCvDetail">
                                                    Subir un PDF diferente para esta vacante
                                                </label>
                                            </div>
                                        </div>
                                    )}

                                    {!useSavedCv && (
                                        <div className="mb-1">
                                            <label className="form-label fw-bold">
                                                Adjunta tu currículum (solo PDF)
                                            </label>
                                            <input
                                                type="file"
                                                accept="application/pdf"
                                                className="form-control rounded-3"
                                                onChange={(e) => setCvFile(e.target.files[0])}
                                                disabled={uploading}
                                                required
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="modal-footer border-0 px-4 pb-4 pt-0">
                                    <button
                                        type="button"
                                        className="btn btn-outline-secondary rounded-3"
                                        onClick={() => setShowApplyModal(false)}
                                        disabled={uploading}
                                    >
                                        Cancelar
                                    </button>
                                    <button type="submit" className="btn btn-worki px-4" disabled={uploading}>
                                        {uploading ? "Enviando..." : "Enviar postulación"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
