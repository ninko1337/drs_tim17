from datetime import datetime, timezone

from flask import Blueprint, request

from app.extensions import db
from app.models import RoleRequest, User
from app.services.email_sender import send_email_async
from app.utils.decorators import get_current_user, role_required

bp = Blueprint("admin", __name__)


def serialize_user(u):
    return {
        "id": u.id,
        "first_name": u.first_name,
        "last_name": u.last_name,
        "email": u.email,
        "role": u.role,
        "country": u.country,
        "created_at": u.created_at.isoformat(),
    }


def serialize_request(r):
    return {
        "id": r.id,
        "status": r.status,
        "rejection_reason": r.rejection_reason,
        "created_at": r.created_at.isoformat(),
        "decided_at": r.decided_at.isoformat() if r.decided_at else None,
        "user": {
            "id": r.user.id,
            "first_name": r.user.first_name,
            "last_name": r.user.last_name,
            "email": r.user.email,
        },
    }


@bp.get("/users")  # GET /api/admin/users
@role_required(User.ROLE_ADMIN)
def list_users():
    users = User.query.order_by(User.id).all()
    return [serialize_user(u) for u in users], 200


@bp.delete("/users/<int:user_id>")  # DELETE /api/admin/users/5
@role_required(User.ROLE_ADMIN)
def delete_user(user_id):
    admin = get_current_user()
    if user_id == admin.id:
        return {"message": "Ne možete obrisati sopstveni nalog."}, 400

    user = db.session.get(User, user_id)
    if user is None:
        return {"message": "Korisnik ne postoji."}, 404

    # Staze ostaju (author_id postaje NULL). Ocene, komentari, omiljene i
    # zahtevi za ulogu brišu se sa korisnikom (cascade na modelu).
    db.session.delete(user)
    db.session.commit()
    return {"message": "Nalog je obrisan."}, 200


@bp.get("/role-requests")  # GET /api/admin/role-requests?status=PENDING
@role_required(User.ROLE_ADMIN)
def list_role_requests():
    query = RoleRequest.query
    status = request.args.get("status")
    if status:
        query = query.filter_by(status=status.upper())
    reqs = query.order_by(RoleRequest.created_at.desc(), RoleRequest.id.desc()).all()
    return [serialize_request(r) for r in reqs], 200


def _load_pending(request_id):
    req = db.session.get(RoleRequest, request_id)
    if req is None:
        return None, ({"message": "Zahtev ne postoji."}, 404)
    if req.status != RoleRequest.STATUS_PENDING:
        return None, ({"message": "O ovom zahtevu je već odlučeno."}, 409)
    return req, None


@bp.post("/role-requests/<int:request_id>/approve")
@role_required(User.ROLE_ADMIN)
def approve_request(request_id):
    req, error = _load_pending(request_id)
    if error:
        return error

    req.status = RoleRequest.STATUS_APPROVED
    req.decided_at = datetime.now(timezone.utc)
    req.user.role = User.ROLE_AUTOR
    db.session.commit()

    send_email_async(
        req.user.email,
        "Vaš zahtev za ulogu autora je odobren",
        f"Poštovani {req.user.first_name},\n\n"
        "Vaš zahtev je odobren. Sada možete da postavljate nove planinarske staze.\n\n"
        "Planinarske staze, Tim 17",
    )
    return serialize_request(req), 200


@bp.post("/role-requests/<int:request_id>/reject")
@role_required(User.ROLE_ADMIN)
def reject_request(request_id):
    data = request.get_json(silent=True)
    reason = data.get("reason") if isinstance(data, dict) else None
    if not isinstance(reason, str) or not reason.strip():
        return {"field": "reason", "message": "Razlog odbijanja je obavezan."}, 400
    reason = reason.strip()
    if len(reason) > 1000:
        return {"field": "reason", "message": "Razlog je predugačak."}, 400

    req, error = _load_pending(request_id)
    if error:
        return error

    req.status = RoleRequest.STATUS_REJECTED
    req.rejection_reason = reason
    req.decided_at = datetime.now(timezone.utc)
    db.session.commit()

    send_email_async(
        req.user.email,
        "Vaš zahtev za ulogu autora je odbijen",
        f"Poštovani {req.user.first_name},\n\n"
        "Vaš zahtev za ulogu autora je odbijen.\n"
        f"Razlog: {reason}\n\n"
        "Planinarske staze, Tim 17",
    )
    return serialize_request(req), 200