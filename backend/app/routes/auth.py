from flask import Blueprint, request
from flask_jwt_extended import create_access_token

from app.models import User
from app.utils.security import check_password

bp = Blueprint("auth", __name__)


@bp.post("/login")
def login():
    """OSNOVNI login: proveri email i lozinku i vrati JWT.

    Mateja ovde dodaje: blokadu posle 3 neuspešna pokušaja (Redis),
    logout preko crne liste i sve ostalo iz specifikacije.
    """
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return {"message": "Email i lozinka su obavezni."}, 400

    user = User.query.filter_by(email=email).first()
    if user is None or not check_password(password, user.password_hash):
        return {"message": "Pogrešan email ili lozinka."}, 401

    # identity = id korisnika (mora biti string); uloga ide kao dodatni podatak u tokenu
    token = create_access_token(identity=str(user.id), additional_claims={"role": user.role})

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


# Registracija (Mateja) ide ovde: @bp.post("/register")
