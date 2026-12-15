from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from datetime import datetime, timezone
import os
from dotenv import load_dotenv

try:
    from config import logger
    from routes import (
        auth_router, user_router, apps_router, files_router, folders_router,
        payments_router, epk_router, notifications_router, ai_router,
        public_router, crm_router, admin_router, geo_router, pricing_router,
        careers_router,
        sso_router, sso_api_router, wizard_router, strategies_router, channels_router, avatar_router, cms_router,
        distro_router, hosting_router, crm_smart_router, personas_router, support_router, social_ai_router, brandkit_router, affiliates_router, contracts_router, invoices_router, events_api_router, grants_router, sentinel_router, seo_router, marketplace_router, connect_router, billing_router,
    )
except ModuleNotFoundError:
    from backend.config import logger
    from backend.routes import (
        auth_router, user_router, apps_router, files_router, folders_router,
        payments_router, epk_router, notifications_router, ai_router,
        public_router, crm_router, admin_router, geo_router, pricing_router,
        careers_router,
        sso_router, sso_api_router, wizard_router, strategies_router, channels_router, avatar_router, cms_router,
        distro_router, hosting_router, crm_smart_router, personas_router, support_router, social_ai_router, brandkit_router, affiliates_router, contracts_router, invoices_router, events_api_router, grants_router, sentinel_router, seo_router, marketplace_router, connect_router, billing_router,
    )

load_dotenv()

app = FastAPI(title="Intermaven API", version="1.0.0")

# CORS: allow frontend origins explicitly for local dev and production SSO to succeed
_default_origins = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002",
    "http://localhost:3004",
    "http://localhost:3005",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
    "http://127.0.0.1:3002",
    "http://127.0.0.1:3004",
    "http://127.0.0.1:3005",
    "https://intermaven.io",
    "https://www.intermaven.io",
    "https://api.intermaven.io",
    "https://intermaven.onrender.com",
    "https://tunemavens.com",
    "https://www.tunemavens.com",
]
_extra_origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()]
_allow_origins = list(dict.fromkeys(_default_origins + _extra_origins))

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allow_origins,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:[0-9]+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def check_maintenance_mode(request: Request, call_next):
    # Bypass health checks and admin paths
    if request.url.path.startswith("/api/admin") or request.url.path in ["/api/health", "/api/health/db"]:
        return await call_next(request)
    
    try:
        from config import db as _db
        if _db is not None:
            settings = _db.system_settings.find_one({"key": "global"}) or {}
            if settings.get("maintenance_mode", False):
                return JSONResponse(
                    status_code=503,
                    content={"detail": "System is undergoing maintenance. Please try again later."},
                    headers={"Access-Control-Allow-Origin": "*"}
                )
    except Exception:
        pass
        
    return await call_next(request)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer-when-downgrade"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    response.headers["Cross-Origin-Resource-Policy"] = "same-origin"
    if request.url.scheme == "https":
        response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains; preload"
    return response

@app.exception_handler(Exception)
async def log_exceptions(request: Request, exc: Exception):
    logger.exception("Unhandled exception on %s %s", request.method, request.url)
    # CRITICAL: include CORS headers on error responses so browsers don't mask
    # backend 500s as CORS failures. Starlette skips CORSMiddleware for
    # exception_handler responses, so we add the headers manually here.
    origin = request.headers.get("origin", "*")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
        headers={
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Credentials": "false",
            "Vary": "Origin",
        },
    )


@app.get("/api/health/db")
async def health_db():
    """Diagnostic: confirms the MongoDB connection is alive. Returns 503 with the real error if down."""
    try:
        from config import db as _db, DB_STARTUP_ERROR as _startup_err, MONGO_URL as _mongo_url, DB_NAME as _db_name
    except Exception:
        from backend.config import db as _db, DB_STARTUP_ERROR as _startup_err, MONGO_URL as _mongo_url, DB_NAME as _db_name

    # Mask the password in MONGO_URL for safe display
    safe_url = "<not set>"
    if _mongo_url:
        try:
            # mongodb+srv://user:pass@host/db?... -> mask the :pass@
            scheme, rest = _mongo_url.split("://", 1)
            if "@" in rest and ":" in rest.split("@", 1)[0]:
                userpass, hostpart = rest.split("@", 1)
                user = userpass.split(":", 1)[0]
                safe_url = f"{scheme}://{user}:***@{hostpart}"
            else:
                safe_url = f"{scheme}://{rest[:30]}..."
        except Exception:
            safe_url = "<unparseable>"

    if _db is None:
        from fastapi.responses import JSONResponse as _JR
        return _JR(status_code=503, content={
            "status": "db_unavailable",
            "startup_error": _startup_err or "Unknown (db is None but no error captured)",
            "mongo_url_masked": safe_url,
            "db_name": _db_name,
            "hint": "If you see 'ServerSelectionTimeoutError' → IP whitelist; 'authentication failed' → wrong username/password; 'name resolution failed' → wrong cluster host or missing dnspython.",
        })
    try:
        _db.command("ping")
        return {"status": "ok", "db": "connected", "db_name": _db_name}
    except Exception as e:
        from fastapi.responses import JSONResponse as _JR
        return _JR(status_code=503, content={"status": "db_unavailable", "detail": f"{type(e).__name__}: {str(e)}"})

app.include_router(auth_router)
app.include_router(user_router)
app.include_router(apps_router)
app.include_router(files_router)
app.include_router(folders_router)
app.include_router(payments_router)
app.include_router(epk_router)
app.include_router(notifications_router)
app.include_router(ai_router)
app.include_router(public_router)
app.include_router(careers_router)
app.include_router(crm_router)
app.include_router(admin_router)
app.include_router(geo_router)
app.include_router(pricing_router)
app.include_router(sso_router)
app.include_router(sso_api_router)
app.include_router(wizard_router)
app.include_router(strategies_router)
app.include_router(channels_router)
app.include_router(avatar_router)
app.include_router(cms_router)
app.include_router(distro_router)
app.include_router(hosting_router)
app.include_router(crm_smart_router)
app.include_router(personas_router)
app.include_router(support_router)
app.include_router(social_ai_router)
app.include_router(brandkit_router)
app.include_router(affiliates_router)
app.include_router(contracts_router)
app.include_router(invoices_router)
app.include_router(events_api_router)
app.include_router(grants_router)
app.include_router(sentinel_router)
app.include_router(seo_router)
app.include_router(marketplace_router)
app.include_router(connect_router)
app.include_router(billing_router)

# ============== SEED CURATED CONTENT ==============
try:
    from seed_strategies import seed_curated_strategies
    from seed_cms_keys import seed_default_cms_keys
    from routes.seo import seed_default_seo
    seed_curated_strategies()
    seed_default_cms_keys()
    seed_default_seo()
except Exception as _seed_err:
    import logging
    logging.warning(f"Curated strategy seed skipped: {_seed_err}")

# ============== HEALTH CHECK ==============

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "Intermaven API",
        "commit": os.environ.get("RENDER_GIT_COMMIT", "local"),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8005))
    uvicorn.run(app, host="0.0.0.0", port=port)

