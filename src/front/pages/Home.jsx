import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import useGlobalReducer from "../hooks/useGlobalReducer.jsx";

const MODALITIES = ["Presencial", "Remoto", "Híbrido"];
const SCHEDULES = [
    "Medio tiempo",
    "Fines de semana",
    "Pasantía",
    "Flexible / Por horas",
    "Tiempo completo"
];
const CATEGORIES = [
    "Tecnología",
    "Administración y Finanzas",
    "Diseño y Creatividad",
    "Atención al Cliente y Ventas",
    "Marketing",
    "Ingeniería",
    "Otros"
];

export const Home = () => {
    const { store, dispatch } = useGlobalReducer();

    // Notificación flotante (Toast)
    const [toast, setToast] = useState(null);
    const toastTimerRef = useRef(null);

    // Empresas activas (para visitantes y estudiantes)
    const [companies, setCompanies] = useState([]);

    // Estado del estudiante: vacantes postuladas y guardadas
    const [appliedJobIds, setAppliedJobIds] = useState([]);
    const [savedJobIds, setSavedJobIds] = useState([]);
    const [onlySaved, setOnlySaved] = useState(false);

    // Modal de postulación rápida (Estudiante)
    const [selectedJob, setSelectedJob] = useState(null);
    const [answers, setAnswers] = useState([]);
    const [useSavedCv, setUseSavedCv] = useState(false);
    const [cvFile, setCvFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [applyError, setApplyError] = useState("");

    // Filtros
    const [heroQuery, setHeroQuery] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [modalityFilter, setModalityFilter] = useState("");
    const [scheduleFilter, setScheduleFilter] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");
    const [onlyNoExperience, setOnlyNoExperience] = useState(false);

    // Edición y estado de vacante (Empresa)
    const [editingJob, setEditingJob] = useState(null);
    const [editForm, setEditForm] = useState({
        title: "",
        description: "",
        responsibilities: "",
        required_qualifications: "",
        desirable_qualifications: "",
        benefits: "",
        modality: "Presencial",
        schedule: "Medio tiempo",
        category: "Tecnología",
        no_experience_required: true,
        location: "",
        salary: "",
        questions: []
    });
    const [savingEdit, setSavingEdit] = useState(false);
    const [togglingStatusId, setTogglingStatusId] = useState(null);

    // Eliminación (Empresa)
    const [jobToDelete, setJobToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const isCompany = Boolean(store.user && store.user.role === "company");
    const isCandidate = Boolean(store.user && store.user.role === "candidate");

    const showToast = (message, type = "success") => {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        setToast({ message, type });
        toastTimerRef.current = setTimeout(() => {
            setToast(null);
        }, 4000);
    };

    useEffect(() => {
        return () => {
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        };
    }, []);

    // Cargar vacantes (si es empresa, enviamos token para recibir solo las suyas)
    useEffect(() => {
        const fetchJobs = async () => {
            const token = sessionStorage.getItem("token");
            const headers = {};

            if (store.user && store.user.role === "company" && token) {
                headers["Authorization"] = `Bearer ${token}`;
            }

            try {
                const response = await fetch(import.meta.env.VITE_BACKEND_URL + "/api/jobs", {
                    headers
                });
                if (response.ok) {
                    const data = await response.json();
                    dispatch({ type: "set_jobs", payload: data });
                }
            } catch (error) {
                console.error("Error cargando las vacantes:", error);
            }
        };

        fetchJobs();
    }, [store.user]);

    // Cargar empresas activas para visitantes y estudiantes
    useEffect(() => {
        if (isCompany) {
            setCompanies([]);
            return;
        }

        const fetchCompanies = async () => {
            try {
                const response = await fetch(import.meta.env.VITE_BACKEND_URL + "/api/companies");
                if (response.ok) {
                    const data = await response.json();
                    setCompanies(data);
                }
            } catch (error) {
                console.error("Error cargando empresas:", error);
            }
        };

        fetchCompanies();
    }, [isCompany]);

    // Cargar postulaciones previas y vacantes guardadas del estudiante
    useEffect(() => {
        if (!isCandidate) {
            setAppliedJobIds([]);
            setSavedJobIds([]);
            setOnlySaved(false);
            return;
        }

        const token = sessionStorage.getItem("token");
        if (!token) return;

        const fetchStudentLists = async () => {
            try {
                const [appsRes, savedRes] = await Promise.all([
                    fetch(import.meta.env.VITE_BACKEND_URL + "/api/student/applications", {
                        headers: { Authorization: `Bearer ${token}` }
                    }),
                    fetch(import.meta.env.VITE_BACKEND_URL + "/api/saved-jobs", {
                        headers: { Authorization: `Bearer ${token}` }
                    })
                ]);

                if (appsRes.ok) {
                    const appsData = await appsRes.json();
                    setAppliedJobIds(appsData.map((app) => app.job_id));
                }

                if (savedRes.ok) {
                    const savedData = await savedRes.json();
                    setSavedJobIds(savedData.map((item) => item.job_id));
                }
            } catch (error) {
                console.error("Error cargando datos del estudiante:", error);
            }
        };

        fetchStudentLists();
    }, [isCandidate]);

    const allJobs = (store.jobs || []).filter(
        (job) => !isCompany || Number(job.company_id) === Number(store.user.id)
    );

    const filteredJobs = allJobs.filter((job) => {
        const query = searchTerm.toLowerCase().trim();
        const matchesSearch =
            !query ||
            job.title?.toLowerCase().includes(query) ||
            job.description?.toLowerCase().includes(query) ||
            job.responsibilities?.toLowerCase().includes(query) ||
            job.required_qualifications?.toLowerCase().includes(query) ||
            job.desirable_qualifications?.toLowerCase().includes(query) ||
            job.benefits?.toLowerCase().includes(query) ||
            job.company_name?.toLowerCase().includes(query) ||
            job.category?.toLowerCase().includes(query) ||
            job.schedule?.toLowerCase().includes(query) ||
            job.location?.toLowerCase().includes(query);

        const matchesModality = !modalityFilter || job.modality === modalityFilter;
        const matchesSchedule = !scheduleFilter || job.schedule === scheduleFilter;
        const matchesCategory = !categoryFilter || job.category === categoryFilter;
        const matchesNoExp = !onlyNoExperience || Boolean(job.no_experience_required);
        const matchesSaved = !onlySaved || savedJobIds.includes(job.id);

        return (
            matchesSearch &&
            matchesModality &&
            matchesSchedule &&
            matchesCategory &&
            matchesNoExp &&
            matchesSaved
        );
    });

    const hasActiveFilters = Boolean(
        searchTerm || modalityFilter || scheduleFilter || categoryFilter || onlyNoExperience || onlySaved
    );

    const scrollToJobs = () => {
        const target = document.getElementById("vacantes");
        if (target) {
            target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    };

    const handleHeroSearch = (e) => {
        e.preventDefault();
        setSearchTerm(heroQuery);
        scrollToJobs();
    };

    const applyQuickFilter = (preset) => {
        setSearchTerm(preset.search || "");
        setHeroQuery(preset.search || "");
        setModalityFilter(preset.modality || "");
        setScheduleFilter(preset.schedule || "");
        setCategoryFilter(preset.category || "");
        setOnlyNoExperience(Boolean(preset.noExp));
        setOnlySaved(false);
        scrollToJobs();
    };

    const clearFilters = () => {
        setHeroQuery("");
        setSearchTerm("");
        setModalityFilter("");
        setScheduleFilter("");
        setCategoryFilter("");
        setOnlyNoExperience(false);
        setOnlySaved(false);
    };

    const handleToggleSaveJob = async (jobId) => {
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
                    data.saved ? [...new Set([...prev, jobId])] : prev.filter((id) => id !== jobId)
                );
                showToast(data.msg, "success");
            } else {
                showToast(data.msg || "No se pudo actualizar favoritos", "danger");
            }
        } catch (error) {
            console.error("Error guardando vacante:", error);
            showToast("Error de conexión con el servidor", "danger");
        }
    };

    const formatRelativeDate = (isoDate) => {
        if (!isoDate) return "Reciente";
        const created = new Date(isoDate);
        if (Number.isNaN(created.getTime())) return "Reciente";

        const diffMs = Date.now() - created.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffDays <= 0) return "Hoy";
        if (diffDays === 1) return "Ayer";
        if (diffDays < 7) return `Hace ${diffDays} días`;
        if (diffDays < 30) {
            const weeks = Math.floor(diffDays / 7);
            return weeks === 1 ? "Hace 1 semana" : `Hace ${weeks} semanas`;
        }
        return created.toLocaleDateString("es-ES", { day: "2-digit", month: "short" });
    };

    const openApplyModal = (job) => {
        const jobQuestions = job.questions || [];
        setSelectedJob(job);
        setAnswers(jobQuestions.map(() => ""));
        setUseSavedCv(Boolean(store.user?.default_cv_url));
        setCvFile(null);
        setApplyError("");
    };

    const closeApplyModal = () => {
        if (uploading) return;
        setSelectedJob(null);
        setAnswers([]);
        setCvFile(null);
        setApplyError("");
    };

    const handleAnswerChange = (index, value) => {
        const updated = [...answers];
        updated[index] = value;
        setAnswers(updated);
    };

    const handleApply = async (e) => {
        e.preventDefault();
        if (!selectedJob) return;
        setApplyError("");

        const jobQuestions = selectedJob.questions || [];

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
        formData.append("job_id", selectedJob.id);
        formData.append("answers", JSON.stringify(formattedAnswers));
        if (useSavedCv) {
            formData.append("use_saved_cv", "true");
        } else {
            formData.append("cv_file", cvFile);
        }

        setUploading(true);

        try {
            const response = await fetch(import.meta.env.VITE_BACKEND_URL + "/api/application", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                },
                body: formData
            });

            const data = await response.json();

            if (response.ok) {
                setAppliedJobIds((prev) => [...new Set([...prev, selectedJob.id])]);
                setSelectedJob(null);
                setAnswers([]);
                setCvFile(null);
                showToast(data.msg || "¡Postulación enviada con éxito!", "success");
            } else {
                setApplyError(data.msg || "No se pudo completar la postulación");
            }
        } catch (error) {
            console.error("Error al postularse:", error);
            setApplyError("Hubo un error de conexión con el servidor");
        } finally {
            setUploading(false);
        }
    };

    const startEditing = (job) => {
        setEditingJob(job);
        setEditForm({
            title: job.title || "",
            description: job.description || "",
            responsibilities: job.responsibilities || "",
            required_qualifications: job.required_qualifications || "",
            desirable_qualifications: job.desirable_qualifications || "",
            benefits: job.benefits || "",
            modality: MODALITIES.includes(job.modality) ? job.modality : "Presencial",
            schedule: SCHEDULES.includes(job.schedule) ? job.schedule : "Medio tiempo",
            category: CATEGORIES.includes(job.category) ? job.category : "Tecnología",
            no_experience_required: job.no_experience_required !== false,
            location: job.location || "",
            salary: job.salary || "",
            questions: Array.isArray(job.questions) ? [...job.questions] : []
        });
    };

    const handleAddEditQuestion = () => {
        if (editForm.questions.length >= 5) return;
        setEditForm({ ...editForm, questions: [...editForm.questions, ""] });
    };

    const handleEditQuestionChange = (index, value) => {
        const updated = [...editForm.questions];
        updated[index] = value;
        setEditForm({ ...editForm, questions: updated });
    };

    const handleRemoveEditQuestion = (index) => {
        setEditForm({
            ...editForm,
            questions: editForm.questions.filter((_, i) => i !== index)
        });
    };

    const handleSaveEdit = async (e) => {
        e.preventDefault();
        if (!editingJob) return;

        const token = sessionStorage.getItem("token");
        setSavingEdit(true);

        const payload = {
            ...editForm,
            questions: editForm.questions.map((q) => q.trim()).filter(Boolean)
        };

        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/jobs/${editingJob.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (response.ok) {
                const updatedJobs = store.jobs.map((job) =>
                    job.id === editingJob.id ? data.job : job
                );
                dispatch({ type: "set_jobs", payload: updatedJobs });
                setEditingJob(null);
                showToast("Vacante actualizada correctamente", "success");
            } else {
                showToast(data.msg || "No se pudo actualizar la vacante", "danger");
            }
        } catch (error) {
            console.error("Error editando vacante:", error);
            showToast("Error de conexión al guardar cambios", "danger");
        } finally {
            setSavingEdit(false);
        }
    };

    const handleToggleJobStatus = async (job) => {
        const token = sessionStorage.getItem("token");
        setTogglingStatusId(job.id);

        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/jobs/${job.id}/status`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({})
            });

            const data = await response.json();

            if (response.ok) {
                const updatedJobs = store.jobs.map((item) =>
                    item.id === job.id ? data.job : item
                );
                dispatch({ type: "set_jobs", payload: updatedJobs });
                showToast(data.msg || "Estado de vacante actualizado", "success");
            } else {
                showToast(data.msg || "No se pudo cambiar el estado", "danger");
            }
        } catch (error) {
            console.error("Error cambiando estado de vacante:", error);
            showToast("Error de conexión con el servidor", "danger");
        } finally {
            setTogglingStatusId(null);
        }
    };

    const confirmDeleteJob = async () => {
        if (!jobToDelete) return;
        const token = sessionStorage.getItem("token");
        setDeleting(true);

        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/jobs/${jobToDelete.id}`, {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (response.ok) {
                const remainingJobs = store.jobs.filter((job) => job.id !== jobToDelete.id);
                dispatch({ type: "set_jobs", payload: remainingJobs });
                setJobToDelete(null);
                showToast("Vacante eliminada correctamente", "success");
            } else {
                showToast(data.msg || "No se pudo eliminar la vacante", "danger");
            }
        } catch (error) {
            console.error("Error eliminando vacante:", error);
            showToast("Error de conexión al eliminar la vacante", "danger");
        } finally {
            setDeleting(false);
        }
    };

    const countByModality = (mod) => allJobs.filter((j) => j.modality === mod).length;
    const countBySchedule = (sch) => allJobs.filter((j) => j.schedule === sch).length;
    const countByCategory = (cat) => allJobs.filter((j) => j.category === cat).length;

    const featuredCategories = [
        { name: "Tecnología", icon: "💻" },
        { name: "Atención al Cliente y Ventas", icon: "💬" },
        { name: "Administración y Finanzas", icon: "📊" },
        { name: "Marketing", icon: "📣" }
    ];

    return (
        <div>
            {/* Notificación flotante (Toast) */}
            {toast && (
                <div
                    className="position-fixed top-0 end-0 p-3"
                    style={{ zIndex: 1080, maxWidth: "380px" }}
                >
                    <div
                        className={`alert alert-${toast.type} alert-dismissible fade show shadow mb-0 d-flex align-items-center justify-content-between gap-2 rounded-3`}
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

            {/* 1. HERO ESTILO PORTAL (Visitantes) */}
            {!store.user && (
                <section className="worki-dark-section py-5">
                    <div className="container py-lg-4">
                        <div className="row align-items-center g-5">
                            <div className="col-lg-7">
                                <h1 className="worki-hero-title mb-3">
                                    Tu primer empleo{" "}
                                    <span className="worki-hero-highlight">compatible</span>{" "}
                                    con tus estudios
                                </h1>
                                <p className="lead text-white-50 mb-4" style={{ maxWidth: "540px", fontSize: "1.05rem" }}>
                                    Encuentra trabajos de medio tiempo, pasantías y puestos junior sin requisitos imposibles. Postúlate con tu CV en PDF en minutos.
                                </p>

                                <form onSubmit={handleHeroSearch} className="mb-3" style={{ maxWidth: "560px" }}>
                                    <label className="small text-white-50 fw-medium mb-2 d-block">
                                        Busca por cargo, empresa, carrera o ciudad
                                    </label>
                                    <div className="worki-hero-search d-flex align-items-center gap-2">
                                        <input
                                            type="text"
                                            className="form-control bg-transparent ps-3"
                                            placeholder="Ej: Medio tiempo, Frontend React, Caracas..."
                                            value={heroQuery}
                                            onChange={(e) => setHeroQuery(e.target.value)}
                                        />
                                        <button type="submit" className="btn btn-worki-accent px-4 py-2 flex-shrink-0">
                                            Buscar
                                        </button>
                                    </div>
                                </form>

                                <div className="d-flex flex-wrap align-items-center gap-2">
                                    <span className="small text-white-50 me-1">Populares:</span>
                                    <button
                                        type="button"
                                        className="worki-quick-pill"
                                        onClick={() => applyQuickFilter({ schedule: "Medio tiempo" })}
                                    >
                                        Medio tiempo
                                    </button>
                                    <button
                                        type="button"
                                        className="worki-quick-pill"
                                        onClick={() => applyQuickFilter({ modality: "Remoto" })}
                                    >
                                        Remoto
                                    </button>
                                    <button
                                        type="button"
                                        className="worki-quick-pill"
                                        onClick={() => applyQuickFilter({ noExp: true })}
                                    >
                                        Sin experiencia
                                    </button>
                                    <button
                                        type="button"
                                        className="worki-quick-pill"
                                        onClick={() => applyQuickFilter({ schedule: "Pasantía" })}
                                    >
                                        Pasantía
                                    </button>
                                    <button
                                        type="button"
                                        className="worki-quick-pill"
                                        onClick={() => applyQuickFilter({ category: "Tecnología" })}
                                    >
                                        Tecnología
                                    </button>
                                </div>
                            </div>

                            <div className="col-lg-5 d-none d-lg-block">
                                <div className="worki-preview-card p-4">
                                    <div className="d-flex justify-content-between align-items-center pb-3 mb-3 border-bottom">
                                        <div className="d-flex gap-1">
                                            <span className="worki-window-dot" style={{ backgroundColor: "#f87171" }}></span>
                                            <span className="worki-window-dot" style={{ backgroundColor: "#fbbf24" }}></span>
                                            <span className="worki-window-dot" style={{ backgroundColor: "#34d399" }}></span>
                                        </div>
                                        <span className="badge bg-light text-muted border fw-normal">
                                            worki.app/jobs/junior
                                        </span>
                                    </div>

                                    <div className="d-flex justify-content-between align-items-start mb-3">
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="worki-company-icon">N</div>
                                            <div>
                                                <div className="small text-muted">NovaTech</div>
                                                <h5 className="fw-bold mb-0">Frontend Developer Jr.</h5>
                                            </div>
                                        </div>
                                        <span className="fw-bold text-dark small">$450/mes</span>
                                    </div>

                                    <div className="d-flex flex-wrap gap-2 mb-3">
                                        <span className="worki-badge-modality">Remoto</span>
                                        <span className="worki-meta-pill">⏱ Medio tiempo</span>
                                        <span className="worki-badge-noexp">Sin experiencia</span>
                                    </div>

                                    <p className="text-muted small mb-3" style={{ lineHeight: 1.55 }}>
                                        Buscamos estudiante de semestres intermedios con bases en React y ganas de aprender en un equipo real, con horario flexible para tus clases.
                                    </p>

                                    <div className="p-3 bg-light rounded-3 mb-3">
                                        <div className="fw-bold small mb-2">Tu postulación incluye</div>
                                        <div className="small text-secondary mb-1">✓ Tu perfil estudiantil en Worki</div>
                                        <div className="small text-secondary mb-1">✓ Tu CV en PDF en la nube</div>
                                        <div className="small text-secondary">✓ Seguimiento de estado en vivo</div>
                                    </div>

                                    <Link to="/signup" className="btn btn-worki w-100 py-2">
                                        Crear cuenta y aplicar →
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* ENCABEZADO PARA USUARIOS LOGUEADOS */}
            {store.user && (
                <div className="container mt-4">
                    {isCompany ? (
                        <div className="bg-white border rounded-4 p-4 mb-4 shadow-sm d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                            <div>
                                <span className="badge bg-primary-subtle text-primary mb-2">Panel de Empresa</span>
                                <h2 className="fw-bold mb-1">Mis vacantes — {store.user.name}</h2>
                                <p className="text-muted small mb-0">
                                    Administra tus ofertas activas o pausadas, revisa cuántos candidatos aplicaron y gestiona preguntas filtro.
                                </p>
                            </div>
                            <div className="d-flex flex-wrap gap-2">
                                <Link to={`/company/${store.user.id}`} className="btn btn-outline-secondary fw-semibold px-3 rounded-3">
                                    Ver perfil público
                                </Link>
                                <Link to="/company-dashboard" className="btn btn-outline-primary fw-semibold px-3 rounded-3">
                                    Ver Postulantes
                                </Link>
                                <Link to="/create-job" className="btn btn-worki px-3">
                                    + Publicar nueva vacante
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white border rounded-4 p-4 mb-4 shadow-sm d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                            <div>
                                <span className="badge bg-success-subtle text-success mb-2">Portal del Estudiante</span>
                                <h2 className="fw-bold mb-1">Hola, {store.user.name}</h2>
                                <p className="text-muted small mb-0">
                                    Tienes <strong>{appliedJobIds.length}</strong>{" "}
                                    {appliedJobIds.length === 1 ? "postulación activa" : "postulaciones activas"} y{" "}
                                    <strong>{savedJobIds.length}</strong>{" "}
                                    {savedJobIds.length === 1 ? "vacante guardada" : "vacantes guardadas"}.
                                </p>
                            </div>
                            <Link to="/student-dashboard" className="btn btn-worki px-4">
                                Mis Postulaciones
                            </Link>
                        </div>
                    )}
                </div>
            )}

            {/* 2. EMPRESAS QUE ESTÁN CONTRATANDO HOY (Visitantes y Estudiantes) */}
            {!isCompany && companies.length > 0 && (
                <section id="empresas" className="container py-5">
                    <div className="mb-4">
                        <div className="worki-section-eyebrow mb-1">Trabaja en equipos reales</div>
                        <h2 className="fw-bold mb-0">Las empresas que están contratando hoy</h2>
                    </div>

                    <div className="row g-4">
                        {companies.slice(0, 6).map((company) => {
                            const initial = company.name ? company.name.charAt(0).toUpperCase() : "E";
                            return (
                                <div className="col-md-6 col-lg-4" key={company.id}>
                                    <div className="worki-company-card h-100 d-flex flex-column">
                                        <div className="worki-company-cover"></div>
                                        <div className="p-4 pt-0 d-flex flex-column flex-grow-1">
                                            <Link to={`/company/${company.id}`} className="text-decoration-none">
                                                <div className="worki-company-logo-box mb-3">
                                                    {company.avatar_url ? (
                                                        <img src={company.avatar_url} alt={company.name} />
                                                    ) : (
                                                        initial
                                                    )}
                                                </div>
                                                <h5 className="fw-bold text-dark mb-1">{company.name}</h5>
                                            </Link>
                                            <p className="text-muted small mb-3 flex-grow-1">
                                                {company.bio_or_sector || "Empresa activa en búsqueda de talento joven."}
                                            </p>

                                            {company.location && (
                                                <div className="text-muted small mb-3">
                                                    📍 {company.location}
                                                </div>
                                            )}

                                            <div className="d-flex justify-content-between align-items-center pt-3 border-top">
                                                <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2">
                                                    {company.open_jobs_count}{" "}
                                                    {company.open_jobs_count === 1 ? "vacante abierta" : "vacantes abiertas"}
                                                </span>
                                                <Link
                                                    to={`/company/${company.id}`}
                                                    className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                                                >
                                                    Ver perfil →
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* 3. CATÁLOGO DE VACANTES Y FILTROS ESTUDIANTILES */}
            <section id="vacantes" className="container py-4">
                {!isCompany && (
                    <div className="mb-4">
                        <div className="worki-section-eyebrow mb-1">Vacantes disponibles</div>
                        <h2 className="fw-bold mb-0">Aplica a puestos pensados para estudiantes</h2>
                    </div>
                )}

                {/* Barra de filtros */}
                <div className="worki-filter-bar p-3 mb-4">
                    <div className="row g-2 align-items-center">
                        <div className="col-lg-4">
                            <input
                                type="text"
                                className="form-control border-0 bg-light rounded-3 py-2"
                                placeholder={
                                    isCompany
                                        ? "Buscar entre tus vacantes..."
                                        : "Cargo, empresa, ciudad o habilidad..."
                                }
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="col-sm-4 col-lg-2">
                            <select
                                className="form-select border-0 bg-light rounded-3 py-2"
                                value={modalityFilter}
                                onChange={(e) => setModalityFilter(e.target.value)}
                            >
                                <option value="">Modalidad</option>
                                {MODALITIES.map((mod) => (
                                    <option key={mod} value={mod}>{mod}</option>
                                ))}
                            </select>
                        </div>
                        <div className="col-sm-4 col-lg-2">
                            <select
                                className="form-select border-0 bg-light rounded-3 py-2"
                                value={scheduleFilter}
                                onChange={(e) => setScheduleFilter(e.target.value)}
                            >
                                <option value="">Jornada</option>
                                {SCHEDULES.map((sch) => (
                                    <option key={sch} value={sch}>{sch}</option>
                                ))}
                            </select>
                        </div>
                        <div className="col-sm-4 col-lg-2">
                            <select
                                className="form-select border-0 bg-light rounded-3 py-2"
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                            >
                                <option value="">Categoría</option>
                                {CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>
                        <div className="col-lg-2 d-flex align-items-center justify-content-between gap-2">
                            <div className="form-check mb-0">
                                <input
                                    className="form-check-input"
                                    type="checkbox"
                                    id="noExpFilterCheck"
                                    checked={onlyNoExperience}
                                    onChange={(e) => setOnlyNoExperience(e.target.checked)}
                                />
                                <label className="form-check-label small fw-semibold text-secondary" htmlFor="noExpFilterCheck">
                                    Sin exp.
                                </label>
                            </div>
                            <button
                                className="btn btn-outline-secondary btn-sm rounded-3 px-2"
                                onClick={clearFilters}
                                disabled={!hasActiveFilters}
                                title="Limpiar filtros"
                            >
                                Limpiar
                            </button>
                        </div>
                    </div>

                    {isCandidate && (
                        <div className="d-flex align-items-center gap-2 mt-3 pt-2 border-top">
                            <button
                                type="button"
                                className={`btn btn-sm rounded-pill px-3 ${
                                    !onlySaved ? "btn-primary" : "btn-outline-secondary"
                                }`}
                                onClick={() => setOnlySaved(false)}
                            >
                                Todas ({allJobs.length})
                            </button>
                            <button
                                type="button"
                                className={`btn btn-sm rounded-pill px-3 ${
                                    onlySaved ? "btn-warning text-dark fw-semibold" : "btn-outline-secondary"
                                }`}
                                onClick={() => setOnlySaved(!onlySaved)}
                            >
                                ★ Guardadas ({savedJobIds.length})
                            </button>
                        </div>
                    )}
                </div>

                {/* Contador de resultados */}
                <div className="d-flex justify-content-between align-items-center mb-3 px-1">
                    <span className="text-muted small fw-medium">
                        Mostrando <strong>{filteredJobs.length}</strong> de {allJobs.length}{" "}
                        {isCompany
                            ? allJobs.length === 1 ? "vacante tuya" : "vacantes tuyas"
                            : allJobs.length === 1 ? "vacante activa" : "vacantes activas"}
                    </span>
                </div>

                {/* Grid de vacantes */}
                <div className="row g-4">
                    {allJobs.length === 0 ? (
                        <div className="col-12">
                            <div className="bg-white border rounded-4 p-5 text-center">
                                {isCompany ? (
                                    <>
                                        <h6 className="fw-bold mb-1">Aún no has publicado vacantes</h6>
                                        <p className="text-muted small mb-3">
                                            Publica tu primera oferta para empezar a recibir postulantes.
                                        </p>
                                        <Link to="/create-job" className="btn btn-worki px-4">
                                            + Publicar nueva vacante
                                        </Link>
                                    </>
                                ) : (
                                    <span className="text-muted">No hay vacantes publicadas todavía.</span>
                                )}
                            </div>
                        </div>
                    ) : filteredJobs.length === 0 ? (
                        <div className="col-12">
                            <div className="bg-white border rounded-4 p-5 text-center">
                                <h6 className="fw-bold mb-1">
                                    {onlySaved ? "Aún no tienes vacantes guardadas" : "Sin coincidencias"}
                                </h6>
                                <p className="text-muted small mb-3">
                                    {onlySaved
                                        ? "Haz clic en la estrella ☆ de cualquier oferta para guardarla y revisarla después."
                                        : "No encontramos vacantes con los filtros actuales."}
                                </p>
                                <button className="btn btn-sm btn-outline-primary rounded-3" onClick={clearFilters}>
                                    Ver todas
                                </button>
                            </div>
                        </div>
                    ) : (
                        filteredJobs.map((job) => {
                            const isOwner = isCompany && Number(store.user.id) === Number(job.company_id);
                            const isClosed = job.status === "cerrada";
                            const hasApplied = appliedJobIds.includes(job.id);
                            const isSaved = savedJobIds.includes(job.id);
                            const questionCount = job.questions ? job.questions.length : 0;
                            const companyInitial = job.company_name
                                ? job.company_name.charAt(0).toUpperCase()
                                : "E";

                            return (
                                <div className="col-md-6 col-lg-4" key={job.id}>
                                    <div className={`card worki-job-card h-100 ${isClosed ? "opacity-75" : ""}`}>
                                        <div className="card-body p-4 d-flex flex-column">
                                            {/* Cabecera de tarjeta */}
                                            <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                                                <div className="d-flex align-items-center gap-2 overflow-hidden">
                                                    <Link to={`/company/${job.company_id}`} className="text-decoration-none">
                                                        <div className="worki-company-icon">
                                                            {job.company_logo ? (
                                                                <img src={job.company_logo} alt={job.company_name} />
                                                            ) : (
                                                                companyInitial
                                                            )}
                                                        </div>
                                                    </Link>
                                                    <div className="overflow-hidden">
                                                        <Link
                                                            to={`/company/${job.company_id}`}
                                                            className="text-muted small fw-semibold text-truncate d-block text-decoration-none"
                                                        >
                                                            {job.company_name}
                                                        </Link>
                                                        <div className="text-muted" style={{ fontSize: "0.73rem" }}>
                                                            {job.category || "General"}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="d-flex align-items-center gap-1 flex-shrink-0">
                                                    <span className="worki-badge-modality">{job.modality}</span>
                                                    {isCandidate && (
                                                        <button
                                                            type="button"
                                                            className={`btn btn-sm rounded-3 py-0 px-2 ${
                                                                isSaved ? "btn-warning text-dark" : "btn-outline-secondary"
                                                            }`}
                                                            onClick={() => handleToggleSaveJob(job.id)}
                                                            title={isSaved ? "Quitar de guardadas" : "Guardar vacante"}
                                                        >
                                                            {isSaved ? "★" : "☆"}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                                                <Link
                                                    to={`/jobs/${job.id}`}
                                                    className="text-decoration-none text-dark overflow-hidden"
                                                >
                                                    <h5 className="card-title fw-bold mb-0 text-truncate" title={job.title}>
                                                        {job.title}
                                                    </h5>
                                                </Link>
                                                {isOwner && (
                                                    <span
                                                        className={`badge rounded-pill flex-shrink-0 ${
                                                            isClosed
                                                                ? "bg-secondary-subtle text-secondary"
                                                                : "bg-success-subtle text-success"
                                                        }`}
                                                        style={{ fontSize: "0.68rem" }}
                                                    >
                                                        {isClosed ? "Pausada" : "Abierta"}
                                                    </span>
                                                )}
                                            </div>

                                            {/* Píldoras de metadata */}
                                            <div className="d-flex flex-wrap gap-1 mb-3">
                                                <span className="worki-meta-pill">📍 {job.location}</span>
                                                <span className="worki-meta-pill">⏱ {job.schedule || "Medio tiempo"}</span>
                                                <span className="worki-meta-pill">🕒 {formatRelativeDate(job.created_at)}</span>
                                                {job.no_experience_required && (
                                                    <span className="worki-badge-noexp">Sin experiencia</span>
                                                )}
                                                {questionCount > 0 && (
                                                    <span className="worki-badge-questions">
                                                        {questionCount} {questionCount === 1 ? "pregunta" : "preguntas"}
                                                    </span>
                                                )}
                                            </div>

                                            <p className="worki-description-clamp mb-3">
                                                {job.description}
                                            </p>

                                            <div className="mt-auto d-flex justify-content-between align-items-center">
                                                <Link
                                                    to={`/jobs/${job.id}`}
                                                    className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                                                >
                                                    Ver oferta completa →
                                                </Link>

                                                {isOwner && (
                                                    <Link
                                                        to="/company-dashboard"
                                                        className="badge bg-primary-subtle text-primary text-decoration-none rounded-pill px-2 py-1"
                                                    >
                                                        👥 {job.applicants_count || 0}{" "}
                                                        {(job.applicants_count || 0) === 1 ? "postulante" : "postulantes"}
                                                    </Link>
                                                )}
                                            </div>
                                        </div>

                                        <div className="card-footer bg-transparent border-top px-4 py-3">
                                            <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap">
                                                <div>
                                                    {job.salary ? (
                                                        <span className="fw-bold text-dark small">{job.salary}</span>
                                                    ) : (
                                                        <span className="text-muted small">Salario a convenir</span>
                                                    )}
                                                </div>

                                                {!store.user && (
                                                    <Link
                                                        to={`/jobs/${job.id}`}
                                                        className="btn btn-sm btn-worki px-3 flex-shrink-0"
                                                    >
                                                        Ver y aplicar →
                                                    </Link>
                                                )}

                                                {isCandidate && (
                                                    hasApplied ? (
                                                        <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-2 rounded-3 flex-shrink-0">
                                                            ✓ Ya te postulaste
                                                        </span>
                                                    ) : (
                                                        <button
                                                            className="btn btn-sm btn-worki px-3 flex-shrink-0"
                                                            onClick={() => openApplyModal(job)}
                                                        >
                                                            Postularme →
                                                        </button>
                                                    )
                                                )}

                                                {isOwner && (
                                                    <div className="d-flex gap-1 flex-shrink-0">
                                                        <button
                                                            className={`btn btn-sm rounded-3 ${
                                                                isClosed ? "btn-outline-success" : "btn-outline-warning"
                                                            }`}
                                                            onClick={() => handleToggleJobStatus(job)}
                                                            disabled={togglingStatusId === job.id}
                                                            title={isClosed ? "Reabrir vacante" : "Pausar vacante"}
                                                        >
                                                            {togglingStatusId === job.id
                                                                ? "..."
                                                                : isClosed
                                                                ? "Reabrir"
                                                                : "Pausar"}
                                                        </button>
                                                        <button
                                                            className="btn btn-sm btn-outline-primary rounded-3"
                                                            onClick={() => startEditing(job)}
                                                        >
                                                            Editar
                                                        </button>
                                                        <button
                                                            className="btn btn-sm btn-outline-danger rounded-3"
                                                            onClick={() => setJobToDelete(job)}
                                                        >
                                                            ✕
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </section>

            {/* 4. SECCIÓN OSCURA: EXPLORA POR MODALIDAD O CATEGORÍA (Visitantes y Estudiantes) */}
            {!isCompany && (
                <section id="explorar" className="worki-dark-section py-5 mt-5">
                    <div className="container py-3">
                        <div className="text-center mb-5">
                            <div className="small fw-bold text-uppercase mb-2" style={{ color: "#f9a8d4", letterSpacing: "0.08em" }}>
                                Encuentra el horario que encaja con tus clases
                            </div>
                            <h2 className="fw-bold display-6 mb-0">
                                Explora por modalidad o categoría
                            </h2>
                        </div>

                        <div className="row g-3 mb-3">
                            <div className="col-6 col-lg-3">
                                <button
                                    type="button"
                                    className="worki-glass-tile w-100 p-4"
                                    onClick={() => applyQuickFilter({ modality: "Remoto" })}
                                >
                                    <div className="d-flex justify-content-between align-items-start mb-3">
                                        <span className="worki-glass-icon">🌐</span>
                                        <span className="worki-glass-count">{countByModality("Remoto")}</span>
                                    </div>
                                    <div className="fw-bold mb-1">Trabajo remoto</div>
                                    <div className="small text-white-50">
                                        {countByModality("Remoto")} vacantes activas
                                    </div>
                                </button>
                            </div>

                            <div className="col-6 col-lg-3">
                                <button
                                    type="button"
                                    className="worki-glass-tile w-100 p-4"
                                    onClick={() => applyQuickFilter({ schedule: "Medio tiempo" })}
                                >
                                    <div className="d-flex justify-content-between align-items-start mb-3">
                                        <span className="worki-glass-icon">⏱</span>
                                        <span className="worki-glass-count">{countBySchedule("Medio tiempo")}</span>
                                    </div>
                                    <div className="fw-bold mb-1">Medio tiempo</div>
                                    <div className="small text-white-50">
                                        {countBySchedule("Medio tiempo")} vacantes activas
                                    </div>
                                </button>
                            </div>

                            <div className="col-6 col-lg-3">
                                <button
                                    type="button"
                                    className="worki-glass-tile w-100 p-4"
                                    onClick={() => applyQuickFilter({ modality: "Presencial" })}
                                >
                                    <div className="d-flex justify-content-between align-items-start mb-3">
                                        <span className="worki-glass-icon">🏢</span>
                                        <span className="worki-glass-count">{countByModality("Presencial")}</span>
                                    </div>
                                    <div className="fw-bold mb-1">Presencial</div>
                                    <div className="small text-white-50">
                                        {countByModality("Presencial")} vacantes activas
                                    </div>
                                </button>
                            </div>

                            <div className="col-6 col-lg-3">
                                <button
                                    type="button"
                                    className="worki-glass-tile w-100 p-4"
                                    onClick={() => applyQuickFilter({ modality: "Híbrido" })}
                                >
                                    <div className="d-flex justify-content-between align-items-start mb-3">
                                        <span className="worki-glass-icon">🔄</span>
                                        <span className="worki-glass-count">{countByModality("Híbrido")}</span>
                                    </div>
                                    <div className="fw-bold mb-1">Híbrido</div>
                                    <div className="small text-white-50">
                                        {countByModality("Híbrido")} vacantes activas
                                    </div>
                                </button>
                            </div>
                        </div>

                        <div className="row g-3">
                            {featuredCategories.map((cat) => (
                                <div className="col-md-6" key={cat.name}>
                                    <button
                                        type="button"
                                        className="worki-glass-tile w-100 p-3 px-4 d-flex justify-content-between align-items-center"
                                        onClick={() => applyQuickFilter({ category: cat.name })}
                                    >
                                        <div className="d-flex align-items-center gap-3">
                                            <span className="worki-glass-icon">{cat.icon}</span>
                                            <div>
                                                <div className="fw-bold">{cat.name}</div>
                                                <div className="small text-white-50">
                                                    {countByCategory(cat.name)}{" "}
                                                    {countByCategory(cat.name) === 1 ? "vacante activa" : "vacantes activas"}
                                                </div>
                                            </div>
                                        </div>
                                        <span className="worki-glass-count">→</span>
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* 5. SECCIÓN PARA EMPRESAS (Solo visitantes) */}
            {!store.user && (
                <section id="para-empresas" className="container py-5">
                    <div className="worki-dark-section rounded-4 p-4 p-md-5 text-center shadow">
                        <div className="small fw-bold text-uppercase mb-2" style={{ color: "#f9a8d4", letterSpacing: "0.08em" }}>
                            Para empresas
                        </div>
                        <h2 className="fw-bold display-6 mb-3">Publica tus vacantes gratis</h2>
                        <p className="text-white-50 mx-auto mb-4" style={{ maxWidth: "560px" }}>
                            Conecta con universitarios motivados y talento junior listo para crecer contigo. Gestiona postulantes, revisa CVs y aplica preguntas filtro desde un solo panel.
                        </p>

                        <div className="d-flex justify-content-center flex-wrap gap-3 small text-white-50 mb-4">
                            <span>✓ Panel exclusivo por empresa</span>
                            <span>✓ Cuestionarios filtro por vacante</span>
                            <span>✓ Pausa o reabre ofertas cuando quieras</span>
                        </div>

                        <div className="d-flex justify-content-center flex-wrap gap-2">
                            <Link to="/signup" className="btn btn-worki-accent px-4 py-2">
                                Publicar vacante gratis
                            </Link>
                            <Link to="/login" className="btn btn-outline-light rounded-3 px-4 py-2 fw-semibold">
                                Ya tengo cuenta
                            </Link>
                        </div>
                    </div>
                </section>
            )}

            {/* Modal de Edición de Vacante (Empresa) */}
            {editingJob && (
                <div
                    className="modal show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: "rgba(15, 23, 42, 0.55)" }}
                    onClick={() => !savingEdit && setEditingJob(null)}
                >
                    <div
                        className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-content shadow-lg">
                            <div className="modal-header bg-primary text-white border-0 px-4 py-3">
                                <div>
                                    <h5 className="modal-title fw-bold mb-0">Editar vacante</h5>
                                    <small className="opacity-75">{editingJob.title}</small>
                                </div>
                                <button
                                    type="button"
                                    className="btn-close btn-close-white"
                                    onClick={() => setEditingJob(null)}
                                    disabled={savingEdit}
                                ></button>
                            </div>

                            <form onSubmit={handleSaveEdit}>
                                <div className="modal-body p-4" style={{ maxHeight: "70vh", overflowY: "auto" }}>
                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold text-secondary">Título</label>
                                        <input
                                            type="text"
                                            className="form-control bg-light border-0 rounded-3"
                                            value={editForm.title}
                                            onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                                            disabled={savingEdit}
                                            required
                                        />
                                    </div>

                                    <div className="row g-2 mb-3">
                                        <div className="col-md-4">
                                            <label className="form-label small fw-semibold text-secondary">Modalidad</label>
                                            <select
                                                className="form-select bg-light border-0 rounded-3"
                                                value={editForm.modality}
                                                onChange={(e) => setEditForm({ ...editForm, modality: e.target.value })}
                                                disabled={savingEdit}
                                            >
                                                {MODALITIES.map((mod) => (
                                                    <option key={mod} value={mod}>{mod}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="col-md-4">
                                            <label className="form-label small fw-semibold text-secondary">Jornada</label>
                                            <select
                                                className="form-select bg-light border-0 rounded-3"
                                                value={editForm.schedule}
                                                onChange={(e) => setEditForm({ ...editForm, schedule: e.target.value })}
                                                disabled={savingEdit}
                                            >
                                                {SCHEDULES.map((sch) => (
                                                    <option key={sch} value={sch}>{sch}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="col-md-4">
                                            <label className="form-label small fw-semibold text-secondary">Categoría</label>
                                            <select
                                                className="form-select bg-light border-0 rounded-3"
                                                value={editForm.category}
                                                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                                                disabled={savingEdit}
                                            >
                                                {CATEGORIES.map((cat) => (
                                                    <option key={cat} value={cat}>{cat}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="row g-2 mb-3">
                                        <div className="col-md-6">
                                            <label className="form-label small fw-semibold text-secondary">Ubicación</label>
                                            <input
                                                type="text"
                                                className="form-control bg-light border-0 rounded-3"
                                                value={editForm.location}
                                                onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                                                disabled={savingEdit}
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label small fw-semibold text-secondary">Salario (opcional)</label>
                                            <input
                                                type="text"
                                                className="form-control bg-light border-0 rounded-3"
                                                placeholder="Ej: $400/mes"
                                                value={editForm.salary}
                                                onChange={(e) => setEditForm({ ...editForm, salary: e.target.value })}
                                                disabled={savingEdit}
                                            />
                                        </div>
                                    </div>

                                    <div className="form-check form-switch mb-3">
                                        <input
                                            className="form-check-input"
                                            type="checkbox"
                                            id="editNoExpSwitch"
                                            checked={editForm.no_experience_required}
                                            onChange={(e) =>
                                                setEditForm({ ...editForm, no_experience_required: e.target.checked })
                                            }
                                            disabled={savingEdit}
                                        />
                                        <label className="form-check-label small fw-semibold" htmlFor="editNoExpSwitch">
                                            Apto sin experiencia previa
                                        </label>
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold text-secondary">
                                            1. Resumen del puesto
                                        </label>
                                        <textarea
                                            className="form-control bg-light border-0 rounded-3"
                                            rows="2"
                                            value={editForm.description}
                                            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                                            disabled={savingEdit}
                                            required
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold text-secondary">
                                            2. Responsabilidades principales
                                        </label>
                                        <textarea
                                            className="form-control bg-light border-0 rounded-3"
                                            rows="3"
                                            value={editForm.responsibilities}
                                            onChange={(e) => setEditForm({ ...editForm, responsibilities: e.target.value })}
                                            disabled={savingEdit}
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold text-secondary">
                                            3. Requisitos obligatorios
                                        </label>
                                        <textarea
                                            className="form-control bg-light border-0 rounded-3"
                                            rows="3"
                                            value={editForm.required_qualifications}
                                            onChange={(e) =>
                                                setEditForm({ ...editForm, required_qualifications: e.target.value })
                                            }
                                            disabled={savingEdit}
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold text-secondary">
                                            4. Requisitos deseables (opcional)
                                        </label>
                                        <textarea
                                            className="form-control bg-light border-0 rounded-3"
                                            rows="2"
                                            value={editForm.desirable_qualifications}
                                            onChange={(e) =>
                                                setEditForm({ ...editForm, desirable_qualifications: e.target.value })
                                            }
                                            disabled={savingEdit}
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold text-secondary">
                                            5. Lo que ofrecemos (opcional)
                                        </label>
                                        <textarea
                                            className="form-control bg-light border-0 rounded-3"
                                            rows="2"
                                            value={editForm.benefits}
                                            onChange={(e) => setEditForm({ ...editForm, benefits: e.target.value })}
                                            disabled={savingEdit}
                                        />
                                    </div>

                                    <div className="p-3 bg-light rounded-3 border">
                                        <div className="d-flex justify-content-between align-items-center mb-2">
                                            <label className="form-label small fw-bold mb-0">
                                                Preguntas filtro ({editForm.questions.length}/5)
                                            </label>
                                            <button
                                                type="button"
                                                className="btn btn-outline-primary btn-sm py-0 px-2"
                                                onClick={handleAddEditQuestion}
                                                disabled={editForm.questions.length >= 5 || savingEdit}
                                            >
                                                + Agregar
                                            </button>
                                        </div>

                                        {editForm.questions.length === 0 ? (
                                            <p className="text-muted small mb-0 fst-italic">
                                                Sin preguntas configuradas.
                                            </p>
                                        ) : (
                                            <div className="d-flex flex-column gap-2">
                                                {editForm.questions.map((q, idx) => (
                                                    <div className="input-group input-group-sm" key={idx}>
                                                        <input
                                                            type="text"
                                                            className="form-control bg-white"
                                                            placeholder={`Pregunta ${idx + 1}`}
                                                            value={q}
                                                            onChange={(e) => handleEditQuestionChange(idx, e.target.value)}
                                                            disabled={savingEdit}
                                                        />
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-danger bg-white"
                                                            onClick={() => handleRemoveEditQuestion(idx)}
                                                            disabled={savingEdit}
                                                            title="Quitar pregunta"
                                                        >
                                                            ✕
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="modal-footer border-top px-4 py-3">
                                    <button
                                        type="button"
                                        className="btn btn-outline-secondary rounded-3"
                                        onClick={() => setEditingJob(null)}
                                        disabled={savingEdit}
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-worki px-4"
                                        disabled={savingEdit}
                                    >
                                        {savingEdit ? "Guardando..." : "Guardar cambios"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Postulación Rápida (Cuestionario + CV guardado o PDF) */}
            {selectedJob && (
                <div
                    className="modal show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: "rgba(15, 23, 42, 0.55)" }}
                    onClick={closeApplyModal}
                >
                    <div
                        className="modal-dialog modal-dialog-centered modal-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-content shadow-lg">
                            <div className="modal-header bg-primary text-white border-0 px-4 py-3">
                                <div>
                                    <h5 className="modal-title fw-bold mb-0">{selectedJob.title}</h5>
                                    <small className="opacity-75">
                                        {selectedJob.company_name} · {selectedJob.location}
                                    </small>
                                </div>
                                <button
                                    type="button"
                                    className="btn-close btn-close-white"
                                    onClick={closeApplyModal}
                                    disabled={uploading}
                                ></button>
                            </div>

                            <form onSubmit={handleApply}>
                                <div className="modal-body p-4">
                                    {applyError && (
                                        <div className="alert alert-danger py-2 small rounded-3">{applyError}</div>
                                    )}

                                    {selectedJob.questions && selectedJob.questions.length > 0 && (
                                        <div className="mb-4">
                                            <h6 className="fw-bold mb-3 border-bottom pb-2">
                                                Preguntas de la empresa
                                            </h6>
                                            {selectedJob.questions.map((question, index) => (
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
                                                    name="cvOptionHome"
                                                    id="useSavedCvHome"
                                                    checked={useSavedCv}
                                                    onChange={() => {
                                                        setUseSavedCv(true);
                                                        setCvFile(null);
                                                    }}
                                                    disabled={uploading}
                                                />
                                                <label className="form-check-label small fw-semibold" htmlFor="useSavedCvHome">
                                                    Usar mi CV guardado en el perfil (aplicación rápida)
                                                </label>
                                            </div>
                                            <div className="form-check mb-0">
                                                <input
                                                    className="form-check-input"
                                                    type="radio"
                                                    name="cvOptionHome"
                                                    id="uploadNewCvHome"
                                                    checked={!useSavedCv}
                                                    onChange={() => setUseSavedCv(false)}
                                                    disabled={uploading}
                                                />
                                                <label className="form-check-label small fw-semibold" htmlFor="uploadNewCvHome">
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
                                        onClick={closeApplyModal}
                                        disabled={uploading}
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-worki px-4"
                                        disabled={uploading}
                                    >
                                        {uploading ? "Enviando..." : "Enviar postulación"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Confirmación para Eliminar Vacante */}
            {jobToDelete && (
                <div
                    className="modal show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: "rgba(15, 23, 42, 0.55)" }}
                    onClick={() => !deleting && setJobToDelete(null)}
                >
                    <div
                        className="modal-dialog modal-dialog-centered"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-content shadow-lg">
                            <div className="modal-header bg-danger text-white border-0 px-4 py-3">
                                <h5 className="modal-title fw-bold mb-0">Eliminar vacante</h5>
                                <button
                                    type="button"
                                    className="btn-close btn-close-white"
                                    onClick={() => setJobToDelete(null)}
                                    disabled={deleting}
                                ></button>
                            </div>
                            <div className="modal-body p-4">
                                <p className="mb-1">
                                    ¿Seguro que deseas eliminar <strong>{jobToDelete.title}</strong>?
                                </p>
                                <small className="text-muted">
                                    Si ya cubriste el puesto y no quieres perder el historial de postulantes, te recomendamos usar el botón <strong>Pausar</strong> en su lugar.
                                </small>
                            </div>
                            <div className="modal-footer border-0 px-4 pb-4 pt-0">
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary btn-sm rounded-3"
                                    onClick={() => setJobToDelete(null)}
                                    disabled={deleting}
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-danger btn-sm fw-bold rounded-3 px-3"
                                    onClick={confirmDeleteJob}
                                    disabled={deleting}
                                >
                                    {deleting ? "Eliminando..." : "Sí, eliminar"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
