import requests
from bs4 import BeautifulSoup
from typing import List, Dict

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"
}


def parse_ads(url: str) -> List[Dict]:
    """
    Parser dla Kleinanzeigen.de
    - pobiera stronę wyników wyszukiwania
    - zwraca maksymalnie 5 ofert niesponsorowanych
    - pomija <li> z klasą 'badge-topad is-topad'
    Zwracane pola: title, first_registration, mileage, link, ad_id
    """

    resp = requests.get(url, headers=HEADERS, timeout=30)
    resp.raise_for_status()
    soup = BeautifulSoup(resp.text, "html.parser")

    ads = []
    # Wybieramy tylko <li> ogłoszeń niebędących sponsorowanymi
    items = soup.select("li.ad-listitem.fully-clickable-card")

    for li in items:
        # pomijamy sponsorowane (badge-topad/is-topad)
        classes = li.get("class", [])
        if any("topad" in c for c in classes):
            continue

        article = li.find("article", class_="aditem")
        if not article:
            continue

        ad_id = article.get("data-adid")
        href = article.get("data-href")
        if not href:
            # fallback: poszukaj <a> z linkiem
            a_tag = article.find("a", href=True)
            if a_tag:
                href = a_tag["href"]
        if href and not href.startswith("http"):
            href = "https://www.kleinanzeigen.de" + href

        # tytuł
        title_tag = article.find("a", class_="ellipsis")
        title = title_tag.get_text(strip=True) if title_tag else "Brak tytułu"

        # przebieg i pierwsza rejestracja
        tags = article.select("span.simpletag")
        mileage = None
        first_registration = None
        for span in tags:
            txt = span.get_text(strip=True)
            if "km" in txt:
                mileage = txt.replace("\u00A0", " ")
            elif "EZ" in txt:
                first_registration = txt.replace("EZ", "").strip()

        ads.append({
            "ad_id": ad_id,
            "title": title,
            "first_registration": first_registration,
            "mileage": mileage,
            "link": href
        })

        if len(ads) >= 5:
            break

    return ads
