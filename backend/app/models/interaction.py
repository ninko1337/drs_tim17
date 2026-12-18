from app.extensions import db

from .user import now_utc


class Rating(db.Model):
    """Ocena staze 1-5. Jedan korisnik ima najviše jednu ocenu po stazi."""

    __tablename__ = "ratings"
    __table_args__ = (
        db.UniqueConstraint("user_id", "trail_id", name="uq_rating_user_trail"),
        db.CheckConstraint("value >= 1 AND value <= 5", name="ck_rating_value_1_5"),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    trail_id = db.Column(db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"), nullable=False, index=True)
    value = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now_utc)

    user = db.relationship("User", back_populates="ratings")
    trail = db.relationship("Trail", back_populates="ratings")


class Favorite(db.Model):
    """Staza u listi omiljenih. Ista staza ne može dvaput kod istog korisnika."""

    __tablename__ = "favorites"
    __table_args__ = (
        db.UniqueConstraint("user_id", "trail_id", name="uq_favorite_user_trail"),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    trail_id = db.Column(db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now_utc)

    user = db.relationship("User", back_populates="favorites")
    trail = db.relationship("Trail", back_populates="favorites")


class Comment(db.Model):
    __tablename__ = "comments"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    trail_id = db.Column(db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"), nullable=False, index=True)
    title = db.Column(db.String(150), nullable=False)
    text = db.Column(db.Text, nullable=False)
    image = db.Column(db.LargeBinary, nullable=True)        # opciona slika sa staze
    image_mimetype = db.Column(db.String(50), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now_utc)

    user = db.relationship("User", back_populates="comments")
    trail = db.relationship("Trail", back_populates="comments")
