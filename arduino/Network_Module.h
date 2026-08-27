#ifndef NETWORK_MODULE_H
#define NETWORK_MODULE_H

#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>

/*
 * NetworkModule
 * -------------
 * ESP32 Wi-Fi + HTTPS telemetry uploader for the SGMIS dashboard.
 * Sends a JSON POST to the Lovable backend endpoint:
 *
 *   POST /api/public/greenhouse_data
 *   X-Device-Key: <device key>
 *   { "device_id": "...", "temperature": 27.4, "humidity": 61.0,
 *     "motion": 0, "rain": 3400 }
 */
class NetworkModule {
  private:
    const char* ssid;
    const char* password;
    const char* serverUrl;
    const char* deviceKey;
    const char* deviceId;
    unsigned long lastReconnectAttempt = 0;

  public:
    NetworkModule(const char* wifiSSID,
                  const char* wifiPass,
                  const char* apiUrl,
                  const char* apiDeviceKey,
                  const char* id = "esp32-greenhouse-01")
        : ssid(wifiSSID), password(wifiPass), serverUrl(apiUrl),
          deviceKey(apiDeviceKey), deviceId(id) {}

    void begin() {
        WiFi.mode(WIFI_STA);
        WiFi.setAutoReconnect(true);
        WiFi.begin(ssid, password);

        Serial.print("[WiFi] Connecting");
        unsigned long start = millis();
        while (WiFi.status() != WL_CONNECTED && millis() - start < 20000) {
            delay(400);
            Serial.print(".");
        }
        Serial.println();

        if (WiFi.status() == WL_CONNECTED) {
            Serial.print("[WiFi] Connected. IP: ");
            Serial.println(WiFi.localIP());
        } else {
            Serial.println("[WiFi] Connect timeout - will retry in loop()");
        }
    }

    bool isConnected() { return WiFi.status() == WL_CONNECTED; }

    // Non-blocking reconnect, call this from loop()
    void ensureConnected() {
        if (WiFi.status() == WL_CONNECTED) return;
        if (millis() - lastReconnectAttempt < 10000) return;
        lastReconnectAttempt = millis();
        Serial.println("[WiFi] Reconnecting...");
        WiFi.disconnect();
        WiFi.begin(ssid, password);
    }

    bool sendTelemetry(float temp, float hum, bool motion, int rainVal) {
        if (WiFi.status() != WL_CONNECTED) {
            Serial.println("[HTTP] Skipped - no Wi-Fi");
            return false;
        }

        // DHT11 returns NaN on a failed read - send null so the server stores null
        String tempField = isnan(temp) ? "null" : String(temp, 1);
        String humField  = isnan(hum)  ? "null" : String(hum, 1);

        String payload = String("{\"device_id\":\"") + deviceId + "\"," +
                         "\"temperature\":" + tempField + "," +
                         "\"humidity\":"    + humField  + "," +
                         "\"motion\":"      + (motion ? "1" : "0") + "," +
                         "\"rain\":"        + String(rainVal) + "}";

        WiFiClientSecure client;
        client.setInsecure();           // Lovable endpoint is HTTPS; skip cert pinning
        HTTPClient http;

        bool secure = String(serverUrl).startsWith("https");
        bool ok = secure ? http.begin(client, serverUrl) : http.begin(serverUrl);
        if (!ok) {
            Serial.println("[HTTP] begin() failed");
            return false;
        }

        http.setTimeout(8000);
        http.addHeader("Content-Type", "application/json");
        http.addHeader("X-Device-Key", deviceKey);

        int code = http.POST(payload);
        String response = (code > 0) ? http.getString() : String("");

        Serial.print("[HTTP] ");
        Serial.print(payload);
        Serial.print(" -> ");
        Serial.print(code);
        Serial.print(" ");
        Serial.println(response);

        http.end();
        return code >= 200 && code < 300;
    }
};

#endif
