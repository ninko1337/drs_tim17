from flask import Flask

from .config import Config
from .extensions import cors, db, jwt, migrate, socketio
from .utils.jwt_handlers import register_jwt_handlers


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    app.json.ensure_ascii = False   # u JSON-u "Marković", a ne "Markovi\u0107"

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    register_jwt_handlers(jwt)
    cors.init_app(app, origins=[app.config["FRONTEND_URL"]])
    socketio.init_app(app, cors_allowed_origins=app.config["FRONTEND_URL"])

    # Uvoz modela da bi ih Flask-Migrate video kad pravi migracije.
    from . import models  # noqa: F401
    from . import sockets  # noqa: F401

    from .routes.admin import bp as admin_bp
    from .routes.auth import bp as auth_bp
    from .routes.interactions import bp as interactions_bp
    from .routes.role_requests import bp as role_requests_bp
    from .routes.trails import bp as trails_bp
    from .routes.users import bp as users_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")            # Ninko (register), Mateja (login, logout)
    app.register_blueprint(users_bp, url_prefix="/api/users")          # Ninko (profil)
    app.register_blueprint(role_requests_bp, url_prefix="/api/role-requests")  # Stefan
    app.register_blueprint(admin_bp, url_prefix="/api/admin")          # Stefan
    app.register_blueprint(trails_bp, url_prefix="/api/trails")        # Vanja
    app.register_blueprint(interactions_bp, url_prefix="/api/trails")  # Mateja (ocene, omiljene), Ninko (komentari)

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    return app
