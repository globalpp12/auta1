from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
import json
import os
from typing import Optional, Dict, Any
from scraper_mobile import parse_ads as parse_mobile
from scraper_klein import parse_ads as parse_klein

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_FILE = "last_seen.json"

def load_data() -> dict:
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {}
    return {}

def save_data(data: dict) -> None:
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

@app.get("/")
def root():
    return {"message": "✅ Monitor backend działa (mobile + klein)"}

@app.get("/check")
def check_link(
    source: str = Query(..., description="mobile | klein"),
    url: str = Query(..., description="Link do wyników wyszukiwania")
):
    """
    Sprawdza dany link i zwraca info o nowych ogłoszeniach dla zadanego źródła:
    - source=mobile  -> Mobile.de
    - source=klein   -> Kleinanzeigen.de

    Logika:
    - analizujemy pierwszą niesponsorowaną ofertę (po wcześniejszym filtrowaniu w scraperze),
    - porównujemy przebieg (mileage) i pierwszą rejestrację (first_registration),
    - jeśli któryś z tych parametrów się zmienił → new_count = 1
    """
    source = source.lower().strip()
    if source not in ("mobile", "klein"):
        return {"status": "error", "new_count": 0, "error": "Parametr 'source' musi być 'mobile' lub 'klein'."}

    data = load_data()
    key = f"{source}|{url}"
    last_seen_for_key: Optional[Dict[str, Any]] = data.get(key)

    try:
        if source == "mobile":
            ads = parse_mobile(url)
        else:
            ads = parse_klein(url)

        if not ads:
            return {"status": "error", "new_count": 0, "error": "Brak ofert (po filtrowaniu sponsorowanych)."}

        latest = ads[0]
        new_found = 0
        previous = last_seen_for_key  # może być None

        if previous:
            prev_reg = previous.get("first_registration")
            prev_km = previous.get("mileage")
            cur_reg = latest.get("first_registration")
            cur_km = latest.get("mileage")
            if (prev_reg != cur_reg) or (prev_km != cur_km):
                new_found = 1
        else:
            new_found = 0  # pierwsze uruchomienie nie liczymy jako zmiana

        # zapisz aktualny stan (tylko pierwszy element) pod kluczem (source|url)
        data[key] = {
            "title": latest.get("title"),
            "link": latest.get("link"),
            "first_registration": latest.get("first_registration"),
            "mileage": latest.get("mileage"),
        }
        save_data(data)

        response = {
            "status": "ok",
            "new_count": new_found,
            "latest": data[key],
            "source": source
        }
        if previous:
            response["previous"] = {
                "title": previous.get("title"),
                "link": previous.get("link"),
                "first_registration": previous.get("first_registration"),
                "mileage": previous.get("mileage"),
            }
        return response

    except Exception as e:
        return {"status": "error", "new_count": 0, "error": str(e), "source": source}
