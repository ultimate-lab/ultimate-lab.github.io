/* Ultimate Lab — shared account navigation */
document.addEventListener("DOMContentLoaded", async () => {
    const link = document.getElementById("nav-account-link");
    if (!link) return;

    const showSignedOut = () => {
        link.href = "/login/";
        link.textContent = "Iniciar sesión";
        link.setAttribute("aria-label", "Iniciar sesión con Ultimate ID");
    };

    showSignedOut();
    try {
        if (!window.UltimateID) return;
        const user = await window.UltimateID.getUser();
        if (user) {
            link.href = "/account/";
            link.textContent = "Mi cuenta";
            link.setAttribute("aria-label", "Abrir mi cuenta de Ultimate Lab");
        }
    } catch (error) {
        console.warn("No se pudo comprobar la sesión de Ultimate ID:", error);
    }
});
