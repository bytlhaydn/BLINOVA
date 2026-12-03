from backend.config import (
    MEDIUM_RISK,
    HIGH_RISK,
    CRITICAL_RISK
)


def evaluate_risk(data):
    risk = data.get("risk")
    state = data.get("state")

    if data.get("radar_online") is not True:
        return "SENSOR_OFFLINE", "CLEAR"

    if state not in ("APPROACHING", "MOVING_AWAY"):
        return "NO_ACTIVE_TARGET", "CLEAR"

    if type(risk) is not int or not 0 <= risk <= 100:
        raise ValueError("Invalid risk score")

    if risk >= CRITICAL_RISK:
        return "CRITICAL", "CRITICAL"

    if risk >= HIGH_RISK:
        return "HIGH", "HIGH"

    if risk >= MEDIUM_RISK:
        return "MEDIUM", "CLEAR"

    return "LOW", "CLEAR"