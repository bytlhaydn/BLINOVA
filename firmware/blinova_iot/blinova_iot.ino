#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <time.h>
#include <PubSubClient.h>
#include <Preferences.h>
Preferences prefs;
String ssid, wifiPass, brokerHost, brokerUser, brokerPass, ca;
String deviceId;
String inputLine;
bool overflowLine=false;
String decodeHex(const String &v) {
  String result;
  if(v.length()%2) return "";
  for(unsigned i=0;i<v.length();i+=2){
    char pair[3]={v[i],v[i+1],0};
    if(!isxdigit(pair[0]) || !isxdigit(pair[1])) return "";
    result += (char)strtol(pair,nullptr,16);
  }
  return result;
}
void provisioningLoop(){
  for(int count=0;count<128 && Serial.available();count++){
    char c=Serial.read();
    if(c=='\r') continue;
    if(c!='\n') { if(inputLine.length()<10000 && !overflowLine) inputLine+=c; else overflowLine=true; continue; }
    if(overflowLine){inputLine="";overflowLine=false;continue;}
    if(inputLine=="BLINOVA_HELLO") Serial.println("BLINOVA_DEVICE_V1:"+deviceId);
    else if(inputLine.startsWith("BLINOVA_CONFIG:")){
      String fields[6]; int pos=15; bool valid=true;
      for(int i=0;i<6;i++){int end=i==5?inputLine.length():inputLine.indexOf(':',pos);if(end<pos){valid=false;break;}fields[i]=decodeHex(inputLine.substring(pos,end));pos=end+1;}
      if(valid && fields[0].length()>0 && fields[0].length()<=32 && fields[1].length()<=63 && fields[2].length()>0 && fields[2].length()<64 && fields[3].length()>0 && fields[4].length()>0 && fields[5].startsWith("-----BEGIN CERTIFICATE-----")){
        // Single NVS blob prevents partially updated credentials.
        if(prefs.putString("config",inputLine.substring(15))>0){Serial.println("BLINOVA_CONFIG_SAVED");Serial.flush();ESP.restart();}
      }
      Serial.println("BLINOVA_CONFIG_ERROR");
    }
    inputLine="";
  }
}
WiFiClientSecure network;
PubSubClient mqtt(network);
SemaphoreHandle_t telemetryMutex;
String latestTelemetry;
portMUX_TYPE commandMux = portMUX_INITIALIZER_UNLOCKED;
int remoteRisk = 0;
unsigned long remoteTime = 0;
bool remoteValid = false;

void onCommand(char* topic, byte* payload, unsigned int length) {
  if (strcmp(topic, "blinova_iot/command") != 0) return;
  int level;
  if (length == 4 && memcmp(payload, "HIGH", 4) == 0) level = 60;
  else if (length == 8 && memcmp(payload, "CRITICAL", 8) == 0) level = 80;
  else if (length == 5 && memcmp(payload, "CLEAR", 5) == 0) level = 0;
  else return;
  portENTER_CRITICAL(&commandMux);
  remoteRisk = level;
  remoteTime = millis();
  remoteValid = true;
  portEXIT_CRITICAL(&commandMux);
  mqtt.publish("blinova_iot/ack", "COMMAND_ACCEPTED");
}

int getRemoteRisk() {
  portENTER_CRITICAL(&commandMux);
  int risk = remoteValid && millis() - remoteTime < 1500 ? remoteRisk : 0;
  portEXIT_CRITICAL(&commandMux);
  return risk;
}

void networkTask(void* arg) {
  unsigned long lastAttempt = 0;
  bool timeStarted = false;
  for (;;) {
    if (WiFi.status() == WL_CONNECTED) {
      if (!timeStarted) {
        configTime(0, 0, "pool.ntp.org", "time.google.com");
        timeStarted = true;
      }
      if (time(nullptr) < 1700000000) {
        vTaskDelay(pdMS_TO_TICKS(500));
        continue;
      }
      if (!mqtt.connected() && millis() - lastAttempt >= 3000) {
        lastAttempt = millis();
        if (mqtt.connect("BLINOVA_ESP32", brokerUser.c_str(), brokerPass.c_str())) {
          mqtt.subscribe("blinova_iot/command");
          Serial.println("MQTT TLS CONNECTED");
        } else {
          Serial.printf("MQTT TLS connection failed: %d\n", mqtt.state());
        }
      }
      if (mqtt.connected()) {
        mqtt.loop();
        String payload;
        if (xSemaphoreTake(telemetryMutex, pdMS_TO_TICKS(5)) == pdTRUE) {
          payload = latestTelemetry;
          latestTelemetry = "";
          xSemaphoreGive(telemetryMutex);
        }
        if (payload.length()) mqtt.publish("blinova_iot/telemetry", payload.c_str());
      }
    }
    vTaskDelay(pdMS_TO_TICKS(20));
  }
}

HardwareSerial Radar(2);

// ==================== PIN CONFIGURATION ====================

#define RX_PIN 16
#define TX_PIN 17

#define GREEN_LED  26
#define YELLOW_LED 27
#define RED_LED    25

// ==================== SYSTEM CONFIGURATION ====================

const unsigned long TARGET_TIMEOUT = 500;
const unsigned long PRESENCE_TIMEOUT = 2000;
const unsigned long RADAR_TIMEOUT = 4000;
const unsigned long JSON_INTERVAL = 100;

// Direction mapping: LD2451 protocol V1.03
const uint8_t DIR_APPROACHING = 0;
const uint8_t DIR_MOVING_AWAY = 1;

// ==================== RADAR BUFFER ====================

uint8_t buffer[512];
int bufferSize = 0;

// ==================== PACKET COUNTERS ====================

unsigned long emptyPackets = 0;
unsigned long targetPackets = 0;
unsigned long invalidPackets = 0;

unsigned long lastValidPacket = 0;
unsigned long lastTargetTime = 0;
unsigned long lastJSON = 0;

bool hasValidPacket = false;
bool hasTarget = false;

// ==================== LED STATES ====================

bool greenState = false;
bool yellowState = false;
bool redState = false;

// ==================== TARGET DATA ====================

int lastDistance = 0;
int lastAngle = 0;
int lastSpeed = 0;
int lastDirection = 0;
int lastSNR = 0;
int lastRiskScore = 0;

// ==================== RADAR STATUS ====================

bool radarOnline() {
  return hasValidPacket &&
         millis() - lastValidPacket < RADAR_TIMEOUT;
}

// ==================== TRACKING STATE ====================

String getTrackingState() {

  if (!radarOnline() || !hasTarget) {
    return "UNKNOWN";
  }

  unsigned long elapsed = millis() - lastTargetTime;

  if (elapsed <= TARGET_TIMEOUT) {

    if (lastDirection == DIR_APPROACHING)
      return "APPROACHING";

    if (lastDirection == DIR_MOVING_AWAY)
      return "MOVING_AWAY";

    return "UNKNOWN";
  }

  if (elapsed <= PRESENCE_TIMEOUT) {
    return "POSSIBLE_PRESENCE";
  }

  return "UNKNOWN";
}

// ==================== RISK ALGORITHM ====================

int calculateRisk(
  int distance,
  int speed,
  int angle,
  int direction
) {

  float distanceRisk = 40.0f *
    constrain(1.0f - distance / 10.0f, 0.0f, 1.0f);

  float speedRisk = 25.0f *
    constrain(speed / 10.0f, 0.0f, 1.0f);

  if (direction == DIR_MOVING_AWAY) {
    speedRisk *= 0.3f;
  }

  int directionRisk =
    direction == DIR_APPROACHING ? 20 : 0;

  float angleRisk = 15.0f *
    constrain(
      1.0f - abs(abs(angle) - 45) / 45.0f,
      0.0f,
      1.0f
    );

  int total =
    round(distanceRisk) +
    round(speedRisk) +
    directionRisk +
    round(angleRisk);

  return constrain(total, 0, 100);
}

// ==================== RISK LEVEL ====================

String getRiskLevel(int score) {

  if (score >= 80) return "CRITICAL";
  if (score >= 60) return "HIGH";
  if (score >= 30) return "MEDIUM";

  return "LOW";
}

// ==================== WARNING MODE ====================

String getWarningMode() {

  if (!radarOnline())
    return "SENSOR_OFFLINE";

  String state = getTrackingState();

  if (state == "UNKNOWN")
    return "UNKNOWN";

  if (state == "POSSIBLE_PRESENCE")
    return "POSSIBLE_PRESENCE";

  int effectiveRisk = max(lastRiskScore, getRemoteRisk());

  if (effectiveRisk >= 80)
    return "FAST_BLINK";

  if (effectiveRisk >= 60)
    return "SOLID_ON";

  if (lastRiskScore >= 30)
    return "YELLOW_SOLID";

  return "GREEN_SOLID";
}

// ==================== LED CONTROLLER ====================

void updateLEDs() {

  String mode = getWarningMode();

  unsigned long now = millis();

  greenState = false;
  yellowState = false;
  redState = false;

  // LOW RISK

  if (mode == "GREEN_SOLID") {
    greenState = true;
  }

  // MEDIUM RISK

  else if (mode == "YELLOW_SOLID") {
    yellowState = true;
  }

  // HIGH RISK

  else if (mode == "SOLID_ON") {
    redState = true;
  }

  // CRITICAL RISK

  else if (mode == "FAST_BLINK") {
    redState = (now % 300) < 150;
  }

  // POSSIBLE TARGET PRESENCE

  else if (mode == "POSSIBLE_PRESENCE") {
    redState = (now % 1000) < 500;
  }

  // UNKNOWN: DOUBLE FLASH

  else if (mode == "UNKNOWN") {

    unsigned long phase = now % 3000;

    redState =
      (phase < 100) ||
      (phase >= 200 && phase < 300);
  }

  // SENSOR OFFLINE: TRIPLE FLASH

  else if (mode == "SENSOR_OFFLINE") {

    unsigned long phase = now % 2000;

    redState =
      (phase < 100) ||
      (phase >= 200 && phase < 300) ||
      (phase >= 400 && phase < 500);
  }

  digitalWrite(GREEN_LED, greenState ? HIGH : LOW);
  digitalWrite(YELLOW_LED, yellowState ? HIGH : LOW);
  digitalWrite(RED_LED, redState ? HIGH : LOW);
}

// ==================== TARGET PROCESSING ====================

void processTarget(const uint8_t* target) {

  lastAngle = (int)target[0] - 128;
  lastDistance = target[1];
  lastDirection = target[2];
  lastSpeed = target[3];
  lastSNR = target[4];

  lastTargetTime = millis();
  hasTarget = true;

  lastRiskScore = calculateRisk(
    lastDistance,
    lastSpeed,
    lastAngle,
    lastDirection
  );
}

// ==================== PAYLOAD PROCESSING ====================

bool processPayload(const uint8_t* data, int length) {

  if (length == 0) {

    emptyPackets++;
    lastValidPacket = millis();
    hasValidPacket = true;

    return true;
  }

  if (length < 2)
    return false;

  int targetCount = data[0];

  if (length != 2 + targetCount * 5)
    return false;

  // Validate target direction values

  for (int i = 0; i < targetCount; i++) {

    int offset = 2 + i * 5;

    if (data[offset + 2] > 1)
      return false;
  }

  lastValidPacket = millis();
  hasValidPacket = true;

  if (targetCount == 0) {

    emptyPackets++;

    return true;
  }

  targetPackets++;

  int selected = 0;
  int highestRisk = -1;

  // Select the target with the highest risk

  for (int i = 0; i < targetCount; i++) {

    int offset = 2 + i * 5;

    int angle = (int)data[offset] - 128;
    int distance = data[offset + 1];
    int direction = data[offset + 2];
    int speed = data[offset + 3];

    int risk = calculateRisk(
      distance,
      speed,
      angle,
      direction
    );

    if (risk > highestRisk) {

      highestRisk = risk;
      selected = i;
    }
  }

  processTarget(data + 2 + selected * 5);

  return true;
}

// ==================== FRAME PARSER ====================

void parseBuffer() {

  while (bufferSize >= 4) {

    bool validHeader =
      buffer[0] == 0xF4 &&
      buffer[1] == 0xF3 &&
      buffer[2] == 0xF2 &&
      buffer[3] == 0xF1;

    if (!validHeader) {

      memmove(buffer, buffer + 1, bufferSize - 1);
      bufferSize--;

      continue;
    }

    if (bufferSize < 6)
      return;

    int payloadLength =
      buffer[4] | (buffer[5] << 8);

    int totalLength = payloadLength + 10;

    if (totalLength > sizeof(buffer)) {

      invalidPackets++;

      memmove(buffer, buffer + 1, bufferSize - 1);
      bufferSize--;

      continue;
    }

    if (bufferSize < totalLength)
      return;

    bool validFooter =
      buffer[totalLength - 4] == 0xF8 &&
      buffer[totalLength - 3] == 0xF7 &&
      buffer[totalLength - 2] == 0xF6 &&
      buffer[totalLength - 1] == 0xF5;

    if (!validFooter) {

      invalidPackets++;

      memmove(buffer, buffer + 1, bufferSize - 1);
      bufferSize--;

      continue;
    }

    if (!processPayload(buffer + 6, payloadLength)) {
      invalidPackets++;
    }

    memmove(
      buffer,
      buffer + totalLength,
      bufferSize - totalLength
    );

    bufferSize -= totalLength;
  }
}

// ==================== JSON COMMUNICATION ====================

void sendJSON() {

  bool online = radarOnline();

  String state = getTrackingState();
  String warningMode = getWarningMode();

  bool active =
    online &&
    (state == "APPROACHING" ||
     state == "MOVING_AWAY");

  String json = "{";
  char part[160];

  snprintf(part, sizeof(part), 
    "\"timestamp\":%lu,",
    millis()
  );
  json += part;

  snprintf(part, sizeof(part), 
    "\"radar_online\":%s,",
    online ? "true" : "false"
  );
  json += part;

  snprintf(part, sizeof(part), 
    "\"state\":\"%s\",",
    state.c_str()
  );
  json += part;

  if (active) {

    snprintf(part, sizeof(part), "\"distance\":%d,", lastDistance);
  json += part;
    snprintf(part, sizeof(part), "\"speed\":%d,", lastSpeed);
  json += part;
    snprintf(part, sizeof(part), "\"angle\":%d,", lastAngle);
  json += part;
    snprintf(part, sizeof(part), "\"snr\":%d,", lastSNR);
  json += part;
    snprintf(part, sizeof(part), "\"risk\":%d,", lastRiskScore);
  json += part;

    snprintf(part, sizeof(part), 
      "\"risk_level\":\"%s\",",
      getRiskLevel(lastRiskScore).c_str()
    );
  json += part;

    snprintf(part, sizeof(part), 
      "\"raw_direction\":%d,",
      lastDirection
    );
  json += part;
  }

  else {

    json += (
      "\"distance\":null,"
      "\"speed\":null,"
      "\"angle\":null,"
      "\"snr\":null,"
      "\"risk\":null,"
      "\"risk_level\":null,"
      "\"raw_direction\":null,"
    );
  }

  // Legacy dashboard compatibility

  String legacyMode = warningMode;

  if (warningMode == "GREEN_SOLID" ||
      warningMode == "YELLOW_SOLID") {

    legacyMode = "OFF";
  }

  snprintf(part, sizeof(part), 
    "\"led_mode\":\"%s\",",
    legacyMode.c_str()
  );
  json += part;

  snprintf(part, sizeof(part), 
    "\"led_on\":%s,",
    redState ? "true" : "false"
  );
  json += part;

  // New V9.0 LED information

  snprintf(part, sizeof(part), 
    "\"warning_mode\":\"%s\",",
    warningMode.c_str()
  );
  json += part;

  snprintf(part, sizeof(part), 
    "\"green_led\":%s,",
    greenState ? "true" : "false"
  );
  json += part;

  snprintf(part, sizeof(part), 
    "\"yellow_led\":%s,",
    yellowState ? "true" : "false"
  );
  json += part;

  snprintf(part, sizeof(part), 
    "\"red_led\":%s,",
    redState ? "true" : "false"
  );
  json += part;

  snprintf(part, sizeof(part), 
    "\"target_packets\":%lu,",
    targetPackets
  );
  json += part;

  snprintf(part, sizeof(part), 
    "\"empty_packets\":%lu,",
    emptyPackets
  );
  json += part;

  snprintf(part, sizeof(part), 
    "\"invalid_packets\":%lu",
    invalidPackets
  );
  json += part;

  json += ",\"device_id\":\"" + deviceId + "\"}";
  Serial.println(json);
  if (xSemaphoreTake(telemetryMutex, 0) == pdTRUE) {
    latestTelemetry = json;
    xSemaphoreGive(telemetryMutex);
  }
}

// ==================== STARTUP LED TEST ====================

void startupLEDTest() {

  digitalWrite(GREEN_LED, HIGH);
  delay(300);
  digitalWrite(GREEN_LED, LOW);

  digitalWrite(YELLOW_LED, HIGH);
  delay(300);
  digitalWrite(YELLOW_LED, LOW);

  digitalWrite(RED_LED, HIGH);
  delay(300);
  digitalWrite(RED_LED, LOW);
}

// ==================== SETUP ====================

void setup() {

  Serial.begin(115200);

  pinMode(GREEN_LED, OUTPUT);
  pinMode(YELLOW_LED, OUTPUT);
  pinMode(RED_LED, OUTPUT);

  digitalWrite(GREEN_LED, LOW);
  digitalWrite(YELLOW_LED, LOW);
  digitalWrite(RED_LED, LOW);

  startupLEDTest();

  Radar.setRxBufferSize(4096);

  Radar.begin(
    115200,
    SERIAL_8N1,
    RX_PIN,
    TX_PIN
  );

  telemetryMutex = xSemaphoreCreateMutex();
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  deviceId=String((uint32_t)(ESP.getEfuseMac()>>32),HEX)+"-"+String((uint32_t)ESP.getEfuseMac(),HEX);
  prefs.begin("blinova",false);
  String saved=prefs.getString("config","");
  String *fields[]={&ssid,&wifiPass,&brokerHost,&brokerUser,&brokerPass,&ca};
  int pos=0;
  for(int i=0;i<6 && saved.length();i++){int end=i==5?saved.length():saved.indexOf(':',pos);if(end<pos)break;*fields[i]=decodeHex(saved.substring(pos,end));pos=end+1;}
  if(ssid.length() && ca.length()) WiFi.begin(ssid.c_str(),wifiPass.c_str());
  network.setCACert(ca.c_str());
  network.setHandshakeTimeout(10);
  mqtt.setServer(brokerHost.c_str(), 8883);
  mqtt.setCallback(onCommand);
  mqtt.setBufferSize(1024);
  mqtt.setSocketTimeout(2);
  if(ssid.length() && ca.length()) xTaskCreatePinnedToCore(networkTask, "mqtt", 16384, nullptr, 1, nullptr, 0);
  Serial.println("BLINOVA IOT READY");
}

// ==================== MAIN LOOP ====================

void loop() {
  provisioningLoop();

  while (Radar.available()) {

    if (bufferSize >= sizeof(buffer)) {

      bufferSize = 0;
      invalidPackets++;
    }

    buffer[bufferSize++] = Radar.read();

    parseBuffer();
  }

  updateLEDs();

  if (millis() - lastJSON >= JSON_INTERVAL) {

    lastJSON = millis();

    sendJSON();
  }

  delay(1);
}