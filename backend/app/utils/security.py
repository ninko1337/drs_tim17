import bcrypt


def hash_password(password: str) -> str:
    """Pretvara lozinku u bcrypt heš. U bazu ide samo ovo, nikad prava lozinka."""
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def check_password(password: str, password_hash: str) -> bool:
    """Proverava da li uneta lozinka odgovara hešu iz baze."""
    return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
