
(() => {
    const TARGET = "/gap/ui/self-study";

    let lastSnapshot = "";
    let timer;

    function isTarget() {
        return location.hostname === "learn.better.efekta.com"
            && location.pathname.replace(/\/$/, "") === TARGET;
    }

    function getElementInfo(el) {
        return {
            tag: el.tagName,
            text: (el.innerText || "").trim().slice(0, 500),
            className: typeof el.className === "string"
                ? el.className
                : "",
            aria: el.getAttribute("aria-label"),
            role: el.getAttribute("role"),
            title: el.getAttribute("title"),
            dataState: el.getAttribute("data-state"),
            disabled: el.disabled ?? false,
            html: el.outerHTML.slice(0, 2500)
        };
    }

    function collectLessons() {
        return [...document.querySelectorAll("h1,h2,h3,h4")]
            .filter(el => {
                const text = (el.innerText || "").trim();
                return text.length > 3 && !text.startsWith("Nível");
            })
            .map((heading, index) => {
                let parent = heading.parentElement;
                const ancestors = [];

                for (let i = 0; i < 5 && parent; i++) {
                    ancestors.push(getElementInfo(parent));
                    parent = parent.parentElement;
                }

                return {
                    index,
                    name: heading.innerText.trim(),
                    heading: getElementInfo(heading),
                    ancestors
                };
            });
    }

    function collectVisualIndicators() {
        return [...document.querySelectorAll(
            "svg, [aria-label], [data-state], [role='progressbar']"
        )]
        .filter(el => {
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
        })
        .map(el => ({
            ...getElementInfo(el),
            svg: el.tagName === "svg"
                ? el.outerHTML.slice(0, 3000)
                : null
        }));
    }

    function collect() {
        return {
            url: location.href,
            title: document.title,
            text: document.body?.innerText || "",
            lessons: collectLessons(),
            indicators: collectVisualIndicators(),
            buttons: [...document.querySelectorAll(
                "button, a, [role='button']"
            )].map(getElementInfo),
            timestamp: new Date().toISOString()
        };
    }

    function scan() {
        if (!isTarget()) return;

        const data = collect();

        if (!data.title || data.lessons.length === 0) {
            console.log("[SCANNER] Página ainda carregando.");
            return;
        }

        const snapshot = JSON.stringify(data);

        if (snapshot === lastSnapshot) return;

        lastSnapshot = snapshot;

        chrome.runtime.sendMessage({
            type: "PAGE_SCAN",
            data
        }, response => {
            if (chrome.runtime.lastError) {
                console.error(chrome.runtime.lastError.message);
                return;
            }

            console.log(
                "[SCANNER] Análise enviada:",
                response
            );
        });
    }

    function schedule() {
        clearTimeout(timer);
        timer = setTimeout(scan, 1200);
    }

    new MutationObserver(schedule).observe(
        document.documentElement,
        {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: [
                "class",
                "aria-label",
                "data-state",
                "aria-checked"
            ]
        }
    );

    console.log("[PROJECT AUTOMATION] Detector visual ativo.");

    scan();
})();
