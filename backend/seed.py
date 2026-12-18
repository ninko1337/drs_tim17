"""Puni praznu bazu test podacima.

Pokretanje (iz backend foldera, sa aktivnim venv-om, Docker mora da radi):
    python seed.py

Ako baza već ima korisnike, ne radi ništa.
Da kreneš od nule:  python seed.py --reset   (BRIŠE SVE podatke iz tabela)
"""
import sys
from datetime import date

from app import create_app
from app.extensions import db
from app.models import Comment, Favorite, Rating, RoleRequest, Trail, TrailStep, User
from app.utils.security import hash_password

ADMIN_PASSWORD = "Admin123!"
USER_PASSWORD = "Lozinka123!"


def make_user(first, last, email, role, password=USER_PASSWORD):
    return User(
        first_name=first,
        last_name=last,
        email=email,
        password_hash=hash_password(password),
        date_of_birth=date(2002, 5, 14),
        gender="muški",
        country="Srbija",
        street="Bulevar oslobođenja",
        street_number="10",
        role=role,
    )


def make_trail(author, steps, **fields):
    trail = Trail(author=author, **fields)
    for i, text in enumerate(steps, start=1):
        trail.steps.append(TrailStep(order_index=i, description=text))
    return trail


def reset():
    # Redosled je bitan: prvo tabele koje pokazuju na druge
    for model in (Comment, Favorite, Rating, TrailStep, Trail, RoleRequest, User):
        db.session.query(model).delete()
    db.session.commit()
    print("Sve tabele su ispražnjene.")


def seed():
    if User.query.first() is not None:
        print("Baza već ima korisnike, seed preskočen. (python seed.py --reset za brisanje)")
        return

    admin = make_user("Admin", "Admin", "admin@drs.com", User.ROLE_ADMIN, ADMIN_PASSWORD)
    pera = make_user("Pera", "Perić", "pera@drs.com", User.ROLE_PLANINAR)
    mika = make_user("Mika", "Mikić", "mika@drs.com", User.ROLE_PLANINAR)
    jovana = make_user("Jovana", "Jovanović", "jovana@drs.com", User.ROLE_AUTOR)
    marko = make_user("Marko", "Marković", "marko@drs.com", User.ROLE_AUTOR)
    db.session.add_all([admin, pera, mika, jovana, marko])

    # Mika je već poslao zahtev da postane autor (da admin panel ima šta da prikaže)
    db.session.add(RoleRequest(user=mika))

    # Koordinate vrhova su približne
    midzor = make_trail(
        jovana,
        ["Polazak sa Babinog zuba stazom ka grebenu.",
         "Grebenom do sedla ispod Midžora.",
         "Završni uspon do vrha Midžor (2169 m)."],
        name="Stara planina - uspon na Midžor sa Babinog zuba",
        mountain_range="Stara planina", trail_type="uspon na vrh",
        length_km=14.5, elevation_gain_m=750, highest_point_m=2169,
        peak_lat=43.396, peak_lon=22.678,
        recommended_season="jun - septembar", recommended_start_time="rano ujutru",
        estimated_duration_min=360, difficulty=Trail.DIFFICULTY_ZAHTEVNA,
        recommended_group_size=4, equipment="Planinarske cipele, vetrovka, 2 l vode, štapovi",
        is_marked=True, has_water_source=False, has_mountain_hut=True,
        kid_friendly=False, pets_allowed=True,
    )
    pancicev = make_trail(
        jovana,
        ["Od centra Kopaonika ka Suvom rudištu.",
         "Šumskim putem do Pančićevog vrha."],
        name="Kopaonik - Pančićev vrh",
        mountain_range="Kopaonik", trail_type="jednosmerna",
        length_km=8.0, elevation_gain_m=400, highest_point_m=2017,
        peak_lat=43.273, peak_lon=20.824,
        recommended_season="maj - oktobar", recommended_start_time="pre podne",
        estimated_duration_min=180, difficulty=Trail.DIFFICULTY_SREDNJA,
        recommended_group_size=6, equipment="Patike za planinu, jakna",
        is_marked=True, has_water_source=True, has_mountain_hut=False,
        kid_friendly=True, pets_allowed=True,
    )
    tornik = make_trail(
        marko,
        ["Od Ribničkog jezera ka Torniku.",
         "Uspon livadama do vrha.",
         "Povratak istim putem do jezera."],
        name="Zlatibor - kružna staza do Tornika",
        mountain_range="Zlatibor", trail_type="kružna",
        length_km=12.0, elevation_gain_m=450, highest_point_m=1496,
        peak_lat=43.656, peak_lon=19.669,
        recommended_season="cele godine", recommended_start_time="ujutru",
        estimated_duration_min=240, difficulty=Trail.DIFFICULTY_LAKA,
        recommended_group_size=8, equipment="Udobna obuća, voda",
        is_marked=True, has_water_source=True, has_mountain_hut=False,
        kid_friendly=True, pets_allowed=True,
    )
    banjska = make_trail(
        marko,
        ["Od Mitrovca šumskom stazom.",
         "Do vidikovca Banjska stena iznad kanjona Drine."],
        name="Tara - vidikovac Banjska stena",
        mountain_range="Tara", trail_type="staza do vidikovca",
        length_km=6.5, elevation_gain_m=200, highest_point_m=1065,
        peak_lat=43.962, peak_lon=19.394,
        recommended_season="april - novembar", recommended_start_time="popodne, zbog zalaska sunca",
        estimated_duration_min=150, difficulty=Trail.DIFFICULTY_LAKA,
        recommended_group_size=10, equipment="Patike, foto aparat",
        is_marked=True, has_water_source=False, has_mountain_hut=False,
        kid_friendly=True, pets_allowed=False,
    )
    db.session.add_all([midzor, pancicev, tornik, banjska])

    # Malo interakcija da stranice ne budu prazne
    db.session.add_all([
        Rating(user=pera, trail=midzor, value=5),
        Rating(user=mika, trail=midzor, value=4),
        Rating(user=pera, trail=tornik, value=4),
        Favorite(user=pera, trail=midzor),
        Comment(user=pera, trail=midzor, title="Odlična tura",
                text="Pogled sa vrha je neverovatan, krenite rano zbog vetra."),
    ])

    db.session.commit()
    print("Seed gotov: 5 korisnika, 4 staze, ocene, omiljena i komentar.")
    print(f"  admin@drs.com / {ADMIN_PASSWORD}")
    print(f"  pera@drs.com, mika@drs.com (planinari) / {USER_PASSWORD}")
    print(f"  jovana@drs.com, marko@drs.com (autori) / {USER_PASSWORD}")


if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        if "--reset" in sys.argv:
            reset()
        seed()
