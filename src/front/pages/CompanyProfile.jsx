import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useGlobalReducer from "../hooks/useGlobalReducer.jsx";

export const CompanyProfile = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { store } = useGlobalReducer();

    const [company, setCompany] = useState(null);
    const [jobs, setJobs] = useState([]);
    const [savedJobIds, setSavedJobIds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const isCandidate = Boolean(store.user && store.user.role === "candidate");

    useEffect(() => {
        const fetchCompanyProfile = async () => {
            setLoading(true);
            setError("");
            try {
                const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/companies/${id}`);
                if (response.ok) {
                    const data = await response.json();
                    setCompany(data.company);
                    setJobs(data.jobs || []);
                } else {
                    const errData = await response.json();
                    setError(errData.msg || "No encontramos esta empresa.");
                }
            } catch (err) {
                console.error("Error cargando perfil de empresa:", err);
                setError("Error de conexión con el servidor.");
            } finally {
                setLoading(false);
            }
        };

        fetchCompanyProfile();
    }, [id]);

    useEffect(() => {
        if (!isCandidate) {
            setSavedJobIds([]);
            return;
        }
        const token = sessionStorage.getItem("token");
        if (!token) return;

        const fetchSaved = async () => {
            try {
                const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/saved-jobs`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (response.ok) {
                    const data = await response.json();
                    setSavedJobIds(data.map((item) => item.job_id));
                }
            } catch (err) {
                console.error("Error cargando guardados:", err);
            }
        };

        fetchSaved();
    }, [isCandidate]);

    const handleToggleSave = async (jobId) => {
        const token = sessionStorage.getItem("token");
        if (!token) return;
        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/saved-jobs/${jobId}`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await response.json();
            if (response.ok) {
                setSavedJobIds((prev) =>
                    data.saved ? [...new Set([...prev, jobId])] : prev.filter((item) => item !== jobId)
                );
            }
        } catch (err) {
            console.error("Error guardando vacante:", err);
        }
    };

    if (loading) {
        return (
            <div className="container py-5 text-center">
                <div className="spinner-border text-primary" role="status"></div>
                <p className="text-muted small mt-3">Cargando perfil de la empresa...</p>
            </div>
        );
    }

    if (error || !company) {
        return (
            <div className="container py-5 text-center">
                <div className="card border rounded-4 shadow-sm p-5 mx-auto" style={{ maxWidth: "500px" }}>
                    <h4 className="fw-bold mb-2">Empresa no encontrada</h4>
                    <p className="text-muted small mb-4">{error}</p>
                    <button className="btn btn-worki px-4" onClick={() => navigate("/")}>
                        ← Volver al inicio
                    </button>
                </div>
            </div>
        );
    }

    const initial = company.name ? company.name.charAt(0).toUpperCase() : "E";

    return (
        <div className="container mt-4 mb-5">
            <button
                type="button"
                className="btn btn-outline-secondary btn-sm rounded-3 px-3 mb-4"
                onClick={() => navigate(-1)}
            >
                ← Volver
            </button>

            {/* Encabezado de empresa */}
            <div className="worki-company-card shadow-sm mb-5">
                <div className="worki-company-cover" style={{ height: "130px" }}></div>
                <div className="p-4 p-md-5 pt-0">
                    <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-3">
                        <div className="d-flex align-items-end gap-3">
                            <div
                                className="worki-company-logo-box"
                                style={{ width: "84px", height: "84px", fontSize: "2rem", marginTop: "-42px" }}
                            >
                                {company.avatar_url ? (
                                    <img src={company.avatar_url} alt={company.name} />
                                ) : (
                                    initial
                                )}
                            </div>
                            <div>
                                <h1 className="h3 fw-bold mb-1">{company.name}</h1>
                                {company.location && (
                                    <div className="text-muted small">📍 {company.location}</div>
                                )}
                            </div>
                        </div>

                        <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 align-self-start align-self-md-end">
                            {jobs.length} {jobs.length === 1 ? "vacante abierta" : "vacantes abiertas"}
                        </span>
                    </div>

                    <p className="text-secondary mb-0" style={{ maxWidth: "720px", lineHeight: 1.65 }}>
                        {company.bio_or_sector || "Empresa activa en Worki en búsqueda de estudiantes y talento junior."}
                    </p>
                </div>
            </div>

            {/* Vacantes abiertas de la empresa */}
            <div className="mb-3">
                <div className="worki-section-eyebrow mb-1">Oportunidades actuales</div>
                <h3 className="fw-bold mb-0">Vacantes abiertas en {company.name}</h3>
            </div>

            {jobs.length === 0 ? (
                <div className="bg-white border rounded-4 p-5 text-center text-muted">
                    Esta empresa no tiene vacantes abiertas en este momento.
                </div>
            ) : (
                <div className="row g-4">
                    {jobs.map((job) => {
                        const isSaved = savedJobIds.includes(job.id);
                        return (
                            <div className="col-md-6 col-lg-4" key={job.id}>
                                <div className="card worki-job-card h-100">
                                    <div className="card-body p-4 d-flex flex-column">
                                        <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                                            <span className="worki-badge-modality">{job.modality}</span>
                                            {isCandidate && (
                                                <button
                                                    type="button"
                                                    className={`btn btn-sm rounded-3 py-0 px-2 ${
                                                        isSaved ? "btn-warning text-dark" : "btn-outline-secondary"
                                                    }`}
                                                    onClick={() => handleToggleSave(job.id)}
                                                    title={isSaved ? "Quitar de guardadas" : "Guardar vacante"}
                                                >
                                                    {isSaved ? "★" : "☆"}
                                                </button>
                                            )}
                                        </div>

                                        <Link
                                            to={`/jobs/${job.id}`}
                                            className="text-decoration-none text-dark"
                                        >
                                            <h5 className="card-title fw-bold mb-2">{job.title}</h5>
                                        </Link>

                                        <div className="d-flex flex-wrap gap-1 mb-3">
                                            <span className="worki-meta-pill">📍 {job.location}</span>
                                            <span className="worki-meta-pill">⏱ {job.schedule || "Medio tiempo"}</span>
                                            {job.no_experience_required && (
                                                <span className="worki-badge-noexp">Sin experiencia</span>
                                            )}
                                        </div>

                                        <p className="worki-description-clamp mb-0">{job.description}</p>
                                    </div>

                                    <div className="card-footer bg-transparent border-top px-4 py-3 d-flex justify-content-between align-items-center">
                                        <span className="fw-bold text-dark small">
                                            {job.salary || "Salario a convenir"}
                                        </span>
                                        <Link to={`/jobs/${job.id}`} className="btn btn-sm btn-worki px-3">
                                            Ver vacante →
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
