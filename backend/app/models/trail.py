from app.extensions import db

from .user import now_utc


class Trail(db.Model):
    __tablename__ = "trails"

    DIFFICULTY_LAKA = "LAKA"
    DIFFICULTY_SREDNJA = "SREDNJA"
    DIFFICULTY_ZAHTEVNA = "ZAHTEVNA"

    id = db.Column(db.Integer, primary_key=True)

    # Ko je objavio stazu. Ako se autor obriše, ovde ostaje NULL (staza ne nestaje sama od sebe).
    # Šta tačno radimo sa stazama obrisanog autora odlučuje se u admin delu (Stefan).
    author_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)

    name = db.Column(db.String(200), nullable=False)                 # "Stara planina - uspon na Midžor..."
    mountain_range = db.Column(db.String(100), nullable=False)       # Stara planina, Kopaonik, Tara...
    trail_type = db.Column(db.String(50), nullable=False)            # kružna, jednosmerna, uspon na vrh...
    length_km = db.Column(db.Float, nullable=False)
    elevation_gain_m = db.Column(db.Integer, nullable=False)         # ukupan uspon
    highest_point_m = db.Column(db.Integer, nullable=False)          # nadmorska visina najviše tačke

    # Koordinate najviše tačke: obavezne, kasnije trebaju za vremensku prognozu
    peak_lat = db.Column(db.Float, nullable=False)
    peak_lon = db.Column(db.Float, nullable=False)

    recommended_season = db.Column(db.String(100), nullable=False)   # npr. "proleće - jesen"
    recommended_start_time = db.Column(db.String(100), nullable=False)  # doba dana za polazak, npr. "rano ujutru"
    estimated_duration_min = db.Column(db.Integer, nullable=False)   # procenjeno trajanje u minutima
    difficulty = db.Column(db.String(20), nullable=False)            # LAKA / SREDNJA / ZAHTEVNA
    recommended_group_size = db.Column(db.Integer, nullable=False)
    equipment = db.Column(db.Text, nullable=True)                    # potrebna oprema

    # Slika staze
    image = db.Column(db.LargeBinary, nullable=True)
    image_mimetype = db.Column(db.String(50), nullable=True)

    # Dodatne oznake (da/ne)
    is_marked = db.Column(db.Boolean, nullable=False, default=False)          # markirana staza
    has_water_source = db.Column(db.Boolean, nullable=False, default=False)   # izvor vode
    has_mountain_hut = db.Column(db.Boolean, nullable=False, default=False)   # planinarski dom
    kid_friendly = db.Column(db.Boolean, nullable=False, default=False)       # pogodno za decu
    pets_allowed = db.Column(db.Boolean, nullable=False, default=False)       # kućni ljubimci

    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now_utc)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=now_utc, onupdate=now_utc)

    author = db.relationship("User", back_populates="trails")
    # Deonice uvek sortirane po rednom broju; brišu se zajedno sa stazom
    steps = db.relationship("TrailStep", back_populates="trail", cascade="all, delete-orphan",
                            order_by="TrailStep.order_index")
    ratings = db.relationship("Rating", back_populates="trail", cascade="all, delete-orphan")
    favorites = db.relationship("Favorite", back_populates="trail", cascade="all, delete-orphan")
    comments = db.relationship("Comment", back_populates="trail", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Trail {self.id} {self.name}>"


class TrailStep(db.Model):
    """Jedna deonica (korak) opisa rute."""

    __tablename__ = "trail_steps"

    id = db.Column(db.Integer, primary_key=True)
    trail_id = db.Column(db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"), nullable=False, index=True)
    order_index = db.Column(db.Integer, nullable=False)    # 1, 2, 3...
    description = db.Column(db.Text, nullable=False)

    trail = db.relationship("Trail", back_populates="steps")

    def __repr__(self):
        return f"<TrailStep trail={self.trail_id} #{self.order_index}>"
