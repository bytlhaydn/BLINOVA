
import re
from collections import deque
from backend.config import BASE_DIR

LOG_FILE = BASE_DIR / "broker" / "mosquitto.log"


def classify_log(message):
    text = message.lower()

    if "error" in text or "not authorised" in text:
        return "ERROR"

    if "terminating" in text:
        return "STOP"

    if "new client connected" in text:
        return "CONNECT"

    if "disconnected" in text or "closed its connection" in text:
        return "DISCONNECT"

    if "received publish" in text:
        return "RX"

    if "sending publish" in text:
        return "TX"

    if "subscribe" in text:
        return "SUBSCRIBE"

    if "running" in text or "starting" in text:
        return "START"

    return "SYSTEM"


def parse_log(line):
    line = line.strip()

    match = re.match(
        r"^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}):\s*(.*)$",
        line
    )

    if match:
        timestamp = match.group(1)
        message = match.group(2)
    else:
        timestamp = None
        message = line

    return {
        "timestamp": timestamp,
        "type": classify_log(message),
        "message": message
    }


def get_broker_logs(limit=100):
    limit = max(1, min(limit, 1000))

    if not LOG_FILE.exists():
        return []

    with LOG_FILE.open(
        "r",
        encoding="utf-8",
        errors="replace"
    ) as file:
        lines = deque(file, maxlen=limit)

    return [
        parse_log(line)
        for line in lines
        if line.strip()
    ]


if __name__ == "__main__":
    print("[SYSTEM] BLINOVA Broker Monitor")
    print(f"[SYSTEM] Log file: {LOG_FILE}")
    print("-" * 60)

    for log in get_broker_logs(30):
        print(
            f"[{log['timestamp']}] "
            f"[{log['type']}] "
            f"{log['message']}"
        )
