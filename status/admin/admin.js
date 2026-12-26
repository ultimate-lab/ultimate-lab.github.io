
// ================================================
// ULTIMATE LAB
// ADMINISTRATION PANEL
// ================================================


// ------------------------------------------------
// CONFIGURATION
// ------------------------------------------------

const supabaseClient = window.ultimateSupabaseClient;
const UltimateID = window.UltimateID;

const ACTIVITY_REFRESH_INTERVAL = 60000;
const ACTIVITY_LIMIT = 100;


// ------------------------------------------------
// DOM ELEMENTS
// ------------------------------------------------

const loginSection =
    document.getElementById("login-section");

const dashboardSection =
    document.getElementById("dashboard-section");

const loginForm =
    document.getElementById("login-form");

const loginError =
    document.getElementById("login-error");

const notification =
    document.getElementById("notification");

const servicesContainer =
    document.getElementById("admin-services");

const incidentsContainer =
    document.getElementById("admin-incidents");

const incidentService =
    document.getElementById("incident-service");

const activityList =
    document.getElementById("activity-list");

const activityCount =
    document.getElementById("activity-count");

const activityType =
    document.getElementById("activity-type");

const activityFrom =
    document.getElementById("activity-from");

const activityTo =
    document.getElementById("activity-to");

const refreshActivityButton =
    document.getElementById("refresh-activity");


// ------------------------------------------------
// LABELS
// ------------------------------------------------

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


const activityLabels = {
    status_change: "Cambio de servicio",
    incident_created: "Incidencia creada",
    incident_updated: "Incidencia actualizada",
    incident_resolved: "Incidencia resuelta",
    incident_reopened: "Incidencia reabierta"
};


// ------------------------------------------------
// STATE
// ------------------------------------------------

let currentUser = null;
let currentProfile = null;

let activityRefreshTimer = null;

let activityRequestId = 0;

let notificationTimer = null;


// ------------------------------------------------
// INITIAL SETUP
// ------------------------------------------------

document.getElementById("year").textContent =
    new Date().getFullYear();


// ------------------------------------------------
// HELPERS
// ------------------------------------------------

function createElement(tag, className = "", text = undefined) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}


function formatDate(date) {

    if (!date) {
        return "Sin información";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Fecha desconocida";
    }

    return parsedDate.toLocaleString("es-ES", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}


function getLocalDateTimeStart(date) {

    return new Date(
        `${date}T00:00:00`
    ).toISOString();
}


function getLocalDateTimeEnd(date) {

    const nextDay = new Date(`${date}T00:00:00`);

    nextDay.setDate(nextDay.getDate() + 1);

    return nextDay.toISOString();
}


function showNotification(message, isError = false) {

    notification.textContent = message;

    notification.classList.toggle("error", isError);

    notification.hidden = false;

    window.clearTimeout(notificationTimer);

    notificationTimer = window.setTimeout(() => {
        notification.hidden = true;
    }, 5000);
}


function isAdmin() {
    return currentProfile?.role === "admin";
}


// ------------------------------------------------
// AUTHENTICATION
// ------------------------------------------------

function stopActivityRefresh() {

    if (activityRefreshTimer !== null) {

        window.clearInterval(activityRefreshTimer);

        activityRefreshTimer = null;
    }
}


function startActivityRefresh() {

    stopActivityRefresh();

    activityRefreshTimer = window.setInterval(() => {

        if (isAdmin() && !dashboardSection.hidden) {
            loadActivityLogs();
        }

    }, ACTIVITY_REFRESH_INTERVAL);
}


function showLogin() {

    currentUser = null;
    currentProfile = null;

    stopActivityRefresh();

    loginSection.hidden = false;

    dashboardSection.hidden = true;
}


async function showDashboard(user) {

    if (!user) {
        showLogin();
        return;
    }

    let profile;

    try {
        profile = await UltimateID.getProfile();
    } catch (error) {
        await supabaseClient.auth.signOut();
        showLogin();
        loginError.textContent = "No se pudo comprobar el perfil: " + error.message;
        return;
    }

    if (!profile || profile.role !== "admin") {
        await supabaseClient.auth.signOut();
        showLogin();
        loginError.textContent = "Esta cuenta no tiene permisos de administrador.";
        return;
    }

    // Evita cargar el dashboard dos veces cuando initialize y el evento de sesión coinciden.
    if (
        currentUser?.id === user.id &&
        !dashboardSection.hidden
    ) {
        currentProfile = profile;
        return;
    }

    currentUser = user;
    currentProfile = profile;

    loginSection.hidden = true;

    dashboardSection.hidden = false;

    document.getElementById("admin-email").textContent =
        user.email || "Administrador";


    startActivityRefresh();


    await Promise.all([
        loadServices(),
        loadIncidents(),
        loadActivityLogs()
    ]);
}


// ------------------------------------------------
// LOGIN FORM
// ------------------------------------------------

loginForm.addEventListener("submit", async event => {

    event.preventDefault();

    const email =
        document.getElementById("email").value.trim();

    const password =
        document.getElementById("password").value;

    const button =
        document.getElementById("login-button");


    button.disabled = true;

    button.textContent = "Iniciando sesión...";

    loginError.textContent = "";


    try {

        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email,
                password
            });


        if (error) {
            throw error;
        }


        await showDashboard(data.user);

        if (!isAdmin()) {
            throw new Error("Esta cuenta no tiene permisos de administrador.");
        }


    } catch (error) {

        loginError.textContent =
            error.message || "No se pudo iniciar sesión.";

    } finally {

        button.disabled = false;

        button.textContent = "Iniciar sesión";
    }

});


// ------------------------------------------------
// LOGOUT
// ------------------------------------------------

document.getElementById("logout-button")
    .addEventListener("click", async () => {

        const { error } =
            await supabaseClient.auth.signOut();


        if (error) {

            showNotification(error.message, true);

            return;
        }


        showLogin();

    });


// ------------------------------------------------
// AUTH STATE
// ------------------------------------------------

supabaseClient.auth.onAuthStateChange((event, session) => {

    if (event === "SIGNED_OUT") {

        showLogin();

        return;
    }


    if (event === "SIGNED_IN" && session?.user) {
        // La autorización real se consulta en profiles, nunca desde user_metadata.
        // No bloquear el callback de autenticación con operaciones asíncronas.
        void showDashboard(session.user);
    }

});


// ================================================
// SERVICES
// ================================================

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


    const placeholder = createElement(
        "option",
        "",
        "Selecciona un servicio"
    );

    placeholder.value = "";

    incidentService.appendChild(placeholder);


    data.forEach(service => {

        const card =
            createElement("article", "admin-service");


        const info = document.createElement("div");


        info.appendChild(
            createElement("h3", "", service.name)
        );


        info.appendChild(
            createElement(
                "p",
                "",
                service.description || ""
            )
        );


        const select = document.createElement("select");

        select.setAttribute(
            "aria-label",
            `Estado de ${service.name}`
        );


        Object.entries(statusLabels).forEach(([value, label]) => {

            const option = document.createElement("option");

            option.value = value;

            option.textContent = label;

            option.selected = service.status === value;

            select.appendChild(option);

        });


        const button = createElement(
            "button",
            "",
            "Guardar"
        );


        button.addEventListener("click", () => {

            updateService(
                service.id,
                select.value,
                button
            );

        });


        card.append(info, select, button);

        servicesContainer.appendChild(card);


        const option = document.createElement("option");

        option.value = service.id;

        option.textContent = service.name;

        incidentService.appendChild(option);

    });

}


// ------------------------------------------------
// UPDATE SERVICE
// ------------------------------------------------

async function updateService(id, status, button) {

    if (!isAdmin()) {
        return;
    }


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


    showNotification(
        "Estado del servicio actualizado correctamente."
    );


    await Promise.all([
        loadServices(),
        loadActivityLogs()
    ]);

}


// ================================================
// CREATE INCIDENT
// ================================================

document.getElementById("incident-form")
    .addEventListener("submit", async event => {

        event.preventDefault();

        if (!isAdmin()) {
            return;
        }


        const serviceId = incidentService.value;

        const title =
            document.getElementById("incident-title")
                .value.trim();

        const description =
            document.getElementById("incident-description")
                .value.trim();

        const status =
            document.getElementById("incident-status").value;


        if (!serviceId || !title) {

            showNotification(
                "Completa los campos obligatorios.",
                true
            );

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


        showNotification(
            "Incidencia publicada correctamente."
        );


        await Promise.all([
            loadIncidents(),
            loadActivityLogs()
        ]);

    });


// ================================================
// INCIDENT HISTORY
// ================================================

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
        .order("created_at", {
            ascending: false
        });


    if (error) {

        incidentsContainer.replaceChildren(
            createElement("p", "muted", error.message)
        );

        return;
    }


    incidentsContainer.replaceChildren();


    if (!data.length) {

        incidentsContainer.appendChild(
            createElement(
                "p",
                "muted",
                "Todavía no hay incidencias."
            )
        );

        return;
    }


    data.forEach(incident => {

        const card =
            createElement("article", "admin-incident");


        const top =
            createElement("div", "incident-top");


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


        const controls =
            createElement("div", "incident-controls");


        const select = document.createElement("select");

        select.setAttribute(
            "aria-label",
            "Estado de la incidencia"
        );


        Object.entries(incidentLabels).forEach(([value, label]) => {

            const option = document.createElement("option");

            option.value = value;

            option.textContent = label;

            option.selected = incident.status === value;

            select.appendChild(option);

        });


        const button = createElement(
            "button",
            "",
            "Actualizar"
        );


        button.addEventListener("click", () => {

            updateIncident(
                incident.id,
                select.value,
                button
            );

        });


        controls.append(select, button);

        card.append(top, controls);

        incidentsContainer.appendChild(card);

    });

}


// ------------------------------------------------
// UPDATE INCIDENT
// ------------------------------------------------

async function updateIncident(id, status, button) {

    if (!isAdmin()) {
        return;
    }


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


    showNotification(
        "Incidencia actualizada correctamente."
    );


    await Promise.all([
        loadIncidents(),
        loadActivityLogs()
    ]);

}


// ================================================
// ACTIVITY LOG
// ================================================

// ------------------------------------------------
// EVENT APPEARANCE
// ------------------------------------------------

function getActivityClass(type) {

    const classes = {
        status_change: "activity-status",
        incident_created: "activity-created",
        incident_updated: "activity-updated",
        incident_resolved: "activity-resolved",
        incident_reopened: "activity-reopened"
    };

    return classes[type] || "activity-unknown";
}


// ------------------------------------------------
// LOAD ACTIVITY LOGS
// ------------------------------------------------

async function loadActivityLogs() {

    if (!isAdmin()) {
        return;
    }


    const requestId = ++activityRequestId;


    activityList.replaceChildren(
        createElement("p", "muted", "Cargando historial...")
    );

    activityCount.textContent =
        "Cargando actividad...";


    let query = supabaseClient
        .from("activity_logs")
        .select(`
            id,
            event_type,
            title,
            description,
            service_id,
            incident_id,
            actor_id,
            metadata,
            created_at
        `)
        .order("created_at", {
            ascending: false
        })
        .limit(ACTIVITY_LIMIT);


    // FILTER: EVENT TYPE

    if (activityType.value !== "all") {

        query = query.eq(
            "event_type",
            activityType.value
        );

    }


    // FILTER: START DATE

    if (activityFrom.value) {

        query = query.gte(
            "created_at",
            getLocalDateTimeStart(activityFrom.value)
        );

    }


    // FILTER: END DATE

    if (activityTo.value) {

        query = query.lt(
            "created_at",
            getLocalDateTimeEnd(activityTo.value)
        );

    }


    const { data, error } = await query;


    // Ignorar respuestas antiguas si se han aplicado
    // nuevos filtros mientras se cargaba la consulta.

    if (requestId !== activityRequestId) {
        return;
    }


    if (!isAdmin()) {
        return;
    }


    if (error) {

        activityList.replaceChildren(
            createElement(
                "p",
                "muted",
                `No se pudo cargar el historial: ${error.message}`
            )
        );

        activityCount.textContent =
            "Error al cargar la actividad.";

        return;
    }


    activityList.replaceChildren();


    if (!data || data.length === 0) {

        activityList.appendChild(
            createElement(
                "p",
                "muted",
                "No hay eventos que coincidan con los filtros."
            )
        );

        activityCount.textContent =
            "0 eventos encontrados.";

        return;
    }


    activityCount.textContent =
        `${data.length} ${data.length === 1 ? "evento encontrado" : "eventos encontrados"}.`;


    data.forEach(activity => {

        activityList.appendChild(
            createActivityCard(activity)
        );

    });

}


// ------------------------------------------------
// CREATE ACTIVITY CARD
// ------------------------------------------------

function createActivityCard(activity) {

    const card = createElement(
        "article",
        `activity-item ${getActivityClass(activity.event_type)}`
    );


    // HEADER

    const header = createElement(
        "div",
        "activity-item-header"
    );


    const title = createElement(
        "h3",
        "activity-title",
        activity.title || "Evento del sistema"
    );


    const badge = createElement(
        "span",
        "activity-badge",
        activityLabels[activity.event_type] ||
            "Evento desconocido"
    );


    header.append(title, badge);


    // DESCRIPTION

    const description = createElement(
        "p",
        "activity-description",
        activity.description || "Sin descripción."
    );


    // SERVICE NAME

    const serviceName =
        activity.metadata?.service_name;


    let serviceElement = null;


    if (serviceName) {

        serviceElement = createElement(
            "p",
            "activity-service",
            `Servicio: ${serviceName}`
        );

    }


    // DATE

    const date = createElement(
        "time",
        "activity-date",
        formatDate(activity.created_at)
    );


    if (activity.created_at) {
        date.dateTime = activity.created_at;
    }


    // ACTOR

    const actor = createElement(
        "p",
        "activity-actor",
        activity.actor_id
            ? "Acción realizada por un usuario autenticado."
            : "Acción registrada sin usuario asociado."
    );


    // CONTENT

    card.appendChild(header);

    card.appendChild(description);

    if (serviceElement) {
        card.appendChild(serviceElement);
    }

    card.appendChild(date);

    card.appendChild(actor);


    return card;

}


// ------------------------------------------------
// ACTIVITY FILTERS
// ------------------------------------------------

activityType.addEventListener("change", () => {
    loadActivityLogs();
});


activityFrom.addEventListener("change", () => {

    if (
        activityFrom.value &&
        activityTo.value &&
        activityFrom.value > activityTo.value
    ) {

        showNotification(
            "La fecha inicial no puede ser posterior a la fecha final.",
            true
        );

        return;
    }

    loadActivityLogs();

});


activityTo.addEventListener("change", () => {

    if (
        activityFrom.value &&
        activityTo.value &&
        activityTo.value < activityFrom.value
    ) {

        showNotification(
            "La fecha final no puede ser anterior a la fecha inicial.",
            true
        );

        return;
    }

    loadActivityLogs();

});


// ------------------------------------------------
// MANUAL REFRESH
// ------------------------------------------------

refreshActivityButton.addEventListener("click", async () => {

    if (!isAdmin()) {
        return;
    }


    refreshActivityButton.disabled = true;

    refreshActivityButton.textContent = "Actualizando...";


    try {

        await loadActivityLogs();

    } finally {

        refreshActivityButton.disabled = false;

        refreshActivityButton.textContent = "Actualizar";

    }

});


// ================================================
// INITIAL SESSION
// ================================================

async function initialize() {

    const { data, error } =
        await supabaseClient.auth.getSession();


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
