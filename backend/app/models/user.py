from datetime import datetime, timezone

from app.extensions import db


def now_utc():
    return datetime.now(timezone.utc)


class User(db.Model):
    # "user" je rezervisana reč u PostgreSQL-u, zato tabela "users"
    __tablename__ = "users"

    # Moguće uloge korisnika
    ROLE_PLANINAR = "PLANINAR"
    ROLE_AUTOR = "AUTOR"
    ROLE_ADMIN = "ADMIN"

    id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)   # bcrypt heš, nikad prava lozinka
    date_of_birth = db.Column(db.Date, nullable=False)
    gender = db.Column(db.String(20), nullable=False)
    country = db.Column(db.String(80), nullable=False)
    street = db.Column(db.String(120), nullable=False)
    street_number = db.Column(db.String(20), nullable=False)
    role = db.Column(db.String(20), nullable=False, default=ROLE_PLANINAR)

    # Profilna slika: sami bajtovi slike + tip (npr. "image/png")
    avatar = db.Column(db.LargeBinary, nullable=True)
    avatar_mimetype = db.Column(db.String(50), nullable=True)

    # Datum kad se pridružio platformi (treba za stranicu autora)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now_utc)

    # Veze ka drugim tabelama (u Python-u: user.trails, user.ratings...)
    trails = db.relationship("Trail", back_populates="author")
    role_requests = db.relationship("RoleRequest", back_populates="user", cascade="all, delete-orphan")
    ratings = db.relationship("Rating", back_populates="user", cascade="all, delete-orphan")
    favorites = db.relationship("Favorite", back_populates="user", cascade="all, delete-orphan")
    comments = db.relationship("Comment", back_populates="user", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<User {self.id} {self.email} {self.role}>"


class RoleRequest(db.Model):
    """Zahtev planinara da postane autor (Stefanov deo)."""

    __tablename__ = "role_requests"

    STATUS_PENDING = "PENDING"
    STATUS_APPROVED = "APPROVED"
    STATUS_REJECTED = "REJECTED"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    status = db.Column(db.String(20), nullable=False, default=STATUS_PENDING)
    rejection_reason = db.Column(db.Text, nullable=True)   # obavezan kad se odbije
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now_utc)
    decided_at = db.Column(db.DateTime(timezone=True), nullable=True)

    user = db.relationship("User", back_populates="role_requests")

    def __repr__(self):
        return f"<RoleRequest {self.id} user={self.user_id} {self.status}>"
