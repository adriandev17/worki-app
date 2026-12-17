import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import useGlobalReducer from "../hooks/useGlobalReducer.jsx";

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

export const CreateJob = () => {
    const [title, setTitle] = useState("");
    const [modality, setModality] = useState("Presencial");
    const [schedule, setSchedule] = useState("Medio tiempo");
    const [category, setCategory] = useState("Tecnología");
    const [noExperienceRequired, setNoExperienceRequired] = useState(true);
    const [location, setLocation] = useState("");
    const [salary, setSalary] = useState("");

    // Las 5 secciones de la descripción
    const [description, setDescription] = useState("");
    const [responsibilities, setResponsibilities] = useState("");
    const [requiredQualifications, setRequiredQualifications] = useState("");
    const [desirableQualifications, setDesirableQualifications] = useState("");
    const [benefits, setBenefits] = useState("");

    const [questions, setQuestions] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const navigate = useNavigate();
    const { store } = useGlobalReducer();

    if (!store.user || store.user.role !== "company") {
        return (
            <div className="container py-5 text-center">
                <div className="card border rounded-4 shadow-sm p-5 mx-auto" style={{ maxWidth: "480px" }}>
                    <h3 className="fw-bold text-danger mb-2">Acceso Denegado</h3>
                    <p className="text-muted small mb-4">
                        Solo las empresas registradas pueden publicar vacantes en Worki.
                    </p>
                    <button className="btn btn-worki px-4" onClick={() => navigate("/")}>
                        Volver al inicio
                    </button>
                </div>
            </div>
        );
    }

    const handleAddQuestion = () => {
        if (questions.length >= 5) return;
        setQuestions([...questions, ""]);
    };

    const handleQuestionChange = (index, value) => {
        const updated = [...questions];
        updated[index] = value;
        setQuestions(updated);
    };

    const handleRemoveQuestion = (index) => {
        setQuestions(questions.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSubmitting(true);

        const token = sessionStorage.getItem("token");
        const cleanQuestions = questions.map((q) => q.trim()).filter(Boolean);

        try {
            const response = await fetch(import.meta.env.VITE_BACKEND_URL + "/api/jobs", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    title,
                    description,
                    responsibilities,
                    required_qualifications: requiredQualifications,
                    desirable_qualifications: desirableQualifications,
                    benefits,
                    modality,
                    schedule,
                    category,
                    no_experience_required: noExperienceRequired,
                    location,
                    salary,
                    questions: cleanQuestions
                })
            });

            if (response.ok) {
                navigate("/");
            } else {
                const data = await response.json();
                setError(data.msg || "Error al publicar la vacante");
            }
        } catch (err) {
            setError("Error de conexión con el servidor");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="container mt-4 mb-5">
            <div className="row justify-content-center">
                <div className="col-lg-8">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <div>
                            <span className="badge bg-primary-subtle text-primary mb-1">
                                Nueva oferta laboral
                            </span>
                            <h2 className="fw-bold mb-0">Publicar vacante</h2>
                        </div>
                        <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm rounded-3 px-3"
                            onClick={() => navigate("/")}
                        >
                            ← Volver
                        </button>
                    </div>

                    <div className="card border rounded-4 shadow-sm bg-white">
                        <div className="card-body p-4 p-md-5">
                            {error && (
                                <div className="alert alert-danger py-2 small rounded-3">
                                    {error}
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>
                                <div className="mb-3">
                                    <label className="form-label small fw-semibold text-secondary">
                                        Título del empleo
                                    </label>
                                    <input
                                        type="text"
                                        className="form-control bg-light border-0 rounded-3 py-2"
                                        placeholder="Ej: Desarrollador Backend Junior / Asistente de Medio Tiempo"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        disabled={submitting}
                                        required
                                    />
                                </div>

                                <div className="row g-3 mb-3">
                                    <div className="col-md-4">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Modalidad
                                        </label>
                                        <select
                                            className="form-select bg-light border-0 rounded-3 py-2"
                                            value={modality}
                                            onChange={(e) => setModality(e.target.value)}
                                            disabled={submitting}
                                        >
                                            <option value="Presencial">Presencial</option>
                                            <option value="Remoto">Remoto</option>
                                            <option value="Híbrido">Híbrido</option>
                                        </select>
                                    </div>
                                    <div className="col-md-4">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Jornada / Horario
                                        </label>
                                        <select
                                            className="form-select bg-light border-0 rounded-3 py-2"
                                            value={schedule}
                                            onChange={(e) => setSchedule(e.target.value)}
                                            disabled={submitting}
                                        >
                                            {SCHEDULES.map((item) => (
                                                <option key={item} value={item}>
                                                    {item}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-md-4">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Categoría / Área
                                        </label>
                                        <select
                                            className="form-select bg-light border-0 rounded-3 py-2"
                                            value={category}
                                            onChange={(e) => setCategory(e.target.value)}
                                            disabled={submitting}
                                        >
                                            {CATEGORIES.map((item) => (
                                                <option key={item} value={item}>
                                                    {item}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="row g-3 mb-3">
                                    <div className="col-md-6">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Ubicación
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control bg-light border-0 rounded-3 py-2"
                                            placeholder="Ej: Caracas, Venezuela"
                                            value={location}
                                            onChange={(e) => setLocation(e.target.value)}
                                            disabled={submitting}
                                            required
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Salario (opcional)
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control bg-light border-0 rounded-3 py-2"
                                            placeholder="Ej: $400/mes"
                                            value={salary}
                                            onChange={(e) => setSalary(e.target.value)}
                                            disabled={submitting}
                                        />
                                    </div>
                                </div>

                                {/* Switch de Sin Experiencia Previa */}
                                <div className="p-3 bg-primary-subtle bg-opacity-50 border border-primary-subtle rounded-3 mb-4">
                                    <div className="form-check form-switch mb-0">
                                        <input
                                            className="form-check-input"
                                            type="checkbox"
                                            role="switch"
                                            id="noExpSwitch"
                                            checked={noExperienceRequired}
                                            onChange={(e) => setNoExperienceRequired(e.target.checked)}
                                            disabled={submitting}
                                        />
                                        <label className="form-check-label fw-semibold small text-dark" htmlFor="noExpSwitch">
                                            Apto sin experiencia previa (ideal para estudiantes y primer empleo)
                                        </label>
                                    </div>
                                </div>

                                <hr className="my-4" />

                                <div className="mb-3">
                                    <h5 className="fw-bold mb-1">Descripción de la vacante</h5>
                                    <p className="text-muted small mb-0">
                                        Tip: en responsabilidades, requisitos y beneficios escribe un punto por línea para que se muestre automáticamente como lista.
                                    </p>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-semibold text-secondary">
                                        1. Resumen del puesto
                                    </label>
                                    <textarea
                                        className="form-control bg-light border-0 rounded-3"
                                        rows="3"
                                        placeholder="Describe brevemente el objetivo del rol, el equipo al que se integrará y qué aprenderá..."
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        disabled={submitting}
                                        required
                                    ></textarea>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-semibold text-secondary">
                                        2. Responsabilidades principales
                                    </label>
                                    <textarea
                                        className="form-control bg-light border-0 rounded-3"
                                        rows="4"
                                        placeholder={"Ej:\nApoyar en el desarrollo de nuevas funcionalidades\nParticipar en pruebas y corrección de errores\nDocumentar procesos del equipo"}
                                        value={responsibilities}
                                        onChange={(e) => setResponsibilities(e.target.value)}
                                        disabled={submitting}
                                        required
                                    ></textarea>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-semibold text-secondary">
                                        3. Requisitos obligatorios
                                    </label>
                                    <textarea
                                        className="form-control bg-light border-0 rounded-3"
                                        rows="4"
                                        placeholder={"Ej:\nEstudiante universitario de semestres intermedios o avanzados\nConocimientos básicos en Git y GitHub\nDisponibilidad de 20 horas semanales"}
                                        value={requiredQualifications}
                                        onChange={(e) => setRequiredQualifications(e.target.value)}
                                        disabled={submitting}
                                        required
                                    ></textarea>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-semibold text-secondary">
                                        4. Requisitos deseables (opcional)
                                    </label>
                                    <textarea
                                        className="form-control bg-light border-0 rounded-3"
                                        rows="3"
                                        placeholder={"Ej:\nInglés nivel intermedio\nPortafolio o proyectos académicos en GitHub"}
                                        value={desirableQualifications}
                                        onChange={(e) => setDesirableQualifications(e.target.value)}
                                        disabled={submitting}
                                    ></textarea>
                                </div>

                                <div className="mb-4">
                                    <label className="form-label small fw-semibold text-secondary">
                                        5. Lo que ofrecemos (opcional)
                                    </label>
                                    <textarea
                                        className="form-control bg-light border-0 rounded-3"
                                        rows="3"
                                        placeholder={"Ej:\nHorario flexible compatible con clases universitarias\nMentoría directa del equipo senior\nPosibilidad de contratación al finalizar la pasantía"}
                                        value={benefits}
                                        onChange={(e) => setBenefits(e.target.value)}
                                        disabled={submitting}
                                    ></textarea>
                                </div>

                                {/* Bloque de preguntas filtro */}
                                <div className="mb-4 p-3 p-md-4 bg-light rounded-4 border">
                                    <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-2">
                                        <div>
                                            <label className="form-label fw-bold mb-0">
                                                Preguntas filtro ({questions.length}/5)
                                            </label>
                                            <div className="text-muted small">
                                                Opcional. El estudiante deberá responderlas junto con su CV en PDF.
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-primary fw-semibold rounded-3 flex-shrink-0"
                                            onClick={handleAddQuestion}
                                            disabled={questions.length >= 5 || submitting}
                                        >
                                            + Agregar pregunta
                                        </button>
                                    </div>

                                    {questions.length === 0 ? (
                                        <p className="text-muted small mb-0 fst-italic mt-2">
                                            Sin preguntas adicionales (solo se pedirá el currículum en PDF).
                                        </p>
                                    ) : (
                                        <div className="d-flex flex-column gap-2 mt-3">
                                            {questions.map((question, index) => (
                                                <div className="input-group input-group-sm" key={index}>
                                                    <span className="input-group-text bg-white fw-bold text-primary">
                                                        {index + 1}
                                                    </span>
                                                    <input
                                                        type="text"
                                                        className="form-control bg-white"
                                                        placeholder="Ej: ¿Qué semestre cursas y cuál es tu disponibilidad horaria?"
                                                        value={question}
                                                        onChange={(e) => handleQuestionChange(index, e.target.value)}
                                                        disabled={submitting}
                                                        required
                                                    />
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-danger bg-white"
                                                        onClick={() => handleRemoveQuestion(index)}
                                                        disabled={submitting}
                                                        title="Eliminar pregunta"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-worki w-100 py-2 fs-6"
                                    disabled={submitting}
                                >
                                    {submitting ? "Publicando vacante..." : "Publicar vacante en Worki"}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
