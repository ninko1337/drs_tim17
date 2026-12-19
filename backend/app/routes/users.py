from flask import Blueprint, jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required

from app.extensions import db
from app.models.interaction import Favorite
from app.models.trail import Trail

bp = Blueprint("users", __name__)


@bp.get("/me/favorites")
@jwt_required()
def my_favorites():
    user_id = int(get_jwt_identity())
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
