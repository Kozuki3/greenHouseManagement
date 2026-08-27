#ifndef ALERTS_MODULE_H
#define ALERTS_MODULE_H

#include <Arduino.h>

/*
 * AlertsModule
 * ------------
 * Green LED  : system nominal
 * Red LED    : intruder motion OR temperature above threshold
 * White LED  : rain / water spillage detected
 * Buzzer     : pulsed while a critical alert is active (non-blocking)
 */
class AlertsModule {
  private:
    uint8_t redPin, greenPin, whitePin, buzzerPin;
    float tempThreshold;
    bool criticalActive = false;
    bool buzzerState = false;
    unsigned long lastBuzzToggle = 0;
    const unsigned long buzzInterval = 300;

  public:
    AlertsModule(uint8_t rPin, uint8_t gPin, uint8_t wPin, uint8_t bPin, float tempLimit = 35.0)
        : redPin(rPin), greenPin(gPin), whitePin(wPin), buzzerPin(bPin), tempThreshold(tempLimit) {}

    void begin() {
        pinMode(redPin, OUTPUT);
        pinMode(greenPin, OUTPUT);
        pinMode(whitePin, OUTPUT);
        pinMode(buzzerPin, OUTPUT);

        digitalWrite(greenPin, HIGH);
        digitalWrite(redPin, LOW);
        digitalWrite(whitePin, LOW);
        digitalWrite(buzzerPin, LOW);
    }

    void processAlerts(bool motion, bool rain, float temp) {
        bool overheat = !isnan(temp) && temp > tempThreshold;
        criticalActive = motion || overheat;

        digitalWrite(redPin,   criticalActive ? HIGH : LOW);
        digitalWrite(greenPin, criticalActive ? LOW  : HIGH);
        digitalWrite(whitePin, rain ? HIGH : LOW);

        if (!criticalActive) {
            buzzerState = false;
            digitalWrite(buzzerPin, LOW);
        }
    }

    // Call every loop() iteration so the buzzer pulses without delay()
    void tick() {
        if (!criticalActive) return;
        if (millis() - lastBuzzToggle >= buzzInterval) {
            lastBuzzToggle = millis();
            buzzerState = !buzzerState;
            digitalWrite(buzzerPin, buzzerState ? HIGH : LOW);
        }
    }
};

#endif
