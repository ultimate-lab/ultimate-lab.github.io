/* =========================================
   ULTIMATE ID — CENTRAL AUTHENTICATION
========================================= */

(() => {
    "use strict";

    const SUPABASE_URL = "https://mtjijogvmfhzvzmovzoo.supabase.co";
    const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ntBMhqNcdaL4QiZJ44Eqig_AKHtZref";

    const supabaseLibrary = window.supabase;

    const client = supabaseLibrary?.createClient
        ? supabaseLibrary.createClient(
            SUPABASE_URL,
            SUPABASE_PUBLISHABLE_KEY,
            {
                auth: {
                    autoRefreshToken: true,
                    persistSession: true,
                    detectSessionInUrl: true
                }
            }
        )
        : null;

    function getClient() {
        if (!client) {
            throw new Error("No se ha podido cargar la conexión con Supabase. Recarga la página.");
        }

        return client;
    }

    const UltimateID = {
        async register(email, password) {
            return await getClient().auth.signUp({
                email: email.trim(),
                password,
                options: {
                    emailRedirectTo: window.location.origin + "/login/"
                }
            });
        },

        async loginWithGoogle() {
            return await getClient().auth.signInWithOAuth({
                provider: "google",
                options: {
                    redirectTo: window.location.origin + "/account/",
                    queryParams: {
                        access_type: "offline",
                        prompt: "select_account"
                    }
                }
            });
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