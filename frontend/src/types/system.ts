
export interface Telemetry {
    device_id?: string;
    timestamp: number;
    radar_online: boolean;
    state: string;
    distance: number | null;
    speed: number | null;
    angle: number | null;
    snr: number | null;
    risk: number | null;
    risk_level: string | null;
    raw_direction: number | null;
    led_mode: string;
    led_on: boolean;
    warning_mode: string;
    green_led: boolean;
    yellow_led: boolean;
    red_led: boolean;
    target_packets: number;
    empty_packets: number;
    invalid_packets: number;
}

export interface SystemLog {
    timestamp: string | null;
    type: string;
    message: string;
}

export interface Counters {
    rx: number;
    tx: number;
    ack: number;
    sql: number;
    errors: number;
}

export interface SystemState {
    system: string;
    uptime_seconds: number;
    mqtt_connected: boolean;
    tls_active: boolean;
    device_online: boolean;
    radar_online: boolean;
    telemetry: Telemetry | null;
    data_age_ms: number | null;
    risk_status: string;
    last_command: string | null;
    last_ack: string | null;
    counters: Counters;
    logs: SystemLog[];
}

export interface DatabaseInfo {
    database: string;
    total_records: number;
    size_bytes: number;
}

export interface HistoryRecord {
    id: number;
    timestamp: string | number;
    distance: number | null;
    speed: number | null;
    angle: number | null;
    risk: number | null;
    state: string;
}

export interface SystemInfo {
    system: string;
    backend: string;
    protocol: string;
    broker_host: string;
    broker_port: number;
    mqtt_connected: boolean;
    tls_active: boolean;
    device_online: boolean;
    radar_online: boolean;
    database: string;
    database_exists: boolean;
    topics: {
        telemetry: string;
        command: string;
        ack: string;
    };
}
