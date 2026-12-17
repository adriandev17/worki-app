import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

export const Signup = () => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("candidate");
    const [bio, setBio] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const navigate = useNavigate();
    const isCompany = role === "company";

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (password.length < 6) {
            setError("La contraseña debe tener al menos 6 caracteres.");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(import.meta.env.VITE_BACKEND_URL + "/api/signup", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: name.trim(),
                    email: email.trim(),
                    password,
                    role,
                    bio_or_sector: bio.trim()
                })
            });

            const data = await response.json();

            if (response.ok) {
                navigate("/login", { state: { registered: true } });
            } else {
                setError(data.msg || "Error al registrarse");
            }
        } catch (err) {
            console.error("Error en el registro:", err);
            setError("Error de conexión con el servidor");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container py-5">
            <div className="row justify-content-center">
                <div className="col-md-8 col-lg-6 col-xl-5">
                    <div className="card border rounded-4 shadow-sm bg-white">
                        <div className="card-body p-4 p-md-5">
                            <div className="text-center mb-4">
                                <span
                                    className="worki-logo-mark mx-auto mb-3"
                                    style={{ width: "44px", height: "44px", fontSize: "1.35rem" }}
                                >
                                    W
                                </span>
                                <h2 className="fw-bold mb-1">Crea tu cuenta en Worki</h2>
                                <p className="text-muted small mb-0">
                                    Elige tu perfil y empieza en menos de un minuto
                                </p>
                            </div>

                            {error && (
                                <div className="alert alert-danger py-2 small rounded-3">
                                    {error}
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>
                                {/* Selector visual de rol */}
                                <div className="mb-3">
                                    <label className="form-label small fw-semibold text-secondary">
                                        ¿Qué buscas en Worki?
                                    </label>
                                    <div className="row g-2">
                                        <div className="col-6">
                                            <button
                                                type="button"
                                                disabled={loading}
                                                onClick={() => setRole("candidate")}
                                                className={`w-100 p-3 rounded-3 border text-start transition ${
                                                    !isCompany
                                                        ? "border-primary bg-primary-subtle text-primary"
                                                        : "bg-light border-light-subtle text-secondary"
                                                }`}
                                            >
                                                <div className="fw-bold small">🎓 Soy Estudiante</div>
                                                <div style={{ fontSize: "0.75rem" }} className="opacity-75">
                                                    Busco mi primer empleo
                                                </div>
                                            </button>
                                        </div>
                                        <div className="col-6">
                                            <button
                                                type="button"
                                                disabled={loading}
                                                onClick={() => setRole("company")}
                                                className={`w-100 p-3 rounded-3 border text-start transition ${
                                                    isCompany
                                                        ? "border-primary bg-primary-subtle text-primary"
                                                        : "bg-light border-light-subtle text-secondary"
                                                }`}
                                            >
                                                <div className="fw-bold small">🏢 Soy Empresa</div>
                                                <div style={{ fontSize: "0.75rem" }} className="opacity-75">
                                                    Busco talento joven
                                                </div>
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-semibold text-secondary">
                                        {isCompany ? "Nombre de la empresa" : "Nombre completo"}
                                    </label>
                                    <input
                                        type="text"
                                        className="form-control bg-light border-0 rounded-3 py-2"
                                        placeholder={isCompany ? "Ej: Tech Corp C.A." : "Ej: María Pérez"}
                                        maxLength={120}
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        disabled={loading}
                                        required
                                    />
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-semibold text-secondary">
                                        Correo electrónico
                                    </label>
                                    <input
                                        type="email"
                                        className="form-control bg-light border-0 rounded-3 py-2"
                                        placeholder="tu@correo.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        disabled={loading}
                                        required
                                    />
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-semibold text-secondary">
                                        Contraseña
                                    </label>
                                    <input
                                        type="password"
                                        className="form-control bg-light border-0 rounded-3 py-2"
                                        placeholder="Mínimo 6 caracteres"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        disabled={loading}
                                        required
                                    />
                                </div>

                                <div className="mb-4">
                                    <div className="d-flex justify-content-between">
                                        <label className="form-label small fw-semibold text-secondary">
                                            {isCompany
                                                ? "Sector de la empresa (opcional)"
                                                : "Carrera o breve presentación (opcional)"}
                                        </label>
                                        <small className="text-muted">{bio.length}/250</small>
                                    </div>
                                    <textarea
                                        className="form-control bg-light border-0 rounded-3"
                                        rows="2"
                                        maxLength={250}
                                        placeholder={
                                            isCompany
                                                ? "Ej: Tecnología, consultoría, retail..."
                                                : "Ej: Estudiante de 5to semestre de Ingeniería de Sistemas"
                                        }
                                        value={bio}
                                        onChange={(e) => setBio(e.target.value)}
                                        disabled={loading}
                                    ></textarea>
                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-worki w-100 py-2 mb-3"
                                    disabled={loading}
                                >
                                    {loading ? "Creando cuenta..." : "Crear mi cuenta"}
                                </button>

                                <div className="text-center">
                                    <small className="text-muted">
                                        ¿Ya tienes cuenta?{" "}
                                        <Link to="/login" className="fw-semibold text-decoration-none">
                                            Inicia sesión aquí
                                        </Link>
                                    </small>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};