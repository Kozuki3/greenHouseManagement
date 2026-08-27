/*
 * SGMIS - Smart Greenhouse Monitoring & Intrusion System
 * Board: ESP32 Dev Module
 *
 * Libraries required (Library Manager):
 *   - DHT sensor library (Adafruit)  + Adafruit Unified Sensor
 *   - LiquidCrystal_I2C
 *
 * Telemetry is POSTed as JSON to the dashboard backend:
 *   POST https://<your-app>.lovable.app/api/public/greenhouse_data
 *   Headers: Content-Type: application/json, X-Device-Key: <DEVICE_KEY>
 *   Body: {"device_id":"esp32-greenhouse-01","temperature":27.4,
 *          "humidity":61.0,"motion":0,"rain":3400}
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>

#include "Display_Module.h"
#include "Alerts_Module.h"
#include "Sensors_Module.h"
#include "Network_Module.h"

// --- Pin Assignments ---
#define DHT_PIN       4
#define DHT_TYPE      DHT11
#define PIR_PIN       13
#define RAIN_PIN      34      // ADC1 input-only pin
#define BUZZER_PIN    12

#define RED_LED_PIN   25
#define GREEN_LED_PIN 26
#define WHITE_LED_PIN 27

// --- Thresholds ---
#define TEMP_LIMIT      35.0    // deg C
#define RAIN_THRESHOLD  2000    // ADC below this = wet

// --- Configuration -----------------------------------------------------
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Dashboard endpoint (replace <your-app> with your published app domain)
const char* API_ENDPOINT  = "https://<your-app>.lovable.app/api/public/greenhouse_data";

// Must match the DEVICE_API_KEY stored in the backend
const char* DEVICE_KEY    = "sgmis-esp32-9f4c21b7ad63";
const char* DEVICE_ID     = "esp32-greenhouse-01";
// -----------------------------------------------------------------------

DisplayModule display;
AlertsModule  alerts(RED_LED_PIN, GREEN_LED_PIN, WHITE_LED_PIN, BUZZER_PIN, TEMP_LIMIT);
SensorsModule sensors(DHT_PIN, DHT_TYPE, RAIN_PIN, PIR_PIN, RAIN_THRESHOLD);
NetworkModule network(WIFI_SSID, WIFI_PASSWORD, API_ENDPOINT, DEVICE_KEY, DEVICE_ID);

unsigned long previousMillis = 0;
const long interval = 3000;      // read + upload every 3 s
bool lastUplinkOk = false;

void setup() {
    Serial.begin(115200);
    delay(200);
    Serial.println("\n[SGMIS] Starting...");

    display.begin();
    alerts.begin();
    sensors.begin();
    network.begin();

    display.showNetwork(network.isConnected(), WiFi.localIP().toString());
}

void loop() {
    alerts.tick();              // non-blocking buzzer pulsing
    network.ensureConnected();  // non-blocking Wi-Fi recovery

    unsigned long currentMillis = millis();
    if (currentMillis - previousMillis < interval) return;
    previousMillis = currentMillis;

    // 1. Read sensors
    SensorData data = sensors.readAll();

    // 2. LEDs + buzzer
    alerts.processAlerts(data.motionDetected, data.rainDetected, data.temperature);

    // 3. LCD
    display.updateScreen(data.temperature, data.humidity,
                         data.rainDetected, data.motionDetected, lastUplinkOk);

    // 4. POST telemetry to the dashboard API
    lastUplinkOk = network.sendTelemetry(data.temperature, data.humidity,
                                         data.motionDetected, data.rainValue);
}
