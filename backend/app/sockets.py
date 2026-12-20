from flask import request
from flask_jwt_extended import decode_token
from flask_socketio import join_room

from app.extensions import db, redis_client, socketio
from app.models import User

ADMIN_ROOM = "admins"


@socketio.on("connect")
def on_connect(auth):
    token = auth.get("token") if isinstance(auth, dict) else None
    if not token:
        return False  # odbij vezu bez tokena

    try:
        payload = decode_token(token)
    except Exception:
        return False

    if redis_client.exists(f"jwt_blacklist:{payload['jti']}"):
        return False

    user = db.session.get(User, int(payload["sub"]))
    if user is None:
        return False

    # Samo admin ulazi u sobu admins. Ostali mogu da ostanu povezani (kasnije obaveštenja pratiocima).
    if user.role == User.ROLE_ADMIN:
        join_room(ADMIN_ROOM)