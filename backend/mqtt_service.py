
import ssl
import json
import time
import sqlite3
import paho.mqtt.client as mqtt

from backend.database import init_db, save_data
from backend.risk_engine import evaluate_risk
from backend.system_state import system_state

from backend.config import (
    MQTT_HOST,
    MQTT_PORT,
    MQTT_USERNAME,
    MQTT_PASSWORD,
    CA_FILE,
    TELEMETRY_TOPIC,
    COMMAND_TOPIC,
    ACK_TOPIC,
    COMMAND_INTERVAL,
    SAVE_INTERVAL
)


last_command = None
last_command_time = 0
last_save = 0
last_status = None


def log(category, message):
    print(f"[{category}] {message}")
    system_state.add_log(category, message)


# MQTT CONNECTION

def on_connect(client, userdata, flags, reason_code, properties):
    global last_command, last_command_time
    global last_save, last_status

    last_command = None
    last_command_time = 0
    last_save = 0
    last_status = None

    if reason_code == 0:
        system_state.set_connection(True)

        log("MQTT", "Connected successfully")
        log("TLS", "Secure connection established")
        log("SECURITY", "MQTT authentication successful")

        client.subscribe(TELEMETRY_TOPIC)
        client.subscribe(ACK_TOPIC)

        log("SUBSCRIBE", TELEMETRY_TOPIC)
        log("SUBSCRIBE", ACK_TOPIC)

    else:
        system_state.set_connection(False)
        system_state.record_error(
            f"Connection failed: {reason_code}"
        )


# MQTT DISCONNECTION

def on_disconnect(client, userdata, flags, reason_code, properties):
    system_state.set_connection(False)
    log("DISCONNECT", str(reason_code))


# MQTT MESSAGE PROCESSING

def on_message(client, userdata, message):
    global last_command, last_command_time
    global last_save, last_status

    payload = message.payload.decode(
        "utf-8",
        errors="replace"
    )

    if message.topic == TELEMETRY_TOPIC:

        try:
            if message.retain:
                return

            data = json.loads(payload)

            if not isinstance(data, dict):
                raise ValueError("Invalid telemetry")

            if type(data.get("radar_online")) is not bool:
                raise ValueError("Invalid radar status")

            status, command = evaluate_risk(data)
            now = time.monotonic()

            system_state.update_telemetry(data, status)

            log(
                "RX",
                f"Telemetry | Risk: {data.get('risk')} "
                f"| State: {data.get('state')}"
            )

            if status != last_status:
                log(
                    "RULE",
                    f"Risk: {data.get('risk')} "
                    f"| Status: {status}"
                )

            # AUTOMATIC COMMAND

            if (
                command != last_command
                or (
                    command != "CLEAR"
                    and now - last_command_time >= COMMAND_INTERVAL
                )
            ):

                result = client.publish(
                    COMMAND_TOPIC,
                    command,
                    retain=False
                )

                if result.rc == mqtt.MQTT_ERR_SUCCESS:
                    last_command = command
                    last_command_time = now

                    system_state.update_command(command)

                    log(
                        "TX",
                        f"Command queued: {command}"
                    )

                else:
                    system_state.record_error(
                        "Command publish failed"
                    )

            # DATABASE STORAGE

            if (
                now - last_save >= SAVE_INTERVAL
                or status != last_status
            ):

                try:
                    save_data(data)

                    last_save = now
                    last_status = status

                    system_state.record_saved()

                    log(
                        "SQL",
                        "Telemetry saved to SQLite"
                    )

                except sqlite3.Error as error:
                    system_state.record_error(
                        f"SQLite: {error}"
                    )

        except (ValueError, TypeError) as error:
            system_state.record_error(
                f"Invalid telemetry: {error}"
            )

    elif message.topic == ACK_TOPIC:

        if message.retain:
            return

        system_state.update_ack(payload)
        log("ACK", payload)


# SECURE MQTT CLIENT

def create_client():

    client = mqtt.Client(
        mqtt.CallbackAPIVersion.VERSION2,
        client_id="BLINOVA_BACKEND"
    )

    client.username_pw_set(
        MQTT_USERNAME,
        MQTT_PASSWORD
    )

    context = ssl.create_default_context(
        cafile=str(CA_FILE)
    )

    context.minimum_version = ssl.TLSVersion.TLSv1_2

    client.tls_set_context(context)
    client.tls_insecure_set(False)

    client.on_connect = on_connect
    client.on_disconnect = on_disconnect
    client.on_message = on_message

    client.reconnect_delay_set(
        min_delay=1,
        max_delay=10
    )

    return client


# BACKGROUND SERVICE

def start_mqtt():

    init_db()

    log("SYSTEM", "SQLite database initialized")

    client = create_client()

    log(
        "SYSTEM",
        f"Connecting to MQTT {MQTT_HOST}:{MQTT_PORT}"
    )

    client.connect_async(
        MQTT_HOST,
        MQTT_PORT,
        60
    )

    client.loop_start()

    return client


def stop_mqtt(client):

    client.disconnect()
    client.loop_stop()

    system_state.set_connection(False)

    log("SYSTEM", "MQTT service stopped")


# STANDALONE TEST

if __name__ == "__main__":

    client = start_mqtt()

    try:
        while True:
            time.sleep(1)

    except KeyboardInterrupt:
        pass

    finally:
        stop_mqtt(client)
