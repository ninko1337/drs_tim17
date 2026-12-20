import re
from datetime import date

from flask import Blueprint, Response, jsonify, request
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import User
from app.models.interaction import Favorite
from app.models.trail import Trail
from app.utils.decorators import get_current_user, login_required
from app.utils.security import hash_password

bp = Blueprint("users", __name__)

MAX_LENGTHS = {
    "first_name": 50, "last_name": 50, "email": 120, "gender": 20,
    "country": 80, "street": 120, "street_number": 20,
}
PROFILE_FIELDS = list(MAX_LENGTHS) + ["date_of_birth"]
ALLOWED_IMAGES = {"image/png", "image/jpeg", "image/webp", "image/gif"}
MAX_AVATAR_BYTES = 2 * 1024 * 1024


def serialize_profile(u):
    return {
        "id": u.id,
        "first_name": u.first_name,
        "last_name": u.last_name,
        "email": u.email,
        "date_of_birth": u.date_of_birth.isoformat(),
        "gender": u.gender,
        "country": u.country,
        "street": u.street,
        "street_number": u.street_number,
        "role": u.role,
        "created_at": u.created_at.isoformat(),
        "has_avatar": u.avatar is not None,
    }


@bp.get("/me")  # GET /api/users/me
@login_required
def get_me():
    return serialize_profile(get_current_user()), 200


@bp.put("/me")  # PUT /api/users/me
@login_required
def update_me():
    user = get_current_user()
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return {"message": "Neispravan zahtev."}, 400

    for field in PROFILE_FIELDS:
        if not isinstance(data.get(field), str) or not data[field].strip():
            return {"field": field, "message": f"Polje {field} je obavezno."}, 400

    for field, max_length in MAX_LENGTHS.items():
        if len(data[field].strip()) > max_length:
            return {"field": field, "message": f"Polje {field} je predugacko."}, 400

    email = data["email"].strip().lower()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return {"field": "email", "message": "Neispravna email adresa."}, 400

    try:
        birth_date = date.fromisoformat(data["date_of_birth"])
    except ValueError:
        return {"field": "date_of_birth", "message": "Datum mora biti u formatu YYYY-MM-DD."}, 400
    if birth_date >= date.today():
        return {"field": "date_of_birth", "message": "Datum rodjenja mora biti u proslosti."}, 400

    other = User.query.filter(User.email == email, User.id != user.id).first()
    if other is not None:
        return {"field": "email", "message": "Korisnik sa ovim emailom vec postoji."}, 409

    # Lozinka je opciona: menja se samo ako je poslata
    password = data.get("password")
    if password:
        if not isinstance(password, str) or len(password) < 8:
            return {"field": "password", "message": "Lozinka mora imati najmanje 8 karaktera."}, 400
        if len(password.encode("utf-8")) > 72:
            return {"field": "password", "message": "Lozinka može imati najviše 72 bajta."}, 400
        user.password_hash = hash_password(password)

    user.first_name = data["first_name"].strip()
    user.last_name = data["last_name"].strip()
    user.email = email
    user.date_of_birth = birth_date
    user.gender = data["gender"].strip()
    user.country = data["country"].strip()
    user.street = data["street"].strip()
    user.street_number = data["street_number"].strip()

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return {"field": "email", "message": "Korisnik sa ovim emailom vec postoji."}, 409

    return serialize_profile(user), 200


@bp.put("/me/avatar")  # PUT /api/users/me/avatar (multipart, polje "avatar")
@login_required
def upload_avatar():
    user = get_current_user()
    file = request.files.get("avatar")
    if file is None:
        return {"field": "avatar", "message": "Slika je obavezna."}, 400
    if file.mimetype not in ALLOWED_IMAGES:
        return {"field": "avatar", "message": "Dozvoljeni formati: PNG, JPEG, WEBP, GIF."}, 400

    content = file.read(MAX_AVATAR_BYTES + 1)
    if len(content) > MAX_AVATAR_BYTES:
        return {"field": "avatar", "message": "Slika može imati najviše 2 MB."}, 400
    if not content:
        return {"field": "avatar", "message": "Slika je prazna."}, 400

    user.avatar = content
    user.avatar_mimetype = file.mimetype
    db.session.commit()
    return serialize_profile(user), 200


@bp.get("/<int:user_id>/avatar")  # GET /api/users/5/avatar (javno, za <img>)
def get_avatar(user_id):
    user = db.session.get(User, user_id)
    if user is None or user.avatar is None:
        return {"message": "Slika ne postoji."}, 404
    return Response(user.avatar, mimetype=user.avatar_mimetype or "image/jpeg")


@bp.get("/me/favorites")
@login_required
def my_favorites():
    user_id = get_current_user().id
    trails = (
        db.session.query(Trail.id, Trail.name, Trail.length_km, Trail.difficulty)
        .join(Favorite, Favorite.trail_id == Trail.id)
        .filter(Favorite.user_id == user_id)
        .order_by(Favorite.created_at.desc(), Favorite.id.desc())
    )
    return jsonify([
        {"id": t.id, "name": t.name, "length_km": t.length_km, "difficulty": t.difficulty}
        for t in trails
    ])