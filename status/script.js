
const SUPABASE_URL = "https://mtjijogvmfhzvzmovzoo.supabase.co";
const SUPABASE_KEY = "sb_publishable_ntBMhqNcdaL4QiZJ44Eqig_AKHtZref";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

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

const overallText = document.getElementById("overall-text");
const overallStatus = document.getElementById("overall-status");
const servicesGrid = document.getElementById("services-grid");
const incidentsList = document.getElementById("incidents-list");
const serviceCount = document.getElementById("service-count");
const lastUpdate = document.getElementById("last-update");

function formatDate(date) {
    if (!date) return "Sin información";

    return new Date(date).toLocaleString("es-ES", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function renderServices(services) {
    servicesGrid.innerHTML = "";

    serviceCount.textContent =
        `${services.length} servicios`;

    services.forEach(service => {
        const card = document.createElement("article");
        card.className = "service-card";

        const status = statusLabels[service.status] || "Desconocido";

        card.innerHTML = `
            <div class="service-top">
                <h3></h3>
                <span class="status-badge ${service.status}">${status}</span>
            </div>

            <p></p>

            <div class="service-footer">
                <small>Última actualización</small>
                <small>${formatDate(service.updated_at)}</small>
            </div>
        `;

        card.querySelector("h3").textContent = service.name;
        card.querySelector(".service-card p").textContent =
            service.description || "";

        servicesGrid.appendChild(card);
    });

    const allOperational = services.every(
        service => service.status === "operational"
    );

    const hasOutage = services.some(
        service => service.status === "outage"
    );

    const hasDegraded = services.some(
        service => service.status === "degraded"
    );

    const hasMaintenance = services.some(
        service => service.status === "maintenance"
    );

    let message = "Todos los sistemas operativos";
    let color = "var(--green)";

    if (hasOutage) {
        message = "Hay servicios interrumpidos";
        color = "var(--red)";
    } else if (hasDegraded) {
        message = "Algunos servicios tienen problemas";
        color = "var(--yellow)";
    } else if (hasMaintenance) {
        message = "Hay servicios en mantenimiento";
        color = "var(--blue)";
    } else if (!allOperational) {
        message = "Estado parcialmente desconocido";
        color = "var(--yellow)";
    }

    overallText.textContent = message;
    overallStatus.querySelector(".status-dot").style.background = color;
}

function renderIncidents(incidents) {
    incidentsList.innerHTML = "";

    if (!incidents.length) {
        incidentsList.innerHTML = `
            <div class="empty-state">
                No hay incidencias registradas.
            </div>
        `;
        return;
    }

    incidents.forEach(incident => {
        const card = document.createElement("article");
        card.className = "incident-card";

        const serviceName = incident.services?.name || "Servicio";

        card.innerHTML = `
            <div class="incident-header">
                <h3></h3>
                <span class="status-badge">
                    ${incidentLabels[incident.status] || "Desconocido"}
                </span>
            </div>

            <p></p>

            <span class="incident-meta"></span>
        `;

        card.querySelector("h3").textContent =
            `${serviceName} — ${incident.title}`;

        card.querySelector("p").textContent =
            incident.description || "";

        card.querySelector(".incident-meta").textContent =
            `Creada: ${formatDate(incident.created_at)}`;

        incidentsList.appendChild(card);
    });
}

async function loadStatus() {
    overallText.textContent = "Consultando servicios...";

    try {
        const { data: services, error: servicesError } =
            await supabaseClient
                .from("services")
                .select("*")
                .order("name");

        if (servicesError) throw servicesError;

        const { data: incidents, error: incidentsError } =
            await supabaseClient
                .from("incidents")
                .select(`
                    *,
                    services (
                        name
                    )
                `)
                .order("created_at", { ascending: false });

        if (incidentsError) throw incidentsError;

        renderServices(services || []);
        renderIncidents(incidents || []);

        lastUpdate.textContent =
            new Date().toLocaleString("es-ES");

    } catch (error) {
        console.error("Error cargando el estado:", error);

        overallText.textContent = "No se pudo consultar el estado";

        servicesGrid.innerHTML = `
            <div class="empty-state">
                No ha sido posible cargar los servicios.
                Comprueba la conexión e inténtalo de nuevo.
            </div>
        `;

        incidentsList.innerHTML = `
            <div class="empty-state">
                No se pudo cargar el historial de incidencias.
            </div>
        `;
    }
}

document.getElementById("refresh-button")
    .addEventListener("click", loadStatus);

document.getElementById("year").textContent =
    new Date().getFullYear();

loadStatus();

setInterval(loadStatus, 60000);
