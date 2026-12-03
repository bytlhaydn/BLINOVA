import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(os.environ.get("BLINOVA_DATA_ROOT", Path(__file__).resolve().parents[1]))

load_dotenv(BASE_DIR / "backend" / ".env", override=bool(os.getenv("BLINOVA_DATA_ROOT")))

# MQTT Configuration
MQTT_HOST = os.getenv("MQTT_HOST")
MQTT_PORT = int(os.getenv("MQTT_PORT", "8883"))
MQTT_USERNAME = os.getenv("MQTT_USERNAME")
MQTT_PASSWORD = os.getenv("MQTT_PASSWORD")

# MQTT Topics
TELEMETRY_TOPIC = os.getenv("MQTT_TELEMETRY_TOPIC", "blinova_iot/telemetry")
COMMAND_TOPIC = os.getenv("MQTT_COMMAND_TOPIC", "blinova_iot/command")
ACK_TOPIC = os.getenv("MQTT_ACK_TOPIC", "blinova_iot/ack")

# File Paths
CA_FILE = BASE_DIR / "broker" / "certs" / "ca.crt"
DB_PATH = BASE_DIR / "data" / "blinova.db"
BROKER_CONFIG = BASE_DIR / "broker" / "mosquitto.conf"

BROKER_EXE = Path(os.getenv("BLINOVA_MOSQUITTO") or str(Path(os.getenv("ProgramFiles", "")) / "mosquitto" / "mosquitto.exe"))

# System Configuration
DATA_TIMEOUT = 2.0
SAVE_INTERVAL = 1.0
COMMAND_INTERVAL = 1.0

# Risk Thresholds
MEDIUM_RISK = 30
HIGH_RISK = 60
CRITICAL_RISK = 80