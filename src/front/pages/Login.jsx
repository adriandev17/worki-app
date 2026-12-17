import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useGlobalReducer from "../hooks/useGlobalReducer.jsx";

export const Login = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const { dispatch } = useGlobalReducer();
    const navigate = useNavigate();
    const location = useLocation();
    const justRegistered = Boolean(location.state?.registered);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await fetch(import.meta.env.VITE_BACKEND_URL + "/api/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok) {
                sessionStorage.setItem("token", data.token);
                dispatch({ type: "set_user", payload: data.user });
                navigate("/");
            } else {
                setError(data.msg || "Error al iniciar sesión");
            }
        } catch (err) {
            console.error("Error en el login:", err);
            setError("Error de conexión con el servidor");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container py-5">
            <div className="row justify-content-center">
                <div className="col-md-7 col-lg-5 col-xl-4">
                    <div className="card border rounded-4 shadow-sm bg-white">
                        <div className="card-body p-4 p-md-5">
                            <div className="text-center mb-4">
                                <span
                                    className="worki-logo-mark mx-auto mb-3"
                                    style={{ width: "44px", height: "44px", fontSize: "1.35rem" }}
                                >
                                    W
                                </span>
                                <h2 className="fw-bold mb-1">Bienvenido de vuelta</h2>
                                <p className="text-muted small mb-0">
                                    Ingresa a tu cuenta de Worki para continuar
                                </p>
                            </div>

                            {justRegistered && (
                                <div className="alert alert-success py-2 small rounded-3">
                                    ¡Cuenta creada con éxito! Inicia sesión para entrar a Worki.
                                </div>
                            )}

                            {error && (
                                <div className="alert alert-danger py-2 small rounded-3">
                                    {error}
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>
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

                                <div className="mb-4">
                                    <label className="form-label small fw-semibold text-secondary">
                                        Contraseña
                                    </label>
                                    <input
                                        type="password"
                                        className="form-control bg-light border-0 rounded-3 py-2"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        disabled={loading}
                                        required
                                    />
                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-worki w-100 py-2 mb-3"
                                    disabled={loading}
                                >
                                    {loading ? "Entrando..." : "Entrar a Worki"}
                                </button>

                                <div className="text-center">
                                    <small className="text-muted">
                                        ¿Todavía no tienes cuenta?{" "}
                                        <Link to="/signup" className="fw-semibold text-decoration-none">
                                            Regístrate gratis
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