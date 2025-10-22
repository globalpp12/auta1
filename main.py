from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
import logging
import json
import os
import time
from scraper_mobile import parse_ads as parse_mobile
from scraper_klein import parse_ads as parse_klein

app = FastAPI()

# 🔧 Zezwól na dostęp z frontendu (localhost:3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 📜 Logowanie
logging.basicConfig(level=logging.INFO, format="%(message)s")

DATA_FILE = "last_seen.json"

# ============================================================
# 🧹 FUNKCJA CZYSZCZENIA DANYCH STARSZYCH NIŻ X DNI
# ============================================================

def cleanup_old_data(file_path=DATA_FILE, days=3):
    """Usuwa wpisy starsze niż X dni z pliku JSON."""
    if not os.path.exists(file_path):
        return

    try:
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception:
        return

    cutoff = time.time() - days * 86400
    new_data = {
        k: v for k, v in data.items()
        if v.get("timestamp", time.time()) > cutoff
    }

    if len(new_data) != len(data):
        with open(file_path, "w", encoding="utf-8") as f:
            json.dump(new_data, f, indent=2, ensure_ascii=False)
        print(f"🧹 Usunięto {len(data) - len(new_data)} starych rekordów (> {days} dni).")


# ============================================================
# 📂 POMOCNICZE FUNKCJE ZAPISU I ODCZYTU
# ============================================================

def load_data():
    if not os.path.exists(DATA_FILE):
        return {}
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except json.JSONDecodeError:
        return {}

def save_data(data):
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


# ============================================================
# 🚀 ENDPOINT GŁÓWNY /CHECK
# ============================================================

@app.get("/check")
def check_link(
    source: str = Query(..., description="Źródło: mobile | klein"),
    url: str = Query(..., description="Link do strony z ogłoszeniami")
):
    """
    Główny endpoint sprawdzający nowe ogłoszenia.
    source = 'mobile' → Mobile.de
    source = 'klein'  → Kleinanzeigen
    """
    data = load_data()
    key = f"{source}:{url}"
    logging.info("--------------------------------------------------------")
    logging.info(f"🔍 Sprawdzanie ({source}): {url}")

    # Wybór odpowiedniego parsera
    try:
        if source == "mobile":
            latest = parse_mobile(url)
        elif source == "klein":
            latest = parse_klein(url)
        else:
            return {"status": "error", "message": f"Nieznane źródło: {source}"}
    except Exception as e:
        logging.error(f"❌ Błąd scrapera ({source}): {e}")
        return {"status": "error", "message": str(e)}

    # Brak wyników
    if not latest:
        return {"status": "no-results", "message": "Brak ogłoszeń", "source": source, "url": url}

    # Porównanie z poprzednimi danymi
    prev = data.get(key)
    new_count = 0

    if not prev:
        new_count = 1
    else:
        if (
            latest.get("title") != prev.get("title") or
            latest.get("mileage") != prev.get("mileage") or
            latest.get("first_registration") != prev.get("first_registration")
        ):
            new_count = 1

    # Zapis aktualnych danych z timestampem
    latest["timestamp"] = time.time()
    data[key] = latest
    save_data(data)

    if new_count > 0:
        logging.info(f"✅ Wykryto nowość w {source}: {latest.get('title')}")
    else:
        logging.info(f"⚪ Brak zmian w {source}")

    return {
        "status": "ok",
        "source": source,
        "new_count": new_count,
        "latest": latest
    }


# ============================================================
# 🌍 STRONA GŁÓWNA
# ============================================================

@app.get("/")
def root():
    cleanup_old_data()
    return {"message": "✅ Monitor działa poprawnie dla Mobile.de i Kleinanzeigen."}


# ============================================================
# 🚀 Uruchom czyszczenie danych przy starcie
# ============================================================

cleanup_old_data()
