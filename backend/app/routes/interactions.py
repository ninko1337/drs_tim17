from io import BytesIO

from flask import Blueprint, request, jsonify, send_file
from app.utils.decorators import login_required, get_current_user

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import defer, joinedload

from app.extensions import db
from app.models import Comment, User
from app.models.interaction import Favorite, Rating
from app.models.trail import Trail
from app.utils.images import read_image


bp = Blueprint("interactions", __name__)


@bp.post("/<int:trail_id>/rating")
@login_required
def rate_trail(trail_id):
    user_id = get_current_user().id

    data = request.get_json(silent=True)
    value = data.get("value") if isinstance(data, dict) else None

    if type(value) is not int or not 1 <= value <= 5:
        return jsonify({"message": "Ocena mora biti ceo broj od 1 do 5."}), 400

    trail = db.session.get(Trail, trail_id)
    if trail is None:
        return jsonify({"message": "Staza ne postoji."}), 404
    if trail.author_id == user_id:
        return jsonify({"message": "Ne možeš oceniti sopstvenu stazu."}), 403

    rating = Rating.query.filter_by(user_id=user_id, trail_id=trail_id).first()

    if rating is None:
        rating = Rating(user_id=user_id, trail_id=trail_id, value=value)
        db.session.add(rating)
        status = 201
    else:
        rating.value = value
        status = 200

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"message": "Ocena nije sačuvana. Pokušajte ponovo."}), 409

    average = db.session.query(db.func.avg(Rating.value)).filter(Rating.trail_id == trail_id).scalar()
    return jsonify({
        "average_rating": round(float(average), 2) if average is not None else None,
        "user_id": user_id,
        "trail_id": trail_id,
        "value": value
    }), status


@bp.get("/<int:trail_id>/rating")
@login_required
def get_my_rating(trail_id):
    user_id = get_current_user().id

    if db.session.get(Trail, trail_id) is None:
        return jsonify({"message": "Staza ne postoji."}), 404

    rating = Rating.query.filter_by(user_id=user_id, trail_id=trail_id).first()
    return jsonify({"value": rating.value if rating else None})


@bp.post("/<int:trail_id>/favorite")
@login_required
def add_favorite(trail_id):
    user_id = get_current_user().id
    if db.session.get(Trail, trail_id) is None:
        return jsonify({"message": "Staza ne postoji."}), 404

    favorite = Favorite.query.filter_by(user_id=user_id, trail_id=trail_id).first()
    if favorite is not None:
        return jsonify({"is_favorite": True}), 200

    db.session.add(Favorite(user_id=user_id, trail_id=trail_id))
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"message": "Dodavanje nije uspelo. Pokušajte ponovo."}), 409

    return jsonify({"is_favorite": True}), 201


@bp.delete("/<int:trail_id>/favorite")
@login_required
def remove_favorite(trail_id):
    user_id = get_current_user().id
    if db.session.get(Trail, trail_id) is None:
        return jsonify({"message": "Staza ne postoji."}), 404

    favorite = Favorite.query.filter_by(user_id=user_id, trail_id=trail_id).first()
    if favorite is not None:
        db.session.delete(favorite)
        db.session.commit()

    return jsonify({"is_favorite": False}), 200


# ---------------------------------------------------------------------------
# Komentari (Ninko)
# ---------------------------------------------------------------------------
COMMENT_TITLE_MAX = 150
COMMENT_TEXT_MAX = 2000


def serialize_comment(c):
    u = c.user
    return {
        "id": c.id,
        "trail_id": c.trail_id,
        "title": c.title,
        "text": c.text,
        "has_image": c.image_mimetype is not None,
        "created_at": c.created_at.isoformat(),
        "user": {
            "id": u.id,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "has_avatar": u.avatar_mimetype is not None,
        },
    }


@bp.get("/<int:trail_id>/comments")
def list_comments(trail_id):
    """GET /api/trails/5/comments  - javno, najnoviji prvi."""
    if db.session.get(Trail, trail_id) is None:
        return jsonify({"message": "Staza ne postoji."}), 404

    comments = (
        Comment.query.filter_by(trail_id=trail_id)
        # slike (BLOB) ne učitavamo za listu, samo znamo da postoje
        .options(defer(Comment.image), joinedload(Comment.user).defer(User.avatar))
        .order_by(Comment.created_at.desc(), Comment.id.desc())
        .all()
    )
    return jsonify([serialize_comment(c) for c in comments])


@bp.post("/<int:trail_id>/comments")
@login_required
def add_comment(trail_id):
    """POST /api/trails/5/comments

    Šalje se kao multipart/form-data: title, text i opciono image (slika sa staze).
    Može i kao JSON {"title": "...", "text": "..."} ako nema slike.
    """
    user = get_current_user()
    if db.session.get(Trail, trail_id) is None:
        return jsonify({"message": "Staza ne postoji."}), 404

    data = request.form if request.form else (request.get_json(silent=True) or {})
    title = data.get("title")
    text = data.get("text")

    errors = {}
    if not isinstance(title, str) or not title.strip():
        errors["title"] = "Naslov je obavezan."
    elif len(title.strip()) > COMMENT_TITLE_MAX:
        errors["title"] = f"Naslov može imati najviše {COMMENT_TITLE_MAX} znakova."
    if not isinstance(text, str) or not text.strip():
        errors["text"] = "Tekst komentara je obavezan."
    elif len(text.strip()) > COMMENT_TEXT_MAX:
        errors["text"] = f"Komentar može imati najviše {COMMENT_TEXT_MAX} znakova."

    image, mimetype = None, None
    file = request.files.get("image")
    if file is not None and file.filename:
        image, mimetype, error = read_image(file)
        if error:
            errors["image"] = error

    if errors:
        return jsonify({"message": "Neispravni podaci.", "errors": errors}), 400

    comment = Comment(
        user_id=user.id,
        trail_id=trail_id,
        title=title.strip(),
        text=text.strip(),
        image=image,
        image_mimetype=mimetype,
    )
    db.session.add(comment)
    db.session.commit()

    # Email autoru staze o novom komentaru dolazi u kasnijoj celini (posle KT1).
    return jsonify(serialize_comment(comment)), 201


@bp.delete("/<int:trail_id>/comments/<int:comment_id>")
@login_required
def delete_comment(trail_id, comment_id):
    """DELETE /api/trails/5/comments/12  - briše autor komentara ili admin."""
    user = get_current_user()
    comment = db.session.get(Comment, comment_id, options=[defer(Comment.image)])
    if comment is None or comment.trail_id != trail_id:
        return jsonify({"message": "Komentar ne postoji."}), 404
    if comment.user_id != user.id and user.role != User.ROLE_ADMIN:
        return jsonify({"message": "Možete obrisati samo svoj komentar."}), 403

    db.session.delete(comment)
    db.session.commit()
    return jsonify({"message": "Komentar je obrisan."}), 200


@bp.get("/<int:trail_id>/comments/<int:comment_id>/image")
def get_comment_image(trail_id, comment_id):
    """GET /api/trails/5/comments/12/image  - javno, za <img src=...>."""
    comment = db.session.get(Comment, comment_id)
    if comment is None or comment.trail_id != trail_id or comment.image is None:
        return jsonify({"message": "Komentar nema sliku."}), 404
    return send_file(BytesIO(comment.image), mimetype=comment.image_mimetype)
