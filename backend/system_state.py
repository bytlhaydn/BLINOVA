
import time
from datetime import datetime, timezone
from collections import deque
from threading import RLock
from copy import deepcopy


class SystemState:

    def __init__(self):
        self.lock = RLock()
        self.started_at = time.monotonic()

        self.mqtt_connected = False
        self.tls_active = False

        self.telemetry = None
        self.last_telemetry_time = None

        self.risk_status = "WAITING"
        self.last_command = None
        self.last_ack = None

        self.counters = {
            "rx": 0,
            "tx": 0,
            "ack": 0,
            "sql": 0,
            "errors": 0
        }

        self.logs = deque(maxlen=500)

    def add_log(self, category, message):

        with self.lock:
            self.logs.appendleft({
                "timestamp": datetime.now(
                    timezone.utc
                ).isoformat(),
                "type": category,
                "message": message
            })

    def set_connection(self, connected):

        with self.lock:
            self.mqtt_connected = connected
            self.tls_active = connected

            if not connected:
                self.risk_status = "DISCONNECTED"
                self.last_command = None
                self.last_ack = None
                self.telemetry = None
                self.last_telemetry_time = None

    def update_telemetry(self, data, status):

        with self.lock:
            self.telemetry = deepcopy(data)
            self.last_telemetry_time = time.monotonic()
            self.risk_status = status
            self.counters["rx"] += 1

    def update_command(self, command):

        with self.lock:
            self.last_command = command
            self.last_ack = None
            self.counters["tx"] += 1

    def update_ack(self, ack):

        with self.lock:
            self.last_ack = ack
            self.counters["ack"] += 1

    def record_saved(self):

        with self.lock:
            self.counters["sql"] += 1

    def record_error(self, message):

        with self.lock:
            self.counters["errors"] += 1
            self.add_log("ERROR", message)

    def snapshot(self):

        with self.lock:

            data_age = None

            if self.last_telemetry_time is not None:
                data_age = round(
                    (time.monotonic()
                     - self.last_telemetry_time) * 1000
                )

            return {
                "system": "BLINOVA",
                "uptime_seconds": round(
                    time.monotonic() - self.started_at
                ),
                "mqtt_connected": self.mqtt_connected,
                "tls_active": self.tls_active,
                "telemetry": deepcopy(self.telemetry),
                "data_age_ms": data_age,
                "risk_status": self.risk_status,
                "last_command": self.last_command,
                "last_ack": self.last_ack,
                "counters": dict(self.counters),
                "logs": deepcopy(list(self.logs))
            }


system_state = SystemState()
