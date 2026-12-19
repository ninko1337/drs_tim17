from flask import Blueprint, current_app, request
from flask_jwt_extended import (
    create_access_token,
    jwt_required,
    get_jwt
)

from app.models import User
from app.utils.decorators import get_current_user, login_required
from app.utils.security import check_password
from app.extensions import redis_client

import re
from datetime import date

from app.extensions import db
from app.utils.security import hash_password
from sqlalchemy.exc import IntegrityError

bp = Blueprint("auth", __name__)



@bp.post("/login")
def login():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return {"message": "Neispravan zahtev."}, 400
    if not isinstance(data.get("email"), str) or not isinstance(data.get("password"), str):
        return {"message": "Email i lozinka su obavezni."}, 400
    email = data["email"].strip().lower()
    password = data["password"]

    if not email or not password:
        return {"message": "Email i lozinka su obavezni."}, 400

    fail_key = f"login_fail:{email}"
    block_key = f"login_block:{email}"

    # 1. Proveravamo da li je korisnik blokiran
    if redis_client.exists(block_key):
        ttl = redis_client.ttl(block_key)
        remaining = max(1, ttl)

        return {
            "message": f"Nalog je blokiran. Preostalo vreme: {remaining} s."
        }, 429

    # 2. Proveravamo email i lozinku
    user = User.query.filter_by(email=email).first()

    if user is None or len(password.encode("utf-8")) > 72 or not check_password(password, user.password_hash):

        pokusaji = redis_client.incr(fail_key)

        if pokusaji == 1:
            redis_client.expire(fail_key, 900)

        # 3. Blokiramo posle 3 greske
        if pokusaji >= 3:
            seconds = current_app.config["LOGIN_BLOCK_SECONDS"]
            redis_client.setex(block_key, seconds, "blocked")
            redis_client.delete(fail_key)

            return {
                "message": f"Previše neuspešnih pokušaja. Trajanje blokade: {seconds} s."
            }, 429

        return {
            "message": "Pogresan email ili lozinka."
        }, 401

    # 4. Uspesan login - brisemo brojac
    redis_client.delete(fail_key)

    token = create_access_token(
        identity=str(user.id),
        additional_claims={"role": user.role}
    )

    return {
        "access_token": token,
        "user": {
            "id": user.id,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "email": user.email,
            "role": user.role,
        },
    }, 200


@bp.post("/logout")
@jwt_required()
def logout():
    token = get_jwt()

    jti = token["jti"]
    exp = token["exp"]

    import time
    ttl = max(1, exp - int(time.time()))

    redis_client.setex(f"jwt_blacklist:{jti}", ttl, "revoked")

    return {"message": "Uspesno ste se odjavili."}, 200



@bp.post("/register")
def register():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return {"message": "Neispravan zahtev."}, 400

    # 1. Uzimamo podatke iz zahteva
    fields = [
        "first_name", "last_name", "email", "password",
        "date_of_birth", "gender", "country",
        "street", "street_number"
    ]

    # 2. Provera obaveznih polja
    for field in fields:
        if not isinstance(data.get(field), str) or not data[field].strip():
            return {"field": field, "message": f"Polje {field} je obavezno."}, 400

    first_name = data["first_name"].strip()
    last_name = data["last_name"].strip()
    email = data["email"].strip().lower()
    password = data["password"]
    gender = data["gender"].strip()
    country = data["country"].strip()
    street = data["street"].strip()
    street_number = data["street_number"].strip()

    # 3. Provera duzine polja
    max_lengths = {
        "first_name": 50, "last_name": 50,
        "email": 120, "gender": 20,
        "country": 80, "street": 120,
        "street_number": 20
    }

    for field, max_length in max_lengths.items():
        if len(data[field].strip()) > max_length:
            return {"field": field, "message": f"Polje {field} je predugacko."}, 400

    # 4. Provera email adrese
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return {"field": "email", "message": "Neispravna email adresa."}, 400

    # 5. Provera lozinke
    if len(password) < 8:
        return {"field": "password", "message": "Lozinka mora imati najmanje 8 karaktera."}, 400

    if len(password.encode("utf-8")) > 72:
        return {"field": "password", "message": "Lozinka može imati najviše 72 bajta."}, 400

    # 6. Provera datuma rodjenja
    try:
        birth_date = date.fromisoformat(data["date_of_birth"])
    except ValueError:
        return {"field": "date_of_birth", "message": "Datum mora biti u formatu YYYY-MM-DD."}, 400

    if birth_date >= date.today():
        return {"field": "date_of_birth", "message": "Datum rodjenja mora biti u proslosti."}, 400

    # 7. Provera da li email vec postoji
    if User.query.filter_by(email=email).first():
        return {"field": "email", "message": "Korisnik sa ovim emailom vec postoji."}, 409

    # 8. Kreiranje korisnika
    user = User(
        first_name=first_name,
        last_name=last_name,
        email=email,
        password_hash=hash_password(password),
        date_of_birth=birth_date,
        gender=gender,
        country=country,
        street=street,
        street_number=street_number,
        role=User.ROLE_PLANINAR
    )

    # 9. Cuvanje u bazu
    db.session.add(user)

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return {"field": "email", "message": "Korisnik sa ovim emailom vec postoji."}, 409

    return {
        "message": "Uspesna registracija.",
        "user_id": user.id
    }, 201


@bp.get("/me")
@login_required
def current_user():
    user = get_current_user()
    return {"id": user.id, "role": user.role}
