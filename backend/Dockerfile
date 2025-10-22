# ==========================================
# ✅ BACKEND Dockerfile (Python + Playwright + FastAPI)
# ==========================================
FROM mcr.microsoft.com/playwright/python:v1.55.0-jammy

WORKDIR /app

COPY . /app

RUN pip install --upgrade pip
RUN pip install fastapi uvicorn beautifulsoup4 requests playwright
RUN playwright install --with-deps chromium

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
