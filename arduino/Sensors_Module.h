#ifndef SENSORS_MODULE_H
#define SENSORS_MODULE_H

#include <Arduino.h>
#include <DHT.h>

struct SensorData {
    float temperature;
    float humidity;
    int   rainValue;
    bool  rainDetected;
    bool  motionDetected;
    bool  valid;          // false when the DHT read failed
};

class SensorsModule {
  private:
    DHT dht;
    uint8_t rainPin;
    uint8_t pirPin;
    int rainThreshold;
    float lastTemp = NAN;
    float lastHum  = NAN;

  public:
    SensorsModule(uint8_t dhtPin, uint8_t dhtType, uint8_t rPin, uint8_t pPin, int rainThresh = 2000)
        : dht(dhtPin, dhtType), rainPin(rPin), pirPin(pPin), rainThreshold(rainThresh) {}

    void begin() {
        dht.begin();
        pinMode(rainPin, INPUT);
        pinMode(pirPin, INPUT);
        analogReadResolution(12);              // ESP32 ADC: 0 - 4095
        analogSetPinAttenuation(rainPin, ADC_11db);
        delay(2000);                           // DHT11 warm-up
    }

    SensorData readAll() {
        SensorData data;

        float t = dht.readTemperature();
        float h = dht.readHumidity();

        data.valid = !(isnan(t) || isnan(h));
        if (data.valid) {
            lastTemp = t;
            lastHum  = h;
        } else {
            Serial.println("[DHT] read failed - reusing last good sample");
        }

        data.temperature = data.valid ? t : lastTemp;
        data.humidity    = data.valid ? h : lastHum;

        // Average a few ADC samples so the rain reading doesn't flicker
        long sum = 0;
        for (int i = 0; i < 5; i++) {
            sum += analogRead(rainPin);
            delay(2);
        }
        data.rainValue    = (int)(sum / 5);
        data.rainDetected = (data.rainValue < rainThreshold);
        data.motionDetected = (digitalRead(pirPin) == HIGH);

        return data;
    }
};

#endif
