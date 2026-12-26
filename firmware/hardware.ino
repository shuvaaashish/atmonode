#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>
#include <ArduinoJson.h>
#include <esp_system.h>
#include <math.h>

#define DHTPIN 4
#define DHTTYPE DHT11
#define MQ135_PIN 34

#define LCD_COLUMNS 16
#define LCD_ROWS 2
#define WIFI_CONNECT_TIMEOUT_MS 20000
#define RECONNECT_TIMEOUT_MS 10000
#define HTTP_TIMEOUT_MS 10000
#define SEND_INTERVAL_MS 10000
#define READ_RETRY_DELAY_MS 2000

// --- WiFi & Server Config ---
// Replace these placeholders with your local credentials.
// For production, keep real credentials out of version control (e.g. in secrets.h).
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
const char* serverUrl = "https://atmonode.phuyalgaurav.com.np/api/readings/";
// Must match DEVICE_INGEST_TOKEN in the Django backend environment.
const char* deviceIngestToken = "YOUR_DEVICE_INGEST_TOKEN";

DHT dht(DHTPIN, DHTTYPE);
LiquidCrystal_I2C lcd(0x27, LCD_COLUMNS, LCD_ROWS);

String deviceMacUid;

// --- Node Identity via MAC Address ---
// Derive a stable, unique 12-character uppercase hex ID from the ESP32's
// factory-burned eFuse MAC. Register this same ID as the node's device_uid
// in the AtmoNode dashboard before expecting uploads to succeed.
String getDeviceMacUid() {
  uint64_t chipId = ESP.getEfuseMac();
  char buffer[13];
  snprintf(buffer, sizeof(buffer), "%04X%08X", (uint16_t)(chipId >> 32), (uint32_t)chipId);
  return String(buffer);
}

bool connectWiFi(unsigned long timeoutMs) {
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  unsigned long startAttempt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < timeoutMs) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  return WiFi.status() == WL_CONNECTED;
}

void updateLcd(float temperature, float pollutionPpm) {
  char line1[LCD_COLUMNS + 1];
  char line2[LCD_COLUMNS + 1];
  // Each line is padded to 16 characters so old digits are fully overwritten.
  snprintf(line1, sizeof(line1), "Temp: %5.1f%cC   ", temperature, (char)223);
  snprintf(line2, sizeof(line2), "AQI: %5d ppm  ", (int)roundf(pollutionPpm));

  lcd.setCursor(0, 0);
  lcd.print(line1);
  lcd.setCursor(0, 1);
  lcd.print(line2);
}

bool postReading(float temperature, float humidity, float pollutionPpm) {
  // NOTE: setInsecure() skips TLS certificate verification. For production,
  // replace it with client.setCACert(...) and the server's root certificate.
  WiFiClientSecure client;
  client.setInsecure();

  HTTPClient http;
  http.setTimeout(HTTP_TIMEOUT_MS);
  http.setFollowRedirects(HTTPC_FORCE_FOLLOW_REDIRECTS);

  if (!http.begin(client, serverUrl)) {
    Serial.println("HTTP begin failed");
    return false;
  }

  http.addHeader("Content-Type", "application/json");
  http.addHeader("Accept", "application/json");
  // Backend device ingestion expects X-Device-Token (or Authorization: Device <token>).
  http.addHeader("X-Device-Token", deviceIngestToken);

  JsonDocument doc;
  doc["device_uid"] = deviceMacUid;
  doc["temperature"] = temperature;
  doc["humidity"] = humidity;
  doc["pollution"] = pollutionPpm;

  String requestBody;
  serializeJson(doc, requestBody);

  int httpResponseCode = http.POST(requestBody);
  bool success = false;

  if (httpResponseCode > 0) {
    Serial.print("HTTP Response code: ");
    Serial.println(httpResponseCode);
    String responseBody = http.getString();
    Serial.print("Response body: ");
    Serial.println(responseBody);
    success = httpResponseCode >= 200 && httpResponseCode < 300;
    if (success) {
      Serial.println("Data saved successfully in Django!");
    } else {
      Serial.println("Server rejected the reading. Check the device token and registered device_uid.");
    }
  } else {
    Serial.print("HTTP request failed, error code: ");
    Serial.println(httpResponseCode);
  }

  http.end();
  return success;
}

void setup() {
  Serial.begin(115200);
  dht.begin();

  deviceMacUid = getDeviceMacUid();

  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("ATMONODE BOOTING");

  Serial.println();
  Serial.println("--- Node Identity ---");
  Serial.print("Derived Node UID (from MAC/efuse): ");
  Serial.println(deviceMacUid);
  Serial.println("Register this UID as device_uid for your node in the dashboard.");

  bool wifiConnected = connectWiFi(WIFI_CONNECT_TIMEOUT_MS);
  if (wifiConnected) {
    Serial.print("WiFi Connected! IP: ");
    Serial.println(WiFi.localIP());
    Serial.print("Hardware MAC: ");
    Serial.println(WiFi.macAddress());
  } else {
    Serial.println("WiFi connection timed out; will retry during loop().");
  }

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Node ID:");
  lcd.setCursor(0, 1);
  lcd.print(deviceMacUid.substring(0, 16));
  delay(2500);

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(wifiConnected ? "WiFi Online" : "WiFi Offline");
  lcd.setCursor(0, 1);
  if (wifiConnected) {
    String ipAddress = WiFi.localIP().toString();
    lcd.print(ipAddress.substring(0, LCD_COLUMNS));
  } else {
    lcd.print("Retrying...");
  }
  delay(1500);
}

void loop() {
  float h = dht.readHumidity();
  float t = dht.readTemperature();
  int mq135Raw = analogRead(MQ135_PIN);
  // Approximate linear conversion of the 12-bit ADC value to a 0-1000 ppm scale.
  // For accurate MQ135 ppm values, calibrate Rs/R0 for your specific sensor.
  float pollutionPpm = (mq135Raw / 4095.0f) * 1000.0f;

  if (isnan(h) || isnan(t)) {
    Serial.println("Failed to read from DHT sensor!");
    lcd.setCursor(0, 0);
    lcd.print("DHT read error  ");
    lcd.setCursor(0, 1);
    lcd.print("Retrying...     ");
    delay(READ_RETRY_DELAY_MS);
    return;
  }

  updateLcd(t, pollutionPpm);

  Serial.print("[Node ");
  Serial.print(deviceMacUid);
  Serial.print("] ");
  Serial.print("Temp: ");
  Serial.print(t);
  Serial.print(" C, Humidity: ");
  Serial.print(h);
  Serial.print(" %, MQ135 Raw: ");
  Serial.print(mq135Raw);
  Serial.print(", Pollution: ");
  Serial.print(pollutionPpm);
  Serial.println(" ppm");

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi disconnected. Reconnecting...");
    WiFi.disconnect();
    if (connectWiFi(RECONNECT_TIMEOUT_MS)) {
      Serial.println("WiFi reconnected.");
    } else {
      Serial.println("WiFi reconnect failed; will retry next cycle.");
    }
  }

  if (WiFi.status() == WL_CONNECTED) {
    postReading(t, h, pollutionPpm);
  } else {
    Serial.println("Skipping upload because WiFi is not connected.");
  }

  delay(SEND_INTERVAL_MS);
}
