import React from "react";
import { Link } from "react-router-dom";

export const Footer = () => (
    <footer className="worki-footer pt-5 pb-4 mt-auto">
        <div className="container">
            <div className="row g-4 pb-4 border-bottom">
                <div className="col-lg-4">
                    <div className="d-flex align-items-center gap-2 mb-3">
                        <span className="worki-logo-mark" style={{ width: "30px", height: "30px", fontSize: "0.95rem" }}>
                            W
                        </span>
                        <span className="worki-brand-text fw-bold fs-5 text-dark">
                            Worki<span className="text-primary">.</span>
                        </span>
                    </div>
                    <p className="small text-muted mb-0" style={{ maxWidth: "300px", lineHeight: 1.65 }}>
                        Conectamos estudiantes y talento joven con empleos flexibles, pasantías y primeras oportunidades reales compatibles con sus estudios.
                    </p>
                </div>

                <div className="col-6 col-md-4 col-lg-3">
                    <h6 className="fw-bold text-dark small mb-3">Estudiantes</h6>
                    <ul className="list-unstyled d-flex flex-column gap-2 small mb-0">
                        <li><a href="/#vacantes">Explorar vacantes</a></li>
                        <li><a href="/#empresas">Empresas contratando</a></li>
                        <li><a href="/#explorar">Buscar por modalidad</a></li>
                        <li><Link to="/signup">Crear perfil estudiantil</Link></li>
                    </ul>
                </div>

                <div className="col-6 col-md-4 col-lg-3">
                    <h6 className="fw-bold text-dark small mb-3">Empresas</h6>
                    <ul className="list-unstyled d-flex flex-column gap-2 small mb-0">
                        <li><Link to="/signup">Publicar vacante gratis</Link></li>
                        <li><Link to="/login">Acceder al panel</Link></li>
                        <li><a href="/#para-empresas">Beneficios para empresas</a></li>
                    </ul>
                </div>

                <div className="col-md-4 col-lg-2">
                    <h6 className="fw-bold text-dark small mb-3">Acceso rápido</h6>
                    <ul className="list-unstyled d-flex flex-column gap-2 small mb-0">
                        <li><Link to="/">Inicio</Link></li>
                        <li><Link to="/login">Iniciar sesión</Link></li>
                        <li><Link to="/signup">Registrarse</Link></li>
                    </ul>
                </div>
            </div>

            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 pt-3 small text-muted">
                <span>© {new Date().getFullYear()} Worki. Todos los derechos reservados.</span>
                <span>Hecho para impulsar tu primera oportunidad laboral</span>
            </div>
        </div>
    </footer>
);
