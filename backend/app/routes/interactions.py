from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models.interaction import Favorite, Rating
from app.models.trail import Trail


bp = Blueprint("interactions", __name__)


@bp.post("/<int:trail_id>/rating")
@jwt_required()
def rate_trail(trail_id):
    user_id = int(get_jwt_identity())

    data = request.get_json(silent=True)
    value = data.get("value") if isinstance(data, dict) else None

    if type(value) is not int or not 1 <= value <= 5:
        return jsonify({"message": "Ocena mora biti ceo broj od 1 do 5."}), 400

    if db.session.get(Trail, trail_id) is None:
        return jsonify({"message": "Staza ne postoji."}), 404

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

    return jsonify({
        "user_id": user_id,
        "trail_id": trail_id,
        "value": value
    }), status


@bp.get("/<int:trail_id>/rating")
@jwt_required()
def get_my_rating(trail_id):
    user_id = int(get_jwt_identity())

    if db.session.get(Trail, trail_id) is None:
        return jsonify({"message": "Staza ne postoji."}), 404

    rating = Rating.query.filter_by(user_id=user_id, trail_id=trail_id).first()
    return jsonify({"value": rating.value if rating else None})


@bp.post("/<int:trail_id>/favorite")
@jwt_required()
def add_favorite(trail_id):
    user_id = int(get_jwt_identity())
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
@jwt_required()
def remove_favorite(trail_id):
    user_id = int(get_jwt_identity())
    if db.session.get(Trail, trail_id) is None:
        return jsonify({"message": "Staza ne postoji."}), 404

    favorite = Favorite.query.filter_by(user_id=user_id, trail_id=trail_id).first()
    if favorite is not None:
        db.session.delete(favorite)
        db.session.commit()

    return jsonify({"is_favorite": False}), 200
