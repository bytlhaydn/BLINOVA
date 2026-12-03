
import sqlite3
from contextlib import closing
from backend.config import DB_PATH




def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(DB_PATH)) as conn, conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS telemetry (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                distance INTEGER,
                speed INTEGER,
                angle INTEGER,
                snr INTEGER,
                risk INTEGER,
                state TEXT,
                radar_online INTEGER,
                led_mode TEXT,
                green_led INTEGER,
                yellow_led INTEGER,
                red_led INTEGER
            )
        """)

    print("BLINOVA database ready!")


def save_data(data):
    with closing(sqlite3.connect(DB_PATH)) as conn, conn:
        conn.execute("""
            INSERT INTO telemetry (
                distance, speed, angle, snr,
                risk, state, radar_online, led_mode,
                green_led, yellow_led, red_led
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data.get("distance"),
            data.get("speed"),
            data.get("angle"),
            data.get("snr"),
            data.get("risk"),
            data.get("state"),
            data.get("radar_online"),
            data.get("led_mode"),
            data.get("green_led"),
            data.get("yellow_led"),
            data.get("red_led")
        ))


if __name__ == "__main__":
    init_db()
