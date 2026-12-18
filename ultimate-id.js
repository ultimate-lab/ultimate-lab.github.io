
const SUPABASE_URL = "https://mtjijogvmfhzvzmovzoo.supabase.co";
const SUPABASE_KEY = "sb_publishable_ntBMhqNcdaL4QiZJ44Eqig_AKHtZref";

// Inicializar Supabase
const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Ultimate ID
const UltimateID = {

    // Registrar usuario
    async register(email, password) {
        return await supabaseClient.auth.signUp({
            email,
            password
        });
    },

    // Iniciar sesión
    async login(email, password) {
        return await supabaseClient.auth.signInWithPassword({
            email,
            password
        });
    },

    // Cerrar sesión
    async logout() {
        return await supabaseClient.auth.signOut();
    },

    // Obtener usuario actual
    async getUser() {
        const { data, error } = await supabaseClient.auth.getUser();

        if (error) return null;

        return data.user;
    },

    // Obtener sesión
    async getSession() {
        const { data, error } = await supabaseClient.auth.getSession();

        if (error) return null;

        return data.session;
    },

    // Obtener perfil y rol
    async getProfile() {
        const user = await this.getUser();

        if (!user) return null;

        const { data, error } = await supabaseClient
            .from("profiles")
            .select("id, email, role, created_at")
            .eq("id", user.id)
            .single();

        if (error) {
            console.error("Error obteniendo perfil:", error);
            return null;
        }

        return data;
    },

    // Comprobar si es administrador
    async isAdmin() {
        const profile = await this.getProfile();

        return profile?.role === "admin";
    },

    // Proteger páginas que requieren sesión
    async requireAuth() {
        const user = await this.getUser();

        if (!user) {
            window.location.href = "/login/";
            return null;
        }

        return user;
    },

    // Proteger páginas exclusivas de administradores
    async requireAdmin() {
        const profile = await this.getProfile();

        if (!profile) {
            window.location.href = "/login/";
            return null;
        }

        if (profile.role !== "admin") {
            window.location.href = "/account/";
            return null;
        }

        return profile;
    }
};

// Hacerlo accesible desde otras páginas
window.UltimateID = UltimateID;
window.supabaseClient = supabaseClient;
