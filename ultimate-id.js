/* =========================================
   ULTIMATE ID — CENTRAL AUTHENTICATION
========================================= */

(() => {
    "use strict";

    const SUPABASE_URL = "https://mtjijogvmfhzvzmovzoo.supabase.co";
    const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ntBMhqNcdaL4QiZJ44Eqig_AKHtZref";
    const GOOGLE_CLIENT_ID = "399825506372-okqjmghnuis4g0b7n8jfaingfghs8ovq.apps.googleusercontent.com";

    const supabaseLibrary = window.supabase;
    const client = supabaseLibrary?.createClient
        ? supabaseLibrary.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
            auth: {
                autoRefreshToken: true,
                persistSession: true,
                detectSessionInUrl: true
            }
        })
        : null;

    function getClient() {
        if (!client) {
            throw new Error("No se ha podido cargar la conexión con Supabase. Recarga la página.");
        }
        return client;
    }

    function loadGoogleIdentityServices() {
        if (window.google?.accounts?.id) return Promise.resolve();

        if (!window.ultimateGoogleScriptPromise) {
            window.ultimateGoogleScriptPromise = new Promise((resolve, reject) => {
                const script = document.createElement("script");
                script.src = "https://accounts.google.com/gsi/client";
                script.async = true;
                script.defer = true;
                script.onload = () => window.google?.accounts?.id
                    ? resolve()
                    : reject(new Error("Google Identity Services no se ha podido inicializar."));
                script.onerror = () => reject(new Error("No se pudo cargar el servicio de inicio de sesión de Google."));
                document.head.appendChild(script);
            });
        }
        return window.ultimateGoogleScriptPromise;
    }

    async function createGoogleNonce() {
        if (!window.crypto?.getRandomValues || !window.crypto?.subtle) {
            throw new Error("Este navegador no permite iniciar sesión de forma segura. Actualiza el navegador e inténtalo de nuevo.");
        }

        const randomBytes = window.crypto.getRandomValues(new Uint8Array(32));
        const nonce = btoa(String.fromCharCode(...randomBytes));
        const encodedNonce = new TextEncoder().encode(nonce);
        const hashBuffer = await window.crypto.subtle.digest("SHA-256", encodedNonce);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashedNonce = hashArray.map(byte => byte.toString(16).padStart(2, "0")).join("");
        return { nonce, hashedNonce };
    }

    const UltimateID = {
        async register(email, password) {
            return await getClient().auth.signUp({
                email: email.trim(),
                password,
                options: { emailRedirectTo: window.location.origin + "/login/" }
            });
        },

        async initializeGoogleButton(elementId, onError) {
            const container = document.getElementById(elementId);
            if (!container) throw new Error("No se ha encontrado el botón de Google.");

            try {
                await loadGoogleIdentityServices();
                const { nonce, hashedNonce } = await createGoogleNonce();

                window.google.accounts.id.initialize({
                    client_id: GOOGLE_CLIENT_ID,
                    nonce: hashedNonce,
                    auto_select: false,
                    callback: async (response) => {
                        try {
                            if (!response?.credential) {
                                throw new Error("Google no ha devuelto una credencial válida.");
                            }

                            const { data, error } = await getClient().auth.signInWithIdToken({
                                provider: "google",
                                token: response.credential,
                                nonce
                            });
                            if (error) throw error;
                            if (!data?.session) {
                                throw new Error("Google no ha podido crear una sesión. Inténtalo de nuevo.");
                            }
                            window.location.replace("/account/");
                        } catch (error) {
                            if (typeof onError === "function") {
                                onError(error.message || "No se pudo iniciar sesión con Google.", "error");
                            }
                        }
                    }
                });

                container.innerHTML = "";
                window.google.accounts.id.renderButton(container, {
                    type: "standard",
                    theme: "filled_black",
                    size: "large",
                    text: "continue_with",
                    shape: "pill",
                    logo_alignment: "left",
                    width: Math.min(Math.max(container.clientWidth - 14, 220), 400),
                    locale: "es"
                });
            } catch (error) {
                if (typeof onError === "function") {
                    onError(error.message || "No se pudo preparar el inicio de sesión con Google.", "error");
                }
                throw error;
            }
        },

        async login(email, password) {
            return await getClient().auth.signInWithPassword({
                email: email.trim(),
                password
            });
        },

        async logout() {
            return await getClient().auth.signOut();
        },

        async getUser() {
            const { data, error } = await getClient().auth.getUser();
            if (error) {
                if (error.name === "AuthSessionMissingError") return null;
                throw error;
            }
            return data.user || null;
        },

        async getSession() {
            const { data, error } = await getClient().auth.getSession();
            if (error) throw error;
            return data.session || null;
        },

        async getProfile() {
            const user = await this.getUser();
            if (!user) return null;

            const { data, error } = await getClient()
                .from("profiles")
                .select("id, email, role, created_at")
                .eq("id", user.id)
                .maybeSingle();
            if (error) throw error;
            return data || null;
        },

        async isAdmin() {
            const profile = await this.getProfile();
            return profile?.role === "admin";
        },

        async requireAuth() {
            const user = await this.getUser();
            if (!user) {
                window.location.replace("/login/");
                return null;
            }
            return user;
        },

        async requireAdmin() {
            const profile = await this.getProfile();
            if (!profile) {
                window.location.replace("/login/");
                return null;
            }
            if (profile.role !== "admin") {
                window.location.replace("/account/");
                return null;
            }
            return profile;
        }
    };

    window.UltimateID = UltimateID;
    window.ultimateSupabaseClient = client;
})();