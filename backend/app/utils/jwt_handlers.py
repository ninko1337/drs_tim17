"""Poruke koje backend vraća kad nešto nije u redu sa tokenom.

Bez ovoga Flask-JWT-Extended vraća {"msg": "..."} na engleskom,
a mi svuda koristimo {"message": "..."}.
"""
from app.extensions import redis_client

def register_jwt_handlers(jwt):
    @jwt.unauthorized_loader
    def missing_token(reason):
        return {"message": "Morate biti prijavljeni."}, 401

    @jwt.invalid_token_loader
    def invalid_token(reason):
        return {"message": "Neispravan token."}, 401

    @jwt.expired_token_loader
    def expired_token(jwt_header, jwt_payload):
        return {"message": "Sesija je istekla, prijavite se ponovo."}, 401

    @jwt.revoked_token_loader
    def revoked_token(jwt_header, jwt_payload):
        # Koristi se kad Mateja doda crnu listu tokena (logout)
        return {"message": "Odjavljeni ste, prijavite se ponovo."}, 401

    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(jwt_header, jwt_payload):
        jti = jwt_payload["jti"]

        return redis_client.exists(f"jwt_blacklist:{jti}") > 0
