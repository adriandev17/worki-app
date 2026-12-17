import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useGlobalReducer from "../hooks/useGlobalReducer.jsx";

export const Navbar = () => {
    const { store, dispatch } = useGlobalReducer();
    const navigate = useNavigate();
    const location = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);

    const handleLogout = () => {
        sessionStorage.removeItem("token");
        dispatch({ type: "set_user", payload: null });
        setMenuOpen(false);
        navigate("/login");
    };

    const closeMenu = () => setMenuOpen(false);
    const isActive = (path) => location.pathname === path;

    const userInitial = store.user?.name ? store.user.name.charAt(0).toUpperCase() : "W";

    return (
        <nav className="navbar navbar-expand-lg worki-navbar sticky-top py-2">
            <div className="container">
                <Link
                    to="/"
                    className="navbar-brand d-flex align-items-center gap-2 text-decoration-none"
                    onClick={closeMenu}
                >
                    <span className="worki-logo-mark">W</span>
                    <span className="worki-brand-text fw-bold fs-4 text-dark">
                        Worki<span className="text-primary">.</span>
                    </span>
                </Link>

                <button
                    className="navbar-toggler border-0 shadow-none"
                    type="button"
                    aria-label="Abrir menú"
                    onClick={() => setMenuOpen(!menuOpen)}
                >
                    <span className="navbar-toggler-icon"></span>
                </button>

                <div className={`collapse navbar-collapse ${menuOpen ? "show mt-3 mt-lg-0" : ""}`}>
                    <ul className="navbar-nav mx-auto mb-2 mb-lg-0 gap-lg-1">
                        <li className="nav-item">
                            <Link
                                to="/"
                                onClick={closeMenu}
                                className={`nav-link fw-medium px-3 rounded-3 ${
                                    isActive("/") ? "text-primary fw-semibold" : "text-secondary"
                                }`}
                            >
                                {store.user?.role === "company" ? "Mis Vacantes" : "Inicio"}
                            </Link>
                        </li>

                        {(!store.user || store.user.role === "candidate") && (
                            <>
                                <li className="nav-item">
                                    <a
                                        href="/#vacantes"
                                        onClick={closeMenu}
                                        className="nav-link fw-medium px-3 rounded-3 text-secondary"
                                    >
                                        Vacantes
                                    </a>
                                </li>
                                <li className="nav-item">
                                    <a
                                        href="/#empresas"
                                        onClick={closeMenu}
                                        className="nav-link fw-medium px-3 rounded-3 text-secondary"
                                    >
                                        Empresas
                                    </a>
                                </li>
                            </>
                        )}

                        {!store.user && (
                            <li className="nav-item">
                                <a
                                    href="/#para-empresas"
                                    onClick={closeMenu}
                                    className="nav-link fw-medium px-3 rounded-3 text-secondary"
                                >
                                    Para empresas
                                </a>
                            </li>
                        )}

                        {store.user && store.user.role === "company" && (
                            <>
                                <li className="nav-item">
                                    <Link
                                        to="/company-dashboard"
                                        onClick={closeMenu}
                                        className={`nav-link fw-medium px-3 rounded-3 ${
                                            isActive("/company-dashboard")
                                                ? "text-primary bg-primary-subtle fw-semibold"
                                                : "text-secondary"
                                        }`}
                                    >
                                        Postulantes
                                    </Link>
                                </li>
                                <li className="nav-item">
                                    <Link
                                        to="/create-job"
                                        onClick={closeMenu}
                                        className={`nav-link fw-medium px-3 rounded-3 ${
                                            isActive("/create-job")
                                                ? "text-primary bg-primary-subtle fw-semibold"
                                                : "text-secondary"
                                        }`}
                                    >
                                        + Publicar vacante
                                    </Link>
                                </li>
                            </>
                        )}

                        {store.user && store.user.role === "candidate" && (
                            <li className="nav-item">
                                <Link
                                    to="/student-dashboard"
                                    onClick={closeMenu}
                                    className={`nav-link fw-medium px-3 rounded-3 ${
                                        isActive("/student-dashboard")
                                            ? "text-primary bg-primary-subtle fw-semibold"
                                            : "text-secondary"
                                    }`}
                                >
                                    Mis Postulaciones
                                </Link>
                            </li>
                        )}
                    </ul>

                    <div className="d-flex flex-column flex-lg-row align-items-stretch align-items-lg-center gap-2 pt-2 pt-lg-0 border-top border-lg-0">
                        {store.user ? (
                            <>
                                <Link
                                    to="/profile"
                                    onClick={closeMenu}
                                    className="d-flex align-items-center gap-2 text-decoration-none px-2 py-1 rounded-3 bg-light border"
                                >
                                    <span className="worki-avatar">
                                        {store.user.avatar_url ? (
                                            <img src={store.user.avatar_url} alt={store.user.name} />
                                        ) : (
                                            userInitial
                                        )}
                                    </span>
                                    <div className="d-flex flex-column lh-sm pe-1">
                                        <span className="fw-semibold text-dark small">
                                            {store.user.name}
                                        </span>
                                        <span className="text-muted" style={{ fontSize: "0.72rem" }}>
                                            {store.user.role === "company" ? "Empresa · Perfil" : "Estudiante · Perfil"}
                                        </span>
                                    </div>
                                </Link>

                                <button
                                    onClick={handleLogout}
                                    className="btn btn-outline-danger btn-sm fw-semibold px-3 rounded-3"
                                >
                                    Salir
                                </button>
                            </>
                        ) : (
                            <>
                                <Link
                                    to="/signup"
                                    onClick={closeMenu}
                                    className="btn btn-worki btn-sm px-3 py-2"
                                >
                                    Publicar empleo gratis
                                </Link>
                                <Link
                                    to="/login"
                                    onClick={closeMenu}
                                    className="btn btn-outline-secondary btn-sm fw-semibold px-3 py-2 rounded-3"
                                >
                                    Ingresar
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
};
