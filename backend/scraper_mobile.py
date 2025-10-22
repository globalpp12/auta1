import requests
from bs4 import BeautifulSoup
import re
from typing import List, Dict

HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"}

def parse_ads(url: str) -> List[Dict]:
    """
    Parser Mobile.de
    - zwraca maksymalnie 5 ofert,
    - pomija oferty zawierające słowo "Sponsorowane" w tekście anchorów.
    Pola: title, first_registration, mileage, link
    """
    resp = requests.get(url, headers=HEADERS, timeout=30)
    resp.raise_for_status()
    html = resp.text
    soup = BeautifulSoup(html, "html.parser")

    ads: List[Dict] = []
    for a in soup.select('a[href*="/bli%C5%BCsze-dane.html?id="]'):
        text = a.get_text(strip=True)
        if not text:
            continue
        if "Sponsorowane" in text:
            continue

        m_reg = re.search(r"PR\s+(\d{2}/\d{4})", text)
        m_km = re.search(r"(\d{1,3}(?:[\s\u00A0]\d{3})*)\s*km", text)

        reg = m_reg.group(1) if m_reg else None
        km = None
        if m_km:
            km = m_km.group(1).replace("\u00A0", " ").strip()

        link = a.get("href")
        if link and not link.startswith("http"):
            link = "https://www.mobile.de" + link

        ads.append({
            "title": text,
            "first_registration": reg,
            "mileage": km,
            "link": link
        })

        if len(ads) >= 5:
            break

    return ads
