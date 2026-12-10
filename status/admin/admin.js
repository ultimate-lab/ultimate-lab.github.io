
const SUPABASE_URL = "https://mtjijogvmfhzvzmovzoo.supabase.co";
const SUPABASE_KEY = "sb_publishable_ntBMhqNcdaL4QiZJ44Eqig_AKHtZref";

// UID autorizado para administrar Ultimate Lab Status.
const ADMIN_UID = "1d652e99-9018-47c0-aadf-f3899cd45b3f";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const loginSection = document.getElementById("login-section");
const dashboardSection = document.getElementById("dashboard-section");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const notification = document.getElementById("notification");

const servicesContainer = document.getElementById("admin-services");
const incidentsContainer = document.getElementById("admin-incidents");
const incidentService = document.getElementById("incident-service");

const statusLabels = {
    operational: "Operativo",
    degraded: "Degradado",
    outage: "Interrupción",
    maintenance: "Mantenimiento"
};

const incidentLabels = {
    investigating: "Investigando",
    identified: "Problema identificado",
    monitoring: "Supervisando",
    resolved: "Resuelto"
};

let currentUser = null;

document.getElementById("year").textContent =
    new Date().getFullYear();

function showNotification(message, isError = false) {
    notification.textContent = message;
    notification.classList.toggle("error", isError);
    notification.hidden = false;

    window.clearTimeout(showNotification.timeout);

    showNotification.timeout = window.setTimeout(() => {
        notification.hidden = true;
    }, 5000);
}

function formatDate(date) {
    if (!date) return "Sin información";

    return new Date(date).toLocaleString("es-ES", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

function showLogin() {
    currentUser = null;

    loginSection.hidden = false;
    dashboardSection.hidden = true;
}

async function showDashboard(user) {
    if (!user || user.id !== ADMIN_UID) {
        await supabaseClient.auth.signOut();
        showLogin();
        loginError.textContent = "No tienes permisos de administrador.";
        return;
    }

    currentUser = user;

    loginSection.hidden = true;
    dashboardSection.hidden = false;

    document.getElementById("admin-email").textContent =
        user.email || "Administrador";

    await loadServices();
    await loadIncidents();
}

loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const button = document.getElementById("login-button");

    button.disabled = true;
    button.textContent = "Iniciando sesión...";
    loginError.textContent = "";

    try {
        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

        if (error) throw error;

        if (data.user.id !== ADMIN_UID) {
            await supabaseClient.auth.signOut();
            throw new Error("Esta cuenta no tiene permisos de administrador.");
        }

        await showDashboard(data.user);

    } catch (error) {
        loginError.textContent = error.message;
    } finally {
        button.disabled = false;
        button.textContent = "Iniciar sesión";
    }
});

document.getElementById("logout-button")
    .addEventListener("click", async () => {
        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            showNotification(error.message, true);
            return;
        }

        showLogin();
    });

supabaseClient.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
        showLogin();
    }

    if (event === "SIGNED_IN" && session?.user) {
        if (session.user.id === ADMIN_UID) {
            currentUser = session.user;
            loginSection.hidden = true;
            dashboardSection.hidden = false;

            document.getElementById("admin-email").textContent =
                session.user.email || "Administrador";

            loadServices();
            loadIncidents();
        } else {
            supabaseClient.auth.signOut();
            showLogin();
        }
    }
});

// --------------------------------------------------
// SERVICES
// --------------------------------------------------

async function loadServices() {
    servicesContainer.replaceChildren(
        createElement("p", "muted", "Cargando servicios...")
    );

    const { data, error } = await supabaseClient
        .from("services")
        .select("*")
        .order("name");

    if (error) {
        servicesContainer.replaceChildren(
            createElement("p", "muted", error.message)
        );
        return;
    }

    servicesContainer.replaceChildren();

    incidentService.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Selecciona un servicio";
    incidentService.appendChild(placeholder);

    data.forEach(service => {
        const card = createElement("article", "admin-service");

        const info = document.createElement("div");

        info.appendChild(
            createElement("h3", "", service.name)
        );

        info.appendChild(
            createElement("p", "", service.description || "")
        );

        const select = document.createElement("select");
        select.setAttribute("aria-label", `Estado de ${service.name}`);

        Object.entries(statusLabels).forEach(([value, label]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            option.selected = service.status === value;
            select.appendChild(option);
        });

        const button = createElement("button", "", "Guardar");

        button.addEventListener("click", () => {
            updateService(service.id, select.value, button);
        });

        card.append(info, select, button);
        servicesContainer.appendChild(card);

        const option = document.createElement("option");
        option.value = service.id;
        option.textContent = service.name;
        incidentService.appendChild(option);
    });
}

async function updateService(id, status, button) {
    if (!currentUser || currentUser.id !== ADMIN_UID) return;

    button.disabled = true;
    button.textContent = "Guardando...";

    const { error } = await supabaseClient
        .from("services")
        .update({
            status,
            updated_at: new Date().toISOString()
        })
        .eq("id", id);

    button.disabled = false;
    button.textContent = "Guardar";

    if (error) {
        showNotification(error.message, true);
        return;
    }

    showNotification("Estado del servicio actualizado correctamente.");
    await loadServices();
}

// --------------------------------------------------
// CREATE INCIDENT
// --------------------------------------------------

document.getElementById("incident-form")
    .addEventListener("submit", async event => {
        event.preventDefault();

        if (!currentUser || currentUser.id !== ADMIN_UID) return;

        const serviceId = incidentService.value;
        const title = document.getElementById("incident-title").value.trim();
        const description =
            document.getElementById("incident-description").value.trim();

        const status = document.getElementById("incident-status").value;

        if (!serviceId || !title) {
            showNotification("Completa los campos obligatorios.", true);
            return;
        }

        const button = event.currentTarget.querySelector(
            'button[type="submit"]'
        );

        button.disabled = true;
        button.textContent = "Publicando...";

        const { error } = await supabaseClient
            .from("incidents")
            .insert({
                service_id: serviceId,
                title,
                description,
                status
            });

        button.disabled = false;
        button.textContent = "Publicar incidencia";

        if (error) {
            showNotification(error.message, true);
            return;
        }

        event.currentTarget.reset();

        showNotification("Incidencia publicada correctamente.");
        await loadIncidents();
    });

// --------------------------------------------------
// INCIDENT HISTORY
// --------------------------------------------------

async function loadIncidents() {
    incidentsContainer.replaceChildren(
        createElement("p", "muted", "Cargando incidencias...")
    );

    const { data, error } = await supabaseClient
        .from("incidents")
        .select(`
            *,
            services (
                name
            )
        `)
        .order("created_at", { ascending: false });

    if (error) {
        incidentsContainer.replaceChildren(
            createElement("p", "muted", error.message)
        );
        return;
    }

    incidentsContainer.replaceChildren();

    if (!data.length) {
        incidentsContainer.appendChild(
            createElement("p", "muted", "Todavía no hay incidencias.")
        );
        return;
    }

    data.forEach(incident => {
        const card = createElement("article", "admin-incident");

        const top = createElement("div", "incident-top");

        const info = document.createElement("div");

        info.appendChild(
            createElement(
                "h3",
                "",
                `${incident.services?.name || "Servicio"} — ${incident.title}`
            )
        );

        info.appendChild(
            createElement(
                "p",
                "",
                incident.description || "Sin descripción."
            )
        );

        info.appendChild(
            createElement(
                "p",
                "",
                `Creada: ${formatDate(incident.created_at)}`
            )
        );

        const status = createElement(
            "span",
            "muted",
            incidentLabels[incident.status] || "Desconocido"
        );

        top.append(info, status);

        const controls = createElement("div", "incident-controls");

        const select = document.createElement("select");
        select.setAttribute("aria-label", "Estado de la incidencia");

        Object.entries(incidentLabels).forEach(([value, label]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            option.selected = incident.status === value;
            select.appendChild(option);
        });

        const button = createElement("button", "", "Actualizar");

        button.addEventListener("click", () => {
            updateIncident(incident.id, select.value, button);
        });

        controls.append(select, button);
        card.append(top, controls);

        incidentsContainer.appendChild(card);
    });
}

async function updateIncident(id, status, button) {
    if (!currentUser || currentUser.id !== ADMIN_UID) return;

    button.disabled = true;
    button.textContent = "Guardando...";

    const updateData = {
        status,
        updated_at: new Date().toISOString(),
        resolved_at: status === "resolved"
            ? new Date().toISOString()
            : null
    };

    const { error } = await supabaseClient
        .from("incidents")
        .update(updateData)
        .eq("id", id);

    button.disabled = false;
    button.textContent = "Actualizar";

    if (error) {
        showNotification(error.message, true);
        return;
    }

    showNotification("Incidencia actualizada correctamente.");
    await loadIncidents();
}

// --------------------------------------------------
// INITIAL SESSION
// --------------------------------------------------

async function initialize() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        showLogin();
        loginError.textContent = error.message;
        return;
    }

    if (data.session?.user) {
        await showDashboard(data.session.user);
    } else {
        showLogin();
    }
}

initialize();
