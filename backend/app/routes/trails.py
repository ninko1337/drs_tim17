from flask import Blueprint, request
from sqlalchemy import func, or_
from sqlalchemy.orm import defer, joinedload

from app.extensions import db
from app.models import Rating, Trail, TrailStep, User
from app.utils.decorators import get_current_user, role_required

bp = Blueprint("trails", __name__)


# ---------------------------------------------------------------------------
# Pretvaranje staze u JSON
# ---------------------------------------------------------------------------

def _author_dict(author):
    if author is None:  # autor je obrisan, staza je ostala
        return None
    return {"id": author.id, "first_name": author.first_name, "last_name": author.last_name}


def _rating_info(average, count):
    return {
        "average_rating": round(float(average), 2) if average is not None else None,
        "rating_count": count,
    }


def trail_summary(trail, average=None, count=0):
    """Kratki podaci za karticu u listi staza."""
    return {
        "id": trail.id,
        "name": trail.name,
        "mountain_range": trail.mountain_range,
        "trail_type": trail.trail_type,
        "length_km": trail.length_km,
        "difficulty": trail.difficulty,
        "estimated_duration_min": trail.estimated_duration_min,
        "has_image": trail.image_mimetype is not None,
        "author_id": trail.author_id,
        "author": _author_dict(trail.author),
        **_rating_info(average, count),
    }


def trail_detail(trail, average=None, count=0):
    """Svi podaci o stazi, za stranicu jedne staze i za formu za izmenu."""
    return {
        **trail_summary(trail, average, count),
        "elevation_gain_m": trail.elevation_gain_m,
        "highest_point_m": trail.highest_point_m,
        "peak_lat": trail.peak_lat,
        "peak_lon": trail.peak_lon,
        "recommended_season": trail.recommended_season,
        "recommended_start_time": trail.recommended_start_time,
        "recommended_group_size": trail.recommended_group_size,
        "equipment": trail.equipment,
        "is_marked": trail.is_marked,
        "has_water_source": trail.has_water_source,
        "has_mountain_hut": trail.has_mountain_hut,
        "kid_friendly": trail.kid_friendly,
        "pets_allowed": trail.pets_allowed,
        "steps": [{"order_index": s.order_index, "description": s.description} for s in trail.steps],
        "created_at": trail.created_at.isoformat() if trail.created_at else None,
        "updated_at": trail.updated_at.isoformat() if trail.updated_at else None,
    }


def _ratings_for(trail_id):
    """(prosek, broj ocena) za jednu stazu."""
    return db.session.query(func.avg(Rating.value), func.count(Rating.id)).filter(
        Rating.trail_id == trail_id
    ).one()


# ---------------------------------------------------------------------------
# Provera podataka iz forme (koristi se i za novu stazu i za izmenu)
# ---------------------------------------------------------------------------

DIFFICULTIES = (Trail.DIFFICULTY_LAKA, Trail.DIFFICULTY_SREDNJA, Trail.DIFFICULTY_ZAHTEVNA)
TAGS = ("is_marked", "has_water_source", "has_mountain_hut", "kid_friendly", "pets_allowed")

# polje -> najveća dužina teksta
TEXT_FIELDS = {
    "name": 200,
    "mountain_range": 100,
    "trail_type": 50,
    "recommended_season": 100,
    "recommended_start_time": 100,
}


def _to_number(value, cast):
    """Prihvata broj ili tekst koji je broj ("14.5"). True/False nisu brojevi."""
    if isinstance(value, bool) or value is None:
        raise ValueError
    if isinstance(value, str):
        value = value.strip().replace(",", ".")
    number = float(value)
    if cast is int:
        if not number.is_integer():
            raise ValueError
        return int(number)
    return number


def validate_trail_data(data):
    """Vraća (ociscen_recnik, greske). Ako je recnik gresaka prazan, podaci su ispravni.

    greske = {"ime_polja": "poruka"}, da forma može da prikaže poruku pored polja.
    """
    clean, errors = {}, {}

    for field, max_len in TEXT_FIELDS.items():
        value = data.get(field)
        if not isinstance(value, str) or not value.strip():
            errors[field] = "Obavezno polje."
        elif len(value.strip()) > max_len:
            errors[field] = f"Najviše {max_len} znakova."
        else:
            clean[field] = value.strip()

    # (polje, tip, najmanja dozvoljena vrednost, najveća, poruka)
    numbers = [
        ("length_km", float, 0.1, 500, "Dužina mora biti broj veći od 0."),
        ("elevation_gain_m", int, 0, 9000, "Ukupan uspon mora biti ceo broj, 0 ili više."),
        ("highest_point_m", int, 1, 9000, "Najviša tačka mora biti ceo broj veći od 0."),
        ("peak_lat", float, -90, 90, "Geografska širina mora biti između -90 i 90."),
        ("peak_lon", float, -180, 180, "Geografska dužina mora biti između -180 i 180."),
        ("estimated_duration_min", int, 1, 10000, "Trajanje mora biti ceo broj minuta veći od 0."),
        ("recommended_group_size", int, 1, 100, "Veličina grupe mora biti ceo broj veći od 0."),
    ]
    for field, cast, low, high, message in numbers:
        try:
            value = _to_number(data.get(field), cast)
            if not low <= value <= high:
                raise ValueError
            clean[field] = value
        except (TypeError, ValueError):
            errors[field] = message

    difficulty = str(data.get("difficulty") or "").strip().upper()
    if difficulty not in DIFFICULTIES:
        errors["difficulty"] = "Težina mora biti laka, srednja ili zahtevna."
    else:
        clean["difficulty"] = difficulty

    equipment = data.get("equipment")
    if equipment is not None and not isinstance(equipment, str):
        errors["equipment"] = "Oprema mora biti tekst."
    else:
        clean["equipment"] = (equipment or "").strip() or None

    for tag in TAGS:
        value = data.get(tag, False)
        if not isinstance(value, bool):
            errors[tag] = "Mora biti da ili ne (true/false)."
        else:
            clean[tag] = value

    # Deonice: lista tekstova ["Polazak...", "Uspon..."] ili [{"description": "..."}, ...]
    # Redosled u listi = redosled deonica.
    steps = data.get("steps")
    if not isinstance(steps, list) or not steps:
        errors["steps"] = "Unesite bar jednu deonicu."
    else:
        texts = []
        for step in steps:
            text = step.get("description") if isinstance(step, dict) else step
            if not isinstance(text, str) or not text.strip():
                errors["steps"] = "Opis svake deonice je obavezan."
                break
            texts.append(text.strip())
        else:
            clean["steps"] = texts

    return clean, errors


def apply_trail_data(trail, clean):
    """Upisuje proverene podatke u objekat staze (i deonice)."""
    for field, value in clean.items():
        if field != "steps":
            setattr(trail, field, value)
    # Stare deonice se brišu (delete-orphan), nove se prave redom 1, 2, 3...
    trail.steps = [TrailStep(order_index=i, description=text) for i, text in enumerate(clean["steps"], start=1)]


# ---------------------------------------------------------------------------
# Rute
# ---------------------------------------------------------------------------

@bp.get("")
def list_trails():
    """GET /api/trails  - javno, ne treba prijava.

    Opcioni filteri:  ?q=midžor          (traži u nazivu i masivu)
                      ?author_id=4       (staze jednog autora)
    """
    query = (
        db.session.query(Trail, func.avg(Rating.value), func.count(Rating.id))
        .outerjoin(Rating, Rating.trail_id == Trail.id)
        .options(defer(Trail.image), joinedload(Trail.author))   # sliku ne učitavamo za listu
        .group_by(Trail.id)
        .order_by(Trail.created_at.desc(), Trail.id.desc())
    )

    search = (request.args.get("q") or "").strip()
    if search:
        pattern = f"%{search}%"
        query = query.filter(or_(Trail.name.ilike(pattern), Trail.mountain_range.ilike(pattern)))

    author_id = request.args.get("author_id", type=int)
    if author_id is not None:
        query = query.filter(Trail.author_id == author_id)

    return {"trails": [trail_summary(t, avg, cnt) for t, avg, cnt in query.all()]}


@bp.get("/<int:trail_id>")
def get_trail(trail_id):
    """GET /api/trails/5  - javno."""
    trail = db.session.get(Trail, trail_id, options=[defer(Trail.image)])
    if trail is None:
        return {"message": "Staza nije pronađena."}, 404
    average, count = _ratings_for(trail_id)
    return trail_detail(trail, average, count)


@bp.post("")
@role_required(User.ROLE_AUTOR)
def create_trail():
    """POST /api/trails  - samo AUTOR. Telo zahteva je JSON sa poljima staze.

    Slika se šalje posebno, posle kreiranja: PUT /api/trails/<id>/image
    """
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return {"message": "Telo zahteva mora biti JSON objekat."}, 400

    clean, errors = validate_trail_data(data)
    if errors:
        return {"message": "Neispravni podaci.", "errors": errors}, 400

    trail = Trail(author_id=get_current_user().id)
    apply_trail_data(trail, clean)
    db.session.add(trail)
    db.session.commit()

    return trail_detail(trail), 201
