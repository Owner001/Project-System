
const PYTHON_SERVER = "http://127.0.0.1:8765";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type !== "PAGE_SCAN") {
        return;
    }

    console.log("[PROJECT AUTOMATION] Recebendo dados da aba.");

    fetch(`${PYTHON_SERVER}/scan`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            tab_id: sender.tab?.id ?? null,
            page: message.data
        })
    })
    .then(async response => {
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || `HTTP ${response.status}`);
        }

        console.log("[PROJECT AUTOMATION] Python respondeu:", result);

        sendResponse({
            success: true,
            result
        });
    })
    .catch(error => {
        console.error("[PROJECT AUTOMATION] Falha:", error);

        sendResponse({
            success: false,
            error: error.message
        });
    });

    return true;
});
