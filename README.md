# BLINOVA

<p align="center"><img src="frontend/public/branding/logo.png" width="300" alt="BLINOVA logo"></p>

**Intelligent Blind Spot Monitoring & IoT Control Center**

BLINOVA is an automotive IoT prototype that combines real-time radar telemetry, embedded risk assessment, physical LED warnings and a secure desktop control center.

[Download BLINOVA](https://github.com/bytlhaydn/BLINOVA/releases) · [Report an issue](https://github.com/bytlhaydn/BLINOVA/issues)

## Features

- Real-time 24 GHz radar telemetry: distance, relative speed, angle and signal strength.
- Risk scoring and automatic green, yellow and red LED warnings.
- Bidirectional MQTT communication over TLS with command acknowledgements.
- Local embedded warning logic during network interruptions.
- SQLite telemetry history and interactive monitoring dashboard.
- Password-protected control center and USB-based ESP32 provisioning.
- Windows desktop application with automated service startup.

## System architecture

![System architecture](docs/architecture/system.svg)

The system separates embedded sensing, secure transport, application processing and presentation. The ESP32 owns the immediate warning policy; the backend adds persistent history, rule evaluation and remote warning commands. Electron manages the local services and hosts the Next.js interface.

### Closed-loop data flow

![Closed-loop operation](docs/architecture/closed-loop.svg)

The radar reports targets through UART. The ESP32 selects the highest-risk target and generates telemetry approximately every 100 ms. The backend evaluates incoming measurements, records samples approximately once per second or on status changes, and publishes commands when the warning state changes. Active warnings are refreshed periodically. The ESP32 acknowledges commands and maintains its own local warning policy if connectivity is lost.

### Risk assessment

| Factor | Maximum contribution |
| --- | ---: |
| Distance | 40 |
| Relative speed | 25 |
| Movement direction | 20 |
| Target angle | 15 |

| Risk score | Backend classification | Command |
| --- | --- | --- |
| 0–29 | Low | CLEAR |
| 30–59 | Medium | CLEAR |
| 60–79 | High | HIGH |
| 80–100 | Critical | CRITICAL |

These are heuristic prototype thresholds, not validated automotive safety limits. CLEAR does not suppress a higher local warning. Remote warnings expire after approximately 1.5 seconds without refresh.

### Installation and provisioning architecture

![Installation and provisioning](docs/architecture/provisioning.svg)

The installer bundles the application runtimes. First launch creates local broker credentials and certificates. USB provisioning transfers Wi-Fi settings, broker credentials and the CA certificate to the flashed ESP32, which stores its configuration in NVS. No simulation is required or provided for live telemetry.


## Technology stack

| Layer | Technology |
| --- | --- |
| Embedded | ESP32, Arduino C++, HLK-LD2451 |
| Communication | UART, Wi-Fi, MQTT, TLS |
| Backend | Python, FastAPI, Paho MQTT |
| Database | SQLite |
| Frontend | Next.js, TypeScript, Tailwind CSS, Recharts |
| Desktop | Electron, NSIS |

## Hardware requirements

- ESP32 development board
- Hi-Link HLK-LD2451 radar module
- Green, yellow and red LEDs with suitable current-limiting resistors
- Breadboard, jumper wires and suitable regulated power supply
- USB data cable and a compatible Wi-Fi network

### Wiring reference

| Connection | ESP32 pin |
| --- | --- |
| Radar TX | GPIO16 (UART RX) |
| Radar RX | GPIO17 (UART TX) |
| Radar GND | GND |
| Green LED | GPIO26 |
| Yellow LED | GPIO27 |
| Red LED | GPIO25 |

Use appropriate LED series resistors, a regulated radar supply and a common ground. Verify the radar UART logic voltage before connecting to ESP32 GPIO; do not apply 5 V to ESP32 signal pins.

## Control center modules

| Module | Function |
| --- | --- |
| Overview | Live radar plot, risk score, LED states and connectivity |
| Telemetry | Measurement trends and packet statistics |
| MQTT Monitor | Broker traffic, topics, commands and acknowledgements |
| Database | Stored measurements and CSV export |
| Security | Authentication and TLS status |
| Architecture | System pipeline and rule explanation |
| System Logs | Operational events and diagnostics |
| Device Setup | USB detection and ESP32 configuration |

## Getting started

### Windows installation

1. Open the [Releases page](https://github.com/bytlhaydn/BLINOVA/releases) and download `BLINOVA-Setup.exe` when available.
2. Install and launch BLINOVA.
3. Create your local administrator account and sign in.
4. Flash the firmware in `firmware/blinova_iot/` to a compatible ESP32 using Arduino IDE and the required ESP32 board support and PubSubClient library.
5. Connect the ESP32 via USB and close Arduino Serial Monitor.
6. Open **Device Setup**, select the serial port, enter your Wi-Fi credentials and select the available broker address.
7. Complete provisioning and verify live radar telemetry, MQTT connectivity and LED status.

Live operation requires physical hardware. The installer does not replace the initial firmware flashing step.

## MQTT communication

| Topic | Purpose |
| --- | --- |
| `blinova_iot/telemetry` | ESP32 sensor telemetry |
| `blinova_iot/command` | Automatic warning commands |
| `blinova_iot/ack` | Device command acknowledgements |

The backend evaluates incoming telemetry, stores measurements and sends warning commands. The ESP32 retains its local warning logic independently of the network connection.

## Backend interfaces

| Interface | Purpose |
| --- | --- |
| `GET /` | API health |
| `/api/auth/setup`, `/api/auth/login`, `/api/auth/session`, `/api/auth/logout` | Local account and session lifecycle |
| `GET /api/system`, `/api/live` | System state and live telemetry |
| `GET /api/history`, `/api/database` | Stored telemetry and database status |
| `GET /api/logs`, `/api/broker/logs` | Application and broker diagnostics |
| `GET /api/device/setup`, `POST /api/device/setup` | Device discovery and provisioning |
| `/ws` | Authenticated real-time updates |

Local application ports: frontend 3000, backend 8000, MQTT TLS 8883. The frontend and backend bind to loopback in the installed application; the broker must be reachable by the ESP32 on the local network.

## Security

- MQTT authentication and TLS certificate verification.
- Local administrator authentication with salted PBKDF2 password hashing.
- Per-installation broker credentials and certificates.
- Sensitive configuration, private keys, databases and logs excluded from source control.

USB provisioning relies on physical access to the device. The local web interface uses loopback HTTP. Certificate renewal may be necessary after network address changes. This prototype has not undergone a comprehensive security audit.

## Repository structure

```text
BLINOVA/
├── backend/             FastAPI, MQTT, database and provisioning
├── broker/              Mosquitto configuration
├── electron/            Desktop launcher and installer configuration
├── firmware/            ESP32 firmware
├── frontend/            Next.js control center
├── prepare-installer.py Installer payload preparation
└── requirements-runtime.txt
```

## Validation checklist

Development-machine testing reported successful account creation, USB provisioning, Wi-Fi and TLS connection, radar telemetry, database persistence, command acknowledgements, physical LED warnings and reconnection after restart. To reproduce, use the real hardware and check each stage in the control center. Disconnect the broker to verify local warning continuity, then restore it and check reconnection.

## Known limitations

- Laboratory prototype; no real-vehicle validation or automotive certification.
- Initial firmware flashing requires Arduino IDE or an equivalent flashing workflow.
- Network address changes may require certificate renewal and device reprovisioning.
- USB provisioning is not encrypted; physical access is trusted. NVS encryption is not established by this project.
- The installer is unsigned and independent clean-machine installation remains unverified.

## Project status

Version 1.0.0 is a functional laboratory prototype developed for an IoT course project at Istanbul University. The integrated hardware and software workflow has been tested on the development computer. Independent clean-machine installation and real-vehicle validation remain pending.

**Safety notice:** BLINOVA is an experimental driver-assistance prototype, not a certified automotive safety system. It must not replace mirrors, direct observation or safe driving practices.

## Author

Beytullah Aydın · Computer Engineering, Istanbul University
