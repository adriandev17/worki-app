import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useGlobalReducer from "../hooks/useGlobalReducer.jsx";

const AVAILABILITY_OPTIONS = [
    "Medio tiempo (mañanas)",
    "Medio tiempo (tardes)",
    "Fines de semana",
    "Flexible / Por horas",
    "Pasantía",
    "Tiempo completo"
];

export const Profile = () => {
    const { store, dispatch } = useGlobalReducer();
    const navigate = useNavigate();

    // Datos generales
    const [name, setName] = useState("");
    const [location, setLocation] = useState("");
    const [bioOrSector, setBioOrSector] = useState("");

    // Datos académicos (Estudiante)
    const [university, setUniversity] = useState("");
    const [career, setCareer] = useState("");
    const [semester, setSemester] = useState("");
    const [availability, setAvailability] = useState("");
    const [portfolioUrl, setPortfolioUrl] = useState("");
    const [skills, setSkills] = useState([]);
    const [skillInput, setSkillInput] = useState("");

    // Contraseña opcional
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");

    // Estados de carga y mensajes
    const [saving, setSaving] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [uploadingCv, setUploadingCv] = useState(false);
    const [feedback, setFeedback] = useState(null);

    useEffect(() => {
        if (store.user) {
            setName(store.user.name || "");
            setLocation(store.user.location || "");
            setBioOrSector(store.user.bio_or_sector || "");
            setUniversity(store.user.university || "");
            setCareer(store.user.career || "");
            setSemester(store.user.semester || "");
            setAvailability(store.user.availability || "");
            setPortfolioUrl(store.user.portfolio_url || "");
            setSkills(Array.isArray(store.user.skills) ? store.user.skills : []);
        }
    }, [store.user]);

    if (!store.user) {
        return (
            <div className="container py-5 text-center">
                <div className="card border rounded-4 shadow-sm p-5 mx-auto" style={{ maxWidth: "480px" }}>
                    <h3 className="fw-bold text-danger mb-2">Acceso Denegado</h3>
                    <p className="text-muted small mb-4">
                        Debes iniciar sesión para ver o editar tu perfil.
                    </p>
                    <button className="btn btn-worki px-4" onClick={() => navigate("/login")}>
                        Iniciar Sesión
                    </button>
                </div>
            </div>
        );
    }

    const isCompany = store.user.role === "company";
    const userInitial = store.user.name ? store.user.name.charAt(0).toUpperCase() : "W";

    const handleAddSkill = () => {
        const clean = skillInput.trim().slice(0, 40);
        if (!clean || skills.length >= 12) return;
        if (!skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
            setSkills([...skills, clean]);
        }
        setSkillInput("");
    };

    const handleSkillKeyDown = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleAddSkill();
        }
    };

    const handleRemoveSkill = (skillToRemove) => {
        setSkills(skills.filter((s) => s !== skillToRemove));
    };

    const handleAvatarChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setFeedback(null);
        setUploadingAvatar(true);

        const token = sessionStorage.getItem("token");
        const formData = new FormData();
        formData.append("avatar", file);

        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/me/avatar`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` },
                body: formData
            });

            const data = await response.json();
            if (response.ok) {
                dispatch({ type: "set_user", payload: data.user });
                setFeedback({
                    type: "success",
                    message: isCompany
                        ? "Logo de empresa actualizado correctamente."
                        : "Foto de perfil actualizada correctamente."
                });
            } else {
                setFeedback({
                    type: "danger",
                    message: data.msg || "No se pudo subir la imagen."
                });
            }
        } catch (error) {
            console.error("Error subiendo imagen:", error);
            setFeedback({ type: "danger", message: "Error de conexión al subir la imagen." });
        } finally {
            setUploadingAvatar(false);
            e.target.value = "";
        }
    };

    const handleDefaultCvChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setFeedback(null);
        setUploadingCv(true);

        const token = sessionStorage.getItem("token");
        const formData = new FormData();
        formData.append("cv_file", file);

        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/me/cv`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` },
                body: formData
            });

            const data = await response.json();
            if (response.ok) {
                dispatch({ type: "set_user", payload: data.user });
                setFeedback({
                    type: "success",
                    message: "CV guardado en tu perfil. Ya puedes usarlo para aplicar en 1 clic."
                });
            } else {
                setFeedback({
                    type: "danger",
                    message: data.msg || "No se pudo subir el currículum."
                });
            }
        } catch (error) {
            console.error("Error subiendo CV predeterminado:", error);
            setFeedback({ type: "danger", message: "Error de conexión al subir el PDF." });
        } finally {
            setUploadingCv(false);
            e.target.value = "";
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFeedback(null);

        if (newPassword && !currentPassword) {
            setFeedback({
                type: "danger",
                message: "Ingresa tu contraseña actual para poder cambiarla."
            });
            return;
        }

        const token = sessionStorage.getItem("token");
        setSaving(true);

        const payload = {
            name,
            location,
            bio_or_sector: bioOrSector
        };

        if (!isCompany) {
            payload.university = university;
            payload.career = career;
            payload.semester = semester;
            payload.availability = availability;
            payload.portfolio_url = portfolioUrl;
            payload.skills = skills;
        }

        if (newPassword.trim()) {
            payload.current_password = currentPassword;
            payload.new_password = newPassword;
        }

        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/me`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (response.ok) {
                dispatch({ type: "set_user", payload: data.user });
                setCurrentPassword("");
                setNewPassword("");
                setFeedback({
                    type: "success",
                    message: data.msg || "Perfil actualizado correctamente."
                });
            } else {
                setFeedback({
                    type: "danger",
                    message: data.msg || "No se pudo actualizar el perfil."
                });
            }
        } catch (error) {
            console.error("Error actualizando perfil:", error);
            setFeedback({
                type: "danger",
                message: "Error de conexión con el servidor."
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="container mt-4 mb-5">
            <div className="row justify-content-center">
                <div className="col-lg-8">
                    {/* Tarjeta de encabezado + subida de Logo / Foto */}
                    <div className="bg-white border rounded-4 p-4 mb-4 shadow-sm d-flex justify-content-between align-items-center flex-wrap gap-3">
                        <div className="d-flex align-items-center gap-3">
                            <span
                                className="worki-avatar flex-shrink-0"
                                style={{ width: "68px", height: "68px", fontSize: "1.6rem" }}
                            >
                                {store.user.avatar_url ? (
                                    <img src={store.user.avatar_url} alt={store.user.name} />
                                ) : (
                                    userInitial
                                )}
                            </span>
                            <div>
                                <span
                                    className={`badge ${
                                        isCompany
                                            ? "bg-primary-subtle text-primary"
                                            : "bg-success-subtle text-success"
                                    } mb-1`}
                                >
                                    {isCompany ? "Cuenta de Empresa" : "Cuenta de Estudiante"}
                                </span>
                                <h4 className="fw-bold mb-0">{store.user.name}</h4>
                                <small className="text-muted d-block mb-2">{store.user.email}</small>

                                <label
                                    className={`btn btn-outline-primary btn-sm rounded-3 py-1 px-2 ${
                                        uploadingAvatar ? "disabled" : ""
                                    }`}
                                    style={{ cursor: "pointer" }}
                                >
                                    {uploadingAvatar
                                        ? "Subiendo imagen..."
                                        : isCompany
                                        ? "Subir / cambiar logo"
                                        : "Subir / cambiar foto"}
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        className="d-none"
                                        onChange={handleAvatarChange}
                                        disabled={uploadingAvatar}
                                    />
                                </label>
                                <span className="text-muted ms-2" style={{ fontSize: "0.73rem" }}>
                                    PNG, JPG o WEBP (máx. 3 MB)
                                </span>
                            </div>
                        </div>

                        <div className="d-flex gap-2">
                            {isCompany && (
                                <button
                                    type="button"
                                    className="btn btn-outline-primary btn-sm rounded-3 px-3"
                                    onClick={() => navigate(`/company/${store.user.id}`)}
                                >
                                    Ver perfil público
                                </button>
                            )}
                            <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm rounded-3 px-3"
                                onClick={() => navigate("/")}
                            >
                                ← Volver
                            </button>
                        </div>
                    </div>

                    {feedback && (
                        <div className={`alert alert-${feedback.type} py-2 small rounded-3 mb-4`}>
                            {feedback.message}
                        </div>
                    )}

                    {/* Tarjeta de CV Predeterminado (solo Estudiante) */}
                    {!isCompany && (
                        <div className="card border rounded-4 shadow-sm bg-white mb-4">
                            <div className="card-body p-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                                <div>
                                    <div className="d-flex align-items-center gap-2 mb-1">
                                        <h6 className="fw-bold mb-0">Currículum guardado (Aplicación rápida)</h6>
                                        {store.user.default_cv_url ? (
                                            <span className="badge bg-success-subtle text-success rounded-pill">
                                                ✓ Activo
                                            </span>
                                        ) : (
                                            <span className="badge bg-secondary-subtle text-secondary rounded-pill">
                                                Sin CV
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-muted small mb-0">
                                        {store.user.default_cv_url
                                            ? "Tu PDF está guardado en la nube. Al postularte podrás elegirlo en 1 clic sin volver a subirlo."
                                            : "Sube tu CV en PDF una sola vez para postularte más rápido a cualquier vacante."}
                                    </p>
                                </div>

                                <div className="d-flex flex-wrap gap-2 flex-shrink-0">
                                    {store.user.default_cv_url && (
                                        <a
                                            href={store.user.default_cv_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn btn-outline-secondary btn-sm rounded-3 px-3"
                                        >
                                            Ver mi PDF
                                        </a>
                                    )}
                                    <label
                                        className={`btn btn-worki btn-sm px-3 ${uploadingCv ? "disabled" : ""}`}
                                        style={{ cursor: "pointer" }}
                                    >
                                        {uploadingCv
                                            ? "Subiendo PDF..."
                                            : store.user.default_cv_url
                                            ? "Actualizar PDF"
                                            : "Subir CV (PDF)"}
                                        <input
                                            type="file"
                                            accept="application/pdf"
                                            className="d-none"
                                            onChange={handleDefaultCvChange}
                                            disabled={uploadingCv}
                                        />
                                    </label>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Formulario principal de datos */}
                    <div className="card border rounded-4 shadow-sm bg-white">
                        <div className="card-body p-4 p-md-5">
                            <form onSubmit={handleSubmit}>
                                <h5 className="fw-bold mb-3">
                                    {isCompany ? "Información de la empresa" : "Información personal"}
                                </h5>

                                <div className="row g-3 mb-3">
                                    <div className="col-md-6">
                                        <label className="form-label small fw-semibold text-secondary">
                                            {isCompany ? "Nombre de la empresa" : "Nombre completo"}
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control bg-light border-0 rounded-3 py-2"
                                            maxLength={120}
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            disabled={saving}
                                            required
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Ubicación (Ciudad, País)
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control bg-light border-0 rounded-3 py-2"
                                            maxLength={120}
                                            placeholder="Ej: Caracas, Venezuela"
                                            value={location}
                                            onChange={(e) => setLocation(e.target.value)}
                                            disabled={saving}
                                        />
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-semibold text-secondary">
                                        Correo electrónico
                                    </label>
                                    <input
                                        type="email"
                                        className="form-control bg-light border-0 rounded-3 py-2 text-muted"
                                        value={store.user.email}
                                        disabled
                                    />
                                </div>

                                <div className="mb-4">
                                    <div className="d-flex justify-content-between">
                                        <label className="form-label small fw-semibold text-secondary">
                                            {isCompany
                                                ? "Sector o descripción de la empresa"
                                                : "Breve presentación personal"}
                                        </label>
                                        <small className="text-muted">{bioOrSector.length}/250</small>
                                    </div>
                                    <textarea
                                        className="form-control bg-light border-0 rounded-3"
                                        rows="3"
                                        maxLength={250}
                                        placeholder={
                                            isCompany
                                                ? "Ej: Startup de tecnología enfocada en soluciones de pago digital..."
                                                : "Ej: Estudiante apasionado por el desarrollo web buscando mi primera oportunidad junior."
                                        }
                                        value={bioOrSector}
                                        onChange={(e) => setBioOrSector(e.target.value)}
                                        disabled={saving}
                                    />
                                </div>

                                {/* Sección académica (solo Estudiante) */}
                                {!isCompany && (
                                    <>
                                        <hr className="my-4" />
                                        <h5 className="fw-bold mb-1">Perfil académico y habilidades</h5>
                                        <p className="text-muted small mb-3">
                                            Las empresas verán esta información junto a tu CV cuando te postules.
                                        </p>

                                        <div className="row g-3 mb-3">
                                            <div className="col-md-6">
                                                <label className="form-label small fw-semibold text-secondary">
                                                    Universidad o institución
                                                </label>
                                                <input
                                                    type="text"
                                                    className="form-control bg-light border-0 rounded-3 py-2"
                                                    maxLength={150}
                                                    placeholder="Ej: IUPSM / UCV / UCAB"
                                                    value={university}
                                                    onChange={(e) => setUniversity(e.target.value)}
                                                    disabled={saving}
                                                />
                                            </div>
                                            <div className="col-md-6">
                                                <label className="form-label small fw-semibold text-secondary">
                                                    Carrera o programa
                                                </label>
                                                <input
                                                    type="text"
                                                    className="form-control bg-light border-0 rounded-3 py-2"
                                                    maxLength={150}
                                                    placeholder="Ej: Ingeniería de Sistemas"
                                                    value={career}
                                                    onChange={(e) => setCareer(e.target.value)}
                                                    disabled={saving}
                                                />
                                            </div>
                                        </div>

                                        <div className="row g-3 mb-3">
                                            <div className="col-md-4">
                                                <label className="form-label small fw-semibold text-secondary">
                                                    Semestre / Año actual
                                                </label>
                                                <input
                                                    type="text"
                                                    className="form-control bg-light border-0 rounded-3 py-2"
                                                    maxLength={60}
                                                    placeholder="Ej: 6to semestre"
                                                    value={semester}
                                                    onChange={(e) => setSemester(e.target.value)}
                                                    disabled={saving}
                                                />
                                            </div>
                                            <div className="col-md-4">
                                                <label className="form-label small fw-semibold text-secondary">
                                                    Disponibilidad horaria
                                                </label>
                                                <select
                                                    className="form-select bg-light border-0 rounded-3 py-2"
                                                    value={availability}
                                                    onChange={(e) => setAvailability(e.target.value)}
                                                    disabled={saving}
                                                >
                                                    <option value="">Selecciona una opción</option>
                                                    {AVAILABILITY_OPTIONS.map((opt) => (
                                                        <option key={opt} value={opt}>
                                                            {opt}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="col-md-4">
                                                <label className="form-label small fw-semibold text-secondary">
                                                    LinkedIn / GitHub / Portafolio
                                                </label>
                                                <input
                                                    type="text"
                                                    className="form-control bg-light border-0 rounded-3 py-2"
                                                    maxLength={250}
                                                    placeholder="Ej: github.com/tuusuario"
                                                    value={portfolioUrl}
                                                    onChange={(e) => setPortfolioUrl(e.target.value)}
                                                    disabled={saving}
                                                />
                                            </div>
                                        </div>

                                        {/* Habilidades en etiquetas */}
                                        <div className="mb-4">
                                            <div className="d-flex justify-content-between mb-1">
                                                <label className="form-label small fw-semibold text-secondary mb-0">
                                                    Habilidades clave ({skills.length}/12)
                                                </label>
                                                <small className="text-muted">Presiona Enter o + Agregar</small>
                                            </div>
                                            <div className="input-group mb-2">
                                                <input
                                                    type="text"
                                                    className="form-control bg-light border-0 rounded-start-3 py-2"
                                                    placeholder="Ej: React, Python, Excel, Inglés B2, Atención al cliente..."
                                                    value={skillInput}
                                                    onChange={(e) => setSkillInput(e.target.value)}
                                                    onKeyDown={handleSkillKeyDown}
                                                    disabled={saving || skills.length >= 12}
                                                />
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-primary rounded-end-3 px-3 fw-semibold"
                                                    onClick={handleAddSkill}
                                                    disabled={saving || !skillInput.trim() || skills.length >= 12}
                                                >
                                                    + Agregar
                                                </button>
                                            </div>

                                            {skills.length > 0 && (
                                                <div className="d-flex flex-wrap gap-2 mt-2">
                                                    {skills.map((skill) => (
                                                        <span
                                                            key={skill}
                                                            className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-2 d-inline-flex align-items-center gap-2"
                                                        >
                                                            {skill}
                                                            <button
                                                                type="button"
                                                                className="btn-close"
                                                                style={{ fontSize: "0.55rem" }}
                                                                aria-label={`Quitar ${skill}`}
                                                                onClick={() => handleRemoveSkill(skill)}
                                                                disabled={saving}
                                                            ></button>
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </>
                                )}

                                {/* Cambio opcional de contraseña */}
                                <div className="p-3 p-md-4 bg-light rounded-4 border mb-4">
                                    <h6 className="fw-bold mb-1">Cambiar contraseña (opcional)</h6>
                                    <p className="text-muted small mb-3">
                                        Deja estos campos en blanco si no deseas cambiar tu contraseña.
                                    </p>

                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <label className="form-label small fw-semibold text-secondary">
                                                Contraseña actual
                                            </label>
                                            <input
                                                type="password"
                                                className="form-control bg-white border rounded-3"
                                                placeholder="••••••••"
                                                value={currentPassword}
                                                onChange={(e) => setCurrentPassword(e.target.value)}
                                                disabled={saving}
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label small fw-semibold text-secondary">
                                                Nueva contraseña
                                            </label>
                                            <input
                                                type="password"
                                                className="form-control bg-white border rounded-3"
                                                placeholder="Mínimo 6 caracteres"
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                disabled={saving}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-worki w-100 py-2"
                                    disabled={saving}
                                >
                                    {saving ? "Guardando cambios..." : "Guardar cambios"}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
