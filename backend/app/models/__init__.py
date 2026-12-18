# Svi modeli se uvoze ovde, da bi ih Flask-Migrate video kad pravi migracije.
# Novi model = novi import ovde.
from .interaction import Comment, Favorite, Rating
from .trail import Trail, TrailStep
from .user import RoleRequest, User

__all__ = ["User", "RoleRequest", "Trail", "TrailStep", "Rating", "Favorite", "Comment"]
