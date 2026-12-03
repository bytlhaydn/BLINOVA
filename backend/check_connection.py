import ssl
import socket
from backend.config import MQTT_HOST, MQTT_PORT, MQTT_USERNAME, MQTT_PASSWORD, CA_FILE

def main():
    if not all((MQTT_HOST, MQTT_USERNAME, MQTT_PASSWORD)):
        raise SystemExit("Missing MQTT settings in backend/.env")
    context = ssl.create_default_context(cafile=str(CA_FILE))
    context.minimum_version = ssl.TLSVersion.TLSv1_2
    with socket.create_connection((MQTT_HOST, MQTT_PORT), timeout=5) as raw:
        with context.wrap_socket(raw, server_hostname=MQTT_HOST) as secure:
            print("TLS certificate verified:", secure.version())
    print("MQTT credentials are configured; check dashboard for broker authentication and device status.")

if __name__ == "__main__":
    main()
