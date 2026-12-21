from flask import Blueprint

from app.extensions import db, socketio
from app.models import RoleRequest, User
from app.utils.decorators import get_current_user, login_required, role_required

bp = Blueprint("role_requests", __name__)


def serialize(req):
    return {
        "id": req.id,
        "status": req.status,
        "rejection_reason": req.rejection_reason,
        "created_at": req.created_at.isoformat(),
        "decided_at": req.decided_at.isoformat() if req.decided_at else None,
    }


@bp.post("")  # POST /api/role-requests
@role_required(User.ROLE_PLANINAR)
def create_role_request():
    user = get_current_user()

    pending = RoleRequest.query.filter_by(
        user_id=user.id, status=RoleRequest.STATUS_PENDING
    ).first()
    if pending is not None:
        return {"message": "Već imate zahtev koji čeka odluku."}, 409

    req = RoleRequest(user_id=user.id)
    db.session.add(req)
    db.session.commit()

    socketio.emit(
        "new_role_request",
        {
            "id": req.id,
            "status": req.status,
            "created_at": req.created_at.isoformat(),
            "decided_at": None,
            "rejection_reason": None,
            "user": {
                "id": user.id,
                "first_name": user.first_name,
                "last_name": user.last_name,
                "email": user.email,
            },
        },
        to="admins",
    )

    return serialize(req), 201


@bp.get("/me")  # GET /api/role-requests/me
@login_required
def my_role_request():
    user = get_current_user()
    req = (
        RoleRequest.query.filter_by(user_id=user.id)
        .order_by(RoleRequest.created_at.desc(), RoleRequest.id.desc())
        .first()
    )
    if req is None:
        return {"request": None}, 200
    return {"request": serialize(req)}, 200