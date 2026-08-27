#ifndef DISPLAY_MODULE_H
#define DISPLAY_MODULE_H

#include <Arduino.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

/*
 * DisplayModule - 16x2 I2C LCD.
 * Line 1: temperature + humidity
 * Line 2: rotating status (alert state / rain / uplink)
 */
class DisplayModule {
  private:
    LiquidCrystal_I2C lcd;

    String pad16(const String& s) {
        String out = s;
        while (out.length() < 16) out += ' ';
        return out.substring(0, 16);
    }

  public:
    DisplayModule() : lcd(0x27, 16, 2) {}

    void begin() {
        Wire.begin();
        lcd.init();
        lcd.backlight();
        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("SGMIS Booting...");
    }

    void showNetwork(bool connected, const String& ip) {
        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print(pad16(connected ? "WiFi Connected" : "WiFi Failed"));
        lcd.setCursor(0, 1);
        lcd.print(pad16(connected ? ip : "Retrying..."));
        delay(1200);
    }

    void updateScreen(float temp, float hum, bool rainDetected, bool motion, bool uplinkOk) {
        String line1 = isnan(temp) || isnan(hum)
            ? String("Sensor error")
            : "T:" + String(temp, 1) + "C H:" + String(hum, 0) + "%";

        String line2;
        if (motion)            line2 = "! INTRUDER ALERT";
        else if (temp > 35.0)  line2 = "! HIGH TEMP";
        else if (rainDetected) line2 = "Rain detected";
        else                   line2 = uplinkOk ? "Normal  UP:OK" : "Normal  UP:--";

        lcd.setCursor(0, 0);
        lcd.print(pad16(line1));
        lcd.setCursor(0, 1);
        lcd.print(pad16(line2));
    }
};

#endif
