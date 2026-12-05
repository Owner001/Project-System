
import json
from datetime import datetime
from pathlib import Path

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


BASE_DIR = Path(__file__).parent
LOG_DIR = BASE_DIR / "logs"

LOG_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="PROJECT AUTOMATION", version="1.1.0")

# Permitir comunicação com a extensão local do Brave.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

latest_scan = None


class ScanRequest(BaseModel):
    tab_id: int | None = None
    page: dict = Field(default_factory=dict)


@app.get("/")
async def home():
    return {
        "system": "PROJECT AUTOMATION",
        "status": "online",
        "version": "1.1.0"
    }


@app.get("/health")
async def health():
    return {
        "server": "online",
        "receiving": True
    }


@app.post("/scan")
async def receive_scan(data: ScanRequest):
    global latest_scan

    page = data.page
    url = page.get("url", "")

    if (
        not url.startswith("https://learn.better.efekta.com/")
        or "/gap/ui/self-study" not in url
    ):
        raise HTTPException(403, "Página fora da área autorizada")

    latest_scan = {
        "tab_id": data.tab_id,
        "received_at": datetime.now().isoformat(),
        "page": page
    }

    output = LOG_DIR / "self_study_analysis.json"

    output.write_text(
        json.dumps(latest_scan, ensure_ascii=False, indent=4),
        encoding="utf-8"
    )

    print("\n====================================")
    print(" PROJECT AUTOMATION - SCAN RECEBIDO")
    print("====================================")
    print("URL:", url)
    print("Título:", page.get("title"))
    print("Seções:", len(page.get("headings", [])))
    print("Botões:", len(page.get("buttons", [])))
    print("Imagens:", len(page.get("images", [])))
    print("Arquivo:", output)

    return {
        "success": True,
        "message": "Análise recebida",
        "elements": len(page.get("buttons", []))
    }


@app.get("/status")
async def status():
    return {
        "connected": latest_scan is not None,
        "latest_scan": latest_scan
    }


if __name__ == "__main__":
    print("PROJECT AUTOMATION - SERVER")
    print("Servidor: http://127.0.0.1:8765")
    print("Aguardando extensão Brave...")

    uvicorn.run(
        app,
        host="127.0.0.1",
        port=8765
    )
