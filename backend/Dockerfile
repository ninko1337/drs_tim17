# Backend: Flask + Socket.IO
FROM python:3.12-slim

# bez .pyc fajlova i bez baferovanja ispisa (logovi se odmah vide u "docker compose logs")
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Prvo samo requirements.txt: Docker kešira ovaj sloj, pa se paketi ne instaliraju
# ponovo svaki put kad se promeni kod, nego samo kad se promeni spisak paketa.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 5000

# Pri svakom pokretanju: prvo primeni migracije (napravi/ažuriraj tabele), pa pokreni server
CMD ["sh", "-c", "flask --app run db upgrade && python run.py"]
