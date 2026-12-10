
/* =================================
   ULTIMATE LABS - JAVASCRIPT
================================= */

document.addEventListener("DOMContentLoaded", () => {

    // ELEMENTS
    const html = document.documentElement;

    const themeToggle = document.getElementById("themeToggle");
    const themeIcon = document.getElementById("themeIcon");

    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    const scrollProgress = document.getElementById("scrollProgress");
    const backToTop = document.getElementById("backToTop");

    const currentYear = document.getElementById("currentYear");
    const themeMeta = document.querySelector('meta[name="theme-color"]');


    // =================================
    // 1. THEME SYSTEM
    // =================================

    function applyTheme(theme) {

        html.setAttribute("data-theme", theme);

        themeIcon.textContent = theme === "dark" ? "☀" : "☾";

        themeToggle.setAttribute(
            "aria-label",
            theme === "dark" ? "Enable light mode" : "Enable dark mode"
        );

        if (themeMeta) {
            themeMeta.content = theme === "dark" ? "#111116" : "#ffffff";
        }
    }

    let savedTheme = null;

    try {
        savedTheme = localStorage.getItem("ultimate-theme");
    } catch (error) {
        console.warn("Theme storage unavailable.");
    }

    const preferredTheme = window.matchMedia(
        "(prefers-color-scheme: dark)"
    ).matches ? "dark" : "light";

    applyTheme(savedTheme || preferredTheme);

    themeToggle.addEventListener("click", () => {

        const currentTheme = html.getAttribute("data-theme");

        const newTheme = currentTheme === "dark" ? "light" : "dark";

        applyTheme(newTheme);

        try {
            localStorage.setItem("ultimate-theme", newTheme);
        } catch (error) {
            console.warn("Could not save theme.");
        }

    });


    // =================================
    // 2. MOBILE NAVIGATION
    // =================================

    function closeMenu() {

        navLinks.classList.remove("open");

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation menu");
    }

    menuToggle.addEventListener("click", () => {

        const isOpen = navLinks.classList.toggle("open");

        menuToggle.setAttribute("aria-expanded", String(isOpen));

        menuToggle.setAttribute(
            "aria-label",
            isOpen ? "Close navigation menu" : "Open navigation menu"
        );

    });

    navLinks.querySelectorAll("a").forEach(link => {

        link.addEventListener("click", closeMenu);

    });

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeMenu();
        }

    });

    document.addEventListener("click", event => {

        if (
            navLinks.classList.contains("open") &&
            !navLinks.contains(event.target) &&
            !menuToggle.contains(event.target)
        ) {
            closeMenu();
        }

    });


    // =================================
    // 3. SCROLL SYSTEM
    // =================================

    let scrollTicking = false;

    function updateScroll() {

        const scrollTop = window.scrollY;

        const scrollHeight =
            document.documentElement.scrollHeight -
            window.innerHeight;

        const progress = scrollHeight > 0
            ? (scrollTop / scrollHeight) * 100
            : 0;

        scrollProgress.style.width = `${progress}%`;

        if (scrollTop > 400) {
            backToTop.classList.add("visible");
        } else {
            backToTop.classList.remove("visible");
        }

        scrollTicking = false;
    }

    window.addEventListener("scroll", () => {

        if (!scrollTicking) {

            window.requestAnimationFrame(updateScroll);

            scrollTicking = true;
        }

    }, { passive: true });

    updateScroll();


    // =================================
    // 4. BACK TO TOP
    // =================================

    backToTop.addEventListener("click", () => {

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    });


    // =================================
    // 5. SCROLL REVEAL ANIMATIONS
    // =================================

    const revealElements = document.querySelectorAll(".reveal");

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if ("IntersectionObserver" in window && !reducedMotion) {

        const revealObserver = new IntersectionObserver(
            (entries, observer) => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        entry.target.classList.add("visible");

                        observer.unobserve(entry.target);

                    }

                });

            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -35px 0px"
            }
        );

        revealElements.forEach(element => {
            revealObserver.observe(element);
        });

    } else {

        revealElements.forEach(element => {
            element.classList.add("visible");
        });

    }


    // =================================
    // 6. IMAGE ERROR HANDLING
    // =================================

    const projectImages = document.querySelectorAll(".project-image img");

    projectImages.forEach(img => {

        img.addEventListener("error", () => {

            img.parentElement.classList.add("image-missing");

        });

    });


    // =================================
    // 7. AUTOMATIC FOOTER YEAR
    // =================================

    currentYear.textContent = new Date().getFullYear();


    // =================================
    // 8. HERO ENTRANCE
    // =================================

    if (!reducedMotion) {

        const hero = document.querySelector(".hero-content");

        if (hero) {

            requestAnimationFrame(() => {

                hero.classList.add("visible");

            });

        }

    } else {

        document.querySelector(".hero-content")
            ?.classList.add("visible");

    }


    // =================================
    // 9. INITIALIZATION
    // =================================

    console.log(
        "%cULTIMATE LABS.",
        "color: #7255e9; font-size: 24px; font-weight: 900;"
    );

    console.log(
        "%cIdeas into reality.",
        "color: gray; font-size: 13px;"
    );

    console.log("Website initialized successfully.");

});
