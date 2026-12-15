from .auth import router as auth_router
from .user import router as user_router, apps_router
from .files import router as files_router
from .folders import router as folders_router
from .payments import router as payments_router
from .epk import epk_router
from .notifications import router as notifications_router
from .ai import router as ai_router
from .public import router as public_router
from .careers import router as careers_router
from .crm import router as crm_router
from .admin import router as admin_router
from .geo import router as geo_router
from .pricing import router as pricing_router
from .sso import router as sso_router, sso_api_router
from .wizard import router as wizard_router
from .strategies import router as strategies_router
from .channels import router as channels_router
from .avatar import router as avatar_router
from .cms import router as cms_router
from .distro import router as distro_router
from .hosting import router as hosting_router
from .crm_smart import router as crm_smart_router
from .personas import router as personas_router
from .support import router as support_router
from .social_ai import router as social_ai_router
from .brandkit import router as brandkit_router
from .affiliates import router as affiliates_router
from .contracts import router as contracts_router
from .invoices import router as invoices_router
from .events_router import router as events_api_router
from .grants import router as grants_router
from .sentinel import router as sentinel_router
from .seo import router as seo_router
from .marketplace import router as marketplace_router
from .connect import router as connect_router
from .billing import router as billing_router

__all__ = [
    "auth_router",
    "user_router",
    "apps_router",
    "files_router",
    "folders_router",
    "payments_router",
    "epk_router",
    "notifications_router",
    "ai_router",
    "public_router",
    "careers_router",
    "crm_router",
    "crm_smart_router",
    "admin_router",
    "geo_router",
    "pricing_router",
    "sso_router",
    "sso_api_router",
    "wizard_router",
    "strategies_router",
    "channels_router",
    "avatar_router",
    "cms_router",
    "distro_router",
    "hosting_router",
    "personas_router",
    "support_router",
    "social_ai_router",
    "brandkit_router",
    "affiliates_router",
    "contracts_router",
    "invoices_router",
    "events_api_router",
    "grants_router",
    "sentinel_router",
    "seo_router",
    "connect_router",
    "billing_router",
]
