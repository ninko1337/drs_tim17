# DRS projekat: platforma za planinarske staze


Distribuirani računarski sistemi 2026/2027

## Tim 17
- Mateja Živković
- Stefan Vujović
- Ninko Cvetojević
- Vanja Jovanov

## Pokretanje za razvoj

### 1. Baza i Redis (Docker)
```
docker compose up -d
```
Proveri sa `docker ps` da rade `db` i `redis`.

### 2. Backend
```
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Mac / Linux
python -m pip install -r requirements.txt   # ne samo "pip", da paketi odu u venv
copy .env.example .env         # Windows (Mac/Linux: cp .env.example .env)
python run.py
```
Provera: http://localhost:5000/api/health treba da vrati `{"status": "ok"}`.

### Tabele i test podaci (prvi put, i posle svakog pull-a sa novom migracijom)
```
flask --app run db upgrade
python seed.py
```
`python seed.py --reset` briše sve podatke i ponovo puni bazu.

| Nalog | Lozinka | Uloga |
|---|---|---|
| admin@drs.com | Admin123! | ADMIN |
| pera@drs.com, mika@drs.com | Lozinka123! | PLANINAR |
| jovana@drs.com, marko@drs.com | Lozinka123! | AUTOR |

### 3. Frontend
```
cd frontend
npm install
npm run dev
```
Otvori http://localhost:5173

## Ko radi šta u backendu
| Fajl | Ko |
|---|---|
| `routes/auth.py` | Ninko (registracija), Mateja (login, logout, blokada) |
| `routes/users.py` | Ninko (profil, profilna slika) |
| `routes/role_requests.py` | Stefan (zahtev za ulogu autora) |
| `routes/admin.py` | Stefan (admin panel) |
| `routes/trails.py` | Vanja (staze) |
| `routes/interactions.py` | Mateja (ocene, omiljene), Ninko (komentari) |
| `services/` | Stefan (slanje emaila u zasebnom procesu) |

## Pravila
- Ništa direktno na `main`, sve preko pull requesta.
- Modele u `app/models/` menjamo samo uz dogovor u grupi.
- `.env` se nikad ne pushuje, samo `.env.example`.

## Prijava i trajanje sesije

Pristupni JWT važi jedan sat. To omogućava rad tokom jedne sesije bez čestih
prijava, uz ograničeno vreme važenja izgubljenog tokena. Pri odjavi Redis
čuva njegov identifikator (jti) na crnoj listi do prvobitnog isteka tokena.
Posle tri pogrešne prijave u 15 minuta blokada za demonstraciju na KT1
podrazumevano traje 60 sekundi. Za punih 15 minuta postaviti
`LOGIN_BLOCK_SECONDS=900` u backend/.env i ponovo pokrenuti backend.
Promena važi za nove blokade.
Backend proverava ulogu u bazi da bi odobrena promena važila i pre isteka tokena.


## Brisanje korisnika

Brisanjem korisnika njegove staze ostaju na platformi bez autora
(`author_id = NULL`). Briše se samo njegov nalog, njegove ocene, komentari,
omiljene staze i zahtevi za ulogu. Admin ne može da obriše sopstveni nalog.
Stazu bez autora može da obriše admin.

## Email

Email se šalje iz zasebnog procesa (`multiprocessing`), pa HTTP odgovor ne
čeka slanje. Podaci za SMTP su u `backend/.env` (`MAIL_HOST`, `MAIL_PORT`,
`MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM`), a primer je u `.env.example`.