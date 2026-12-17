import React, { useEffect, useState } from "react";
import { Outlet } from "react-router-dom/dist";
import ScrollToTop from "../components/ScrollToTop";
import { Navbar } from "../components/Navbar";
import { Footer } from "../components/Footer";
import useGlobalReducer from "../hooks/useGlobalReducer.jsx";

// Base component that maintains the navbar and footer throughout the page and the scroll to top functionality.
export const Layout = () => {
    const { store, dispatch } = useGlobalReducer();
    // Solo bloqueamos brevemente si existe un token por validar y aún no hay usuario en memoria
    const [checkingAuth, setCheckingAuth] = useState(
        Boolean(sessionStorage.getItem("token")) && !store.user
    );

    useEffect(() => {
        const restoreSession = async () => {
            const token = sessionStorage.getItem("token");

            if (!token || store.user) {
                setCheckingAuth(false);
                return;
            }

            try {
                const response = await fetch(import.meta.env.VITE_BACKEND_URL + "/api/me", {
                    headers: {
                        "Authorization": `Bearer ${token}`
                    }
                });

                if (response.ok) {
                    const userData = await response.json();
                    dispatch({ type: "set_user", payload: userData });
                } else {
                    // Token vencido, inválido o usuario eliminado
                    sessionStorage.removeItem("token");
                    dispatch({ type: "set_user", payload: null });
                }
            } catch (error) {
                console.error("Error restaurando la sesión:", error);
            } finally {
                setCheckingAuth(false);
            }
        };

        restoreSession();
    }, []);

    return (
        <ScrollToTop>
            <div className="d-flex flex-column min-vh-100">
                <Navbar />
                <main className="flex-grow-1 pb-5">
                    {checkingAuth ? (
                        <div className="container mt-5 text-center py-5">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Cargando...</span>
                            </div>
                            <p className="mt-3 text-muted small">Restaurando tu sesión...</p>
                        </div>
                    ) : (
                        <Outlet />
                    )}
                </main>
                <Footer />
            </div>
        </ScrollToTop>
    );
};