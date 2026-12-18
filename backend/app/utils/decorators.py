"""Dekoratori za zaštitu ruta.

Upotreba u bilo kom fajlu iz routes/:

    from app.models import User
    from app.utils.decorators import login_required, role_required, get_current_user

    @bp.get("/nesto")
    @login_required                       # bilo koji prijavljen korisnik
    def nesto():
        user = get_current_user()         # korisnik iz baze koji je poslao zahtev
        ...

    @bp.post("")
    @role_required(User.ROLE_AUTOR)       # samo autor
    def nova_staza(): ...

    @bp.get("/users")
    @role_required(User.ROLE_ADMIN)       # samo admin
    def lista_korisnika(): ...

    @role_required(User.ROLE_PLANINAR, User.ROLE_AUTOR)   # više uloga
"""
from functools import wraps

from flask import g
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from app.extensions import db
from app.models import User


def get_current_user():
    """Korisnik koji je poslao zahtev. Radi samo u ruti koja ima login_required ili role_required."""
    return g.get("current_user")


def _load_user_from_token():
    # 1) Proveri da u headeru postoji ispravan token koji nije istekao.
    #    Ako ne valja, Flask-JWT-Extended sam vrati 401 (poruke su u utils/jwt_handlers.py).
    verify_jwt_in_request()
    # 2) Iz tokena izvadi id korisnika ("sub") i učitaj korisnika IZ BAZE.
    #    Ulogu čitamo iz baze, a ne iz tokena: kad admin odobri zahtev za autora,
    #    nova uloga važi odmah, bez ponovnog logina.
    user_id = int(get_jwt_identity())
    return db.session.get(User, user_id)


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = _load_user_from_token()
        if user is None:
            return {"message": "Korisnik više ne postoji."}, 401
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def role_required(*roles):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = _load_user_from_token()
            if user is None:
                return {"message": "Korisnik više ne postoji."}, 401
            if user.role not in roles:
                # 401 = nisi prijavljen, 403 = prijavljen si, ali nemaš pravo
                return {"message": "Nemate dozvolu za ovu akciju."}, 403
            g.current_user = user
            return fn(*args, **kwargs)

        return wrapper

    return decorator
