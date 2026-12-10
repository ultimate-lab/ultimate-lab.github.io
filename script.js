/* =========================================
   ULTIMATE LAB — MAIN JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // ELEMENTOS
    const themeToggle = document.getElementById("theme-toggle");
    const menuToggle = document.getElementById("menu-toggle");
    const navLinks = document.getElementById("nav-links");
    const scrollProgress = document.getElementById("scroll-progress");
    const backToTop = document.getElementById("back-to-top");
    const currentYear = document.getElementById("current-year");


    // =====================================
    // THEME SYSTEM
    // =====================================

    function applyTheme(theme) {

        document.documentElement.setAttribute("data-theme", theme);

        localStorage.setItem("ultimate-theme", theme);

        if (themeToggle) {
            themeToggle.textContent = theme === "dark" ? "☀" : "☾";

            themeToggle.setAttribute(
                "aria-label",
                theme === "dark"
                    ? "Activar modo claro"
                    : "Activar modo oscuro"
            );

            themeToggle.setAttribute(
                "title",
                theme === "dark"
                    ? "Activar modo claro"
                    : "Activar modo oscuro"
            );
        }
    }

    const savedTheme = localStorage.getItem("ultimate-theme");

    applyTheme(savedTheme || "dark");

    if (themeToggle) {
        themeToggle.addEventListener("click", () => {

            const currentTheme =
                document.documentElement.getAttribute("data-theme");

            const newTheme =
                currentTheme === "dark" ? "light" : "dark";

            applyTheme(newTheme);
        });
    }


    // =====================================
    // MOBILE MENU
    // =====================================

    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", () => {

            const isOpen = navLinks.classList.toggle("active");

            menuToggle.textContent = isOpen ? "✕" : "☰";

            menuToggle.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

            menuToggle.setAttribute(
                "aria-label",
                isOpen ? "Cerrar menú" : "Abrir menú"
            );
        });

        // CERRAR AL SELECCIONAR UNA SECCIÓN

        navLinks.querySelectorAll("a").forEach(link => {

            link.addEventListener("click", () => {

                navLinks.classList.remove("active");

                menuToggle.textContent = "☰";

                menuToggle.setAttribute("aria-expanded", "false");

                menuToggle.setAttribute("aria-label", "Abrir menú");
            });
        });

        // CERRAR CON ESCAPE

        document.addEventListener("keydown", event => {

            if (event.key === "Escape") {

                navLinks.classList.remove("active");

                menuToggle.textContent = "☰";

                menuToggle.setAttribute("aria-expanded", "false");

                menuToggle.setAttribute("aria-label", "Abrir menú");
            }
        });
    }


    // =====================================
    // SCROLL PROGRESS
    // =====================================

    function updateScrollProgress() {

        if (!scrollProgress) return;

        const scrollTop =
            window.scrollY;

        const documentHeight =
            document.documentElement.scrollHeight - window.innerHeight;

        const progress =
            documentHeight > 0
                ? (scrollTop / documentHeight) * 100
                : 0;

        scrollProgress.style.width = `${progress}%`;
    }


    // =====================================
    // BACK TO TOP
    // =====================================

    function updateBackToTop() {

        if (!backToTop) return;

        if (window.scrollY > 400) {

            backToTop.classList.add("visible");

        } else {

            backToTop.classList.remove("visible");
        }
    }

    if (backToTop) {

        backToTop.addEventListener("click", () => {

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        });
    }


    // =====================================
    // SCROLL EVENTS
    // =====================================

    window.addEventListener("scroll", () => {

        updateScrollProgress();

        updateBackToTop();

    }, { passive: true });

    updateScrollProgress();

    updateBackToTop();


    // =====================================
    // REVEAL ANIMATIONS
    // =====================================

    const revealElements =
        document.querySelectorAll(".reveal");

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(
            (entries, observer) => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        entry.target.classList.add("active");

                        observer.unobserve(entry.target);
                    }
                });

            },
            {
                threshold: 0.12
            }
        );

        revealElements.forEach(element => {

            observer.observe(element);
        });

    } else {

        revealElements.forEach(element => {

            element.classList.add("active");
        });
    }


    // =====================================
    // IMAGE ERROR HANDLING
    // =====================================

    document.querySelectorAll("img").forEach(img => {

        img.addEventListener("error", () => {

            img.style.display = "none";

        });
    });


    // =====================================
    // CURRENT YEAR
    // =====================================

    if (currentYear) {

        currentYear.textContent =
            new Date().getFullYear();
    }


    // =====================================
    // CONSOLE MESSAGE
    // =====================================

    console.log(
        "%cULTIMATE LAB",
        "color: #FF852E; font-size: 24px; font-weight: 900;"
    );

    console.log(
        "%cIdeas que se convierten en proyectos.",
        "color: #999; font-size: 12px;"
    );

});