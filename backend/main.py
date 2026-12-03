
import asyncio
import sqlite3
import time

from threading import RLock
from contextlib import asynccontextmanager, closing

from fastapi import (
    FastAPI,
    Query,
    WebSocket,
    WebSocketDisconnect,
    Request,
    Response,
    HTTPException,
    Depends,
    APIRouter,
)

from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.config import (
    DB_PATH,
    MQTT_HOST,
    MQTT_PORT,
    TELEMETRY_TOPIC,
    COMMAND_TOPIC,
    ACK_TOPIC,
    DATA_TIMEOUT,
)

from backend.broker_service import get_broker_logs
from backend.system_state import system_state
from backend.mqtt_service import start_mqtt, stop_mqtt

from backend.auth import (
    init_users,
    setup_required,
    register_admin,
    COOKIE_NAME,
    SESSION_DURATION,
    authenticate,
    create_session,
    get_session,
    destroy_session,
    require_auth,
    require_allowed_origin,
    websocket_authenticated,
)


# APPLICATION LIFECYCLE

@asynccontextmanager
async def lifespan(app: FastAPI):

    system_state.add_log(
        "SYSTEM",
        "BLINOVA backend starting"
    )

    init_users()
    client = start_mqtt()

    try:
        yield
    finally:
        stop_mqtt(client)


app = FastAPI(
    title="BLINOVA Control Center",
    description="IoT Blind Spot Monitoring System",
    version="1.0.0",
    lifespan=lifespan,
)


# CORS CONFIGURATION

ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


# AUTHENTICATION CONFIGURATION

MAX_LOGIN_ATTEMPTS = 5
LOGIN_BLOCK_DURATION = 60

login_attempts = {}
login_lock = RLock()


class LoginRequest(BaseModel):

    username: str = Field(
        min_length=1,
        max_length=128
    )

    password: str = Field(
        min_length=1,
        max_length=256
    )


@app.get("/api/auth/setup")
def setup_status(response: Response):
    response.headers["Cache-Control"] = "no-store"
    return {"required": setup_required()}


@app.post("/api/auth/setup", status_code=201)
def setup_account(credentials: LoginRequest, request: Request):
    require_allowed_origin(request)
    register_admin(credentials.username, credentials.password)
    system_state.add_log("SECURITY", "Local administrator created")
    return {"created": True}


# LOGIN

@app.post("/api/auth/login")
def login(
    credentials: LoginRequest,
    request: Request,
    response: Response,
):

    require_allowed_origin(request)

    client_ip = (
        request.client.host
        if request.client
        else "unknown"
    )

    with login_lock:

        now = time.monotonic()

        expired = [
            key
            for key, value in login_attempts.items()
            if value["expires_at"] <= now
        ]

        for key in expired:
            login_attempts.pop(key, None)

        attempt = login_attempts.get(client_ip)

        if (
            attempt
            and attempt["count"] >= MAX_LOGIN_ATTEMPTS
        ):

            remaining = max(
                1,
                int(attempt["expires_at"] - now) + 1
            )

            raise HTTPException(
                status_code=429,
                detail="Too many login attempts",
                headers={
                    "Retry-After": str(remaining)
                },
            )

        valid = authenticate(
            credentials.username,
            credentials.password,
        )

        if not valid:

            count = (
                attempt["count"] + 1
                if attempt
                else 1
            )

            login_attempts[client_ip] = {
                "count": count,
                "expires_at": (
                    time.monotonic()
                    + LOGIN_BLOCK_DURATION
                ),
            }

            system_state.add_log(
                "SECURITY",
                "Web authentication failed"
            )

            raise HTTPException(
                status_code=401,
                detail="Invalid username or password",
            )

        login_attempts.pop(client_ip, None)

    old_token = request.cookies.get(COOKIE_NAME)

    destroy_session(old_token)

    token = create_session(
        credentials.username
    )

    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        max_age=SESSION_DURATION,
        httponly=True,
        secure=False,
        samesite="strict",
        path="/",
    )

    response.headers["Cache-Control"] = "no-store"

    system_state.add_log(
        "SECURITY",
        "Web authentication successful"
    )

    return {
        "authenticated": True,
        "username": credentials.username,
    }


# SESSION CHECK

@app.get("/api/auth/session")
def session_info(
    response: Response,
    session: dict = Depends(require_auth),
):

    response.headers["Cache-Control"] = "no-store"

    return {
        "authenticated": True,
        "username": session["username"],
    }


# LOGOUT

@app.post("/api/auth/logout")
def logout(
    request: Request,
    response: Response,
):

    require_allowed_origin(request)

    token = request.cookies.get(COOKIE_NAME)

    destroy_session(token)

    response.delete_cookie(
        key=COOKIE_NAME,
        path="/",
        httponly=True,
        secure=False,
        samesite="strict",
    )

    response.headers["Cache-Control"] = "no-store"

    system_state.add_log(
        "SECURITY",
        "Web user logged out"
    )

    return {
        "authenticated": False,
        "message": "Logout successful",
    }


# PROTECTED API ROUTER

protected_api = APIRouter(
    dependencies=[Depends(require_auth)]
)


# LIVE SYSTEM SNAPSHOT

def get_live_state():

    state = system_state.snapshot()

    age = state["data_age_ms"]

    state["device_online"] = (
        state["mqtt_connected"]
        and age is not None
        and age <= DATA_TIMEOUT * 1000
    )

    state["radar_online"] = (
        state["device_online"]
        and (state["telemetry"] or {}).get(
            "radar_online"
        ) is True
    )

    if not state["mqtt_connected"]:

        state["risk_status"] = "DISCONNECTED"

    elif not state["device_online"]:

        state["risk_status"] = (
            "WAITING"
            if age is None
            else "STALE"
        )

    return state


# SYSTEM HEALTH

@app.get("/")
def root():

    return {
        "system": "BLINOVA",
        "version": "1.0.0",
        "api_status": "ONLINE",
    }


# SYSTEM INFORMATION

@protected_api.get("/api/system")
def system_info():

    state = get_live_state()

    return {
        "system": "BLINOVA",
        "backend": "FastAPI",
        "protocol": "MQTT",
        "broker_host": MQTT_HOST,
        "broker_port": MQTT_PORT,
        "mqtt_connected": state["mqtt_connected"],
        "tls_active": state["tls_active"],
        "device_online": state["device_online"],
        "radar_online": state["radar_online"],
        "database": "SQLite",
        "database_exists": DB_PATH.exists(),
        "web_authentication": True,
        "topics": {
            "telemetry": TELEMETRY_TOPIC,
            "command": COMMAND_TOPIC,
            "ack": ACK_TOPIC,
        },
    }


# LIVE TELEMETRY

@protected_api.get("/api/live")
def live_data():

    return get_live_state()


# SYSTEM EVENT LOGS

@protected_api.get("/api/logs")
def system_logs(
    limit: int = Query(100, ge=1, le=500)
):

    return system_state.snapshot()["logs"][:limit]


# DATABASE HISTORY

@protected_api.get("/api/history")
def history(
    limit: int = Query(100, ge=1, le=1000)
):

    with closing(sqlite3.connect(DB_PATH)) as conn:

        conn.row_factory = sqlite3.Row

        rows = conn.execute(
            """
            SELECT *
            FROM telemetry
            ORDER BY id DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()

        return [dict(row) for row in rows]


# DATABASE STATISTICS

@protected_api.get("/api/database")
def database_info():

    with closing(sqlite3.connect(DB_PATH)) as conn:

        total = conn.execute(
            "SELECT COUNT(*) FROM telemetry"
        ).fetchone()[0]

        return {
            "database": "SQLite",
            "total_records": total,
            "size_bytes": DB_PATH.stat().st_size,
        }


# MOSQUITTO BROKER LOGS

@protected_api.get("/api/broker/logs")
def broker_logs(
    limit: int = Query(100, ge=1, le=1000)
):

    return get_broker_logs(limit)


# REGISTER PROTECTED ENDPOINTS

from backend.device_setup import ports, addresses, configure

class DeviceSetupRequest(BaseModel):
    port: str = Field(max_length=128)
    ssid: str = Field(max_length=32)
    password: str = Field(max_length=63)
    host: str = Field(max_length=64)

@protected_api.get("/api/device/setup")
def device_options():
    return {"ports": ports(), "hosts": addresses()}

@protected_api.post("/api/device/setup")
def device_setup(body: DeviceSetupRequest, request: Request):
    require_allowed_origin(request)
    try:
        device = configure(body.port, body.ssid, body.password, body.host)
    except ValueError as error:
        raise HTTPException(400, str(error)) from None
    system_state.add_log("SYSTEM", "Device configuration saved via USB")
    return {"device_id": device}

app.include_router(protected_api)


# REAL-TIME WEBSOCKET

@app.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket
):

    if not websocket_authenticated(websocket):

        system_state.add_log(
            "SECURITY",
            "Unauthorized WebSocket rejected"
        )

        await websocket.close(code=1008)

        return

    token = websocket.cookies.get(COOKIE_NAME)

    await websocket.accept()

    system_state.add_log(
        "WEB",
        "Authenticated WebSocket connected"
    )

    try:

        while True:

            if get_session(token) is None:

                system_state.add_log(
                    "SECURITY",
                    "WebSocket session expired or revoked"
                )

                await websocket.close(code=1008)

                break

            state = get_live_state()

            await websocket.send_json(state)

            await asyncio.sleep(0.1)

    except (WebSocketDisconnect, OSError):

        pass

    finally:

        system_state.add_log(
            "WEB",
            "WebSocket client disconnected"
        )
