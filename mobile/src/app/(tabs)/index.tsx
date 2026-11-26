
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  TextInput,
  ScrollView,
  Keyboard,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView, WebViewMessageEvent } from "react-native-webview";
import * as Location from "expo-location";

type GPSPosition = {
  latitude: number;
  longitude: number;
};

type SearchResult = GPSPosition & {
  place_id: number;
  display_name: string;
};

type RouteInfo = {
  distance: number;
  duration: number;
};

type AccidentPoint = {
  lat: number;
  lon: number;
  province?: string | null;
  severity_score?: number | string | null;
};

type ReportedAccidentPoint = {
  id: number;
  latitude: number;
  longitude: number;
  category?: string;
  severity?: string;
  description?: string;
  occurred_at?: string;
  image_url?: string;
};

const BANGKOK: GPSPosition = {
  latitude: 13.7563,
  longitude: 100.5018,
};

/* =====================================================
   BACKEND CONFIGURATION
   ===================================================== */

// เปลี่ยน IP ให้ตรงกับ IPv4 ของคอมพิวเตอร์ที่รัน Flask
// ตรวจสอบได้ด้วยคำสั่ง ipconfig บน Windows

const LAN_API_URLS = [
  "http://172.20.10.2:5000",
  "http://172.20.10.3:5000",
];

// Android Emulator ใช้ 10.0.2.2
// iOS Simulator บน Mac ใช้ localhost
// iPhone จริงจะลอง localhost ก่อน แล้วจึงลอง LAN IP

const API_BASE_URLS =
  Platform.OS === "android"
    ? [
        "http://10.0.2.2:5000",
        ...LAN_API_URLS,
      ]
    : [
        "http://localhost:5000",
        ...LAN_API_URLS,
      ];

// จำ URL ที่เชื่อมต่อสำเร็จ
let ACTIVE_API_BASE_URL: string | null = null;

// ระยะเวลารอแต่ละ URL (มิลลิวินาที)
const API_TIMEOUT = 7000;

/**
 * เรียก Flask Backend โดยลอง URL สำรองอัตโนมัติ
 *
 * - ใช้ URL ที่เคยเชื่อมต่อสำเร็จก่อน
 * - ถ้าเชื่อมต่อไม่ได้ จะลอง URL ถัดไป
 * - ถ้าได้ HTTP response กลับมา จะถือว่าเชื่อมต่อถึง Server แล้ว
 */
async function requestBackend(
  path: string,
  options: RequestInit = {},
  timeoutMs: number = API_TIMEOUT
): Promise<Response> {
  const urls = [
    ...(ACTIVE_API_BASE_URL ? [ACTIVE_API_BASE_URL] : []),
    ...API_BASE_URLS.filter(
      (url) => url !== ACTIVE_API_BASE_URL
    ),
  ];

  let lastError: unknown = null;

  for (const baseURL of urls) {
    const controller = new AbortController();

    let timeout: ReturnType<typeof setTimeout> | undefined;

    try {
      const requestPromise = fetch(
        `${baseURL}${path}`,
        {
          ...options,
          signal: controller.signal,
        }
      );

      const timeoutPromise = new Promise<never>(
        (_, reject) => {
          timeout = setTimeout(() => {
            controller.abort();
            reject(
              new Error(`Request timeout (${timeoutMs} ms)`)
            );
          }, timeoutMs);
        }
      );

      const response = await Promise.race([
        requestPromise,
        timeoutPromise,
      ]);

      if (timeout) clearTimeout(timeout);

      ACTIVE_API_BASE_URL = baseURL;

      console.log("[Backend] Connected:", baseURL);

      return response;
    } catch (error) {
      if (timeout) clearTimeout(timeout);

      lastError = error;

      console.warn(
        `[Backend] Connection failed: ${baseURL}`,
        error
      );
    }
  }

  throw new Error(
    `ไม่สามารถเชื่อมต่อ Flask Backend ได้ทุก URL\n` +
    `URL ที่ทดลอง: ${urls.join(", ")}\n` +
    `รายละเอียด: ${
      lastError instanceof Error
        ? lastError.message
        : String(lastError)
    }`
  );
}

const MAP_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport"
    content="width=device-width, initial-scale=1, maximum-scale=1">
  <link rel="stylesheet"
    href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <style>
    html, body, #map {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
    }

    .leaflet-container {
      background: #e8e8e8;
    }
  </style>
</head>
<body>
  <div id="map"></div>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const map = L.map('map').setView(
      [${BANGKOK.latitude}, ${BANGKOK.longitude}], 13
    );

    L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      }
    ).addTo(map);

    let gpsMarker = null;
    let destinationMarker = null;
    let routeLayer = null;

    const accidentLayer = L.layerGroup().addTo(map);
    const reportedAccidentLayer = L.layerGroup().addTo(map);

    function escapeHTML(value) {
      return String(value ?? "").replace(/[&<>"']/g, function(char) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;"
        }[char];
      });
    }

    // จุดอุบัติเหตุย้อนหลัง
    window.setAccidentPoints = function(points) {
      accidentLayer.clearLayers();

      let count = 0;

      points.forEach(function(item) {
        const lat = Number(item.lat);
        const lon = Number(item.lon);

        if (
          !Number.isFinite(lat) ||
          !Number.isFinite(lon) ||
          lat < -90 || lat > 90 ||
          lon < -180 || lon > 180
        ) {
          return;
        }

        const province = escapeHTML(
          item.province || "ไม่ระบุจังหวัด"
        );

        const severity = Number(item.severity_score);

        const severityText =
          item.severity_score !== null &&
          item.severity_score !== undefined &&
          item.severity_score !== "" &&
          Number.isFinite(severity)
            ? severity.toFixed(2)
            : "ไม่มีข้อมูล";

        const marker = L.circleMarker([lat, lon], {
          radius: 6,
          color: "#B91C1C",
          weight: 2,
          fillColor: "#EF4444",
          fillOpacity: 0.8
        });

        marker.bindPopup(
          "<b>จุดอุบัติเหตุในข้อมูลย้อนหลัง</b><br>" +
          "จังหวัด: " + province + "<br>" +
          "คะแนนความรุนแรง: " + escapeHTML(severityText)
        );

        marker.addTo(accidentLayer);
        count++;
      });

      window.ReactNativeWebView.postMessage(
        JSON.stringify({
          type: "ACCIDENT_POINTS_RENDERED",
          count: count
        })
      );
    };

    // จุดอุบัติเหตุที่ผู้ใช้แจ้ง
    window.setReportedAccidents = function(points) {
      reportedAccidentLayer.clearLayers();

      let count = 0;

      points.forEach(function(item) {
        const lat = Number(item.latitude);
        const lon = Number(item.longitude);

        if (
          !Number.isFinite(lat) ||
          !Number.isFinite(lon) ||
          lat < -90 || lat > 90 ||
          lon < -180 || lon > 180
        ) {
          return;
        }

        const category = escapeHTML(
          item.category || "ไม่ระบุประเภท"
        );

        const severity = escapeHTML(
          item.severity || "ไม่ระบุความรุนแรง"
        );

        const description = escapeHTML(
          item.description || "ไม่มีรายละเอียด"
        );

        const occurredAt = escapeHTML(
          item.occurred_at || "ไม่ระบุวันที่"
        );

        const marker = L.circleMarker([lat, lon], {
          radius: 9,
          color: "#C2410C",
          weight: 2,
          fillColor: "#F97316",
          fillOpacity: 0.95
        });

        marker.bindPopup(
          "<div style='min-width:180px'>" +
          "<b style='color:#C2410C'>รายงานอุบัติเหตุจากผู้ใช้</b><br><br>" +
          "<b>ประเภท:</b> " + category + "<br>" +
          "<b>ความรุนแรง:</b> " + severity + "<br>" +
          "<b>รายละเอียด:</b> " + description + "<br>" +
          "<b>วันที่เกิดเหตุ:</b> " + occurredAt +
          "</div>"
        );

        marker.addTo(reportedAccidentLayer);
        count++;
      });

      window.ReactNativeWebView.postMessage(
        JSON.stringify({
          type: "REPORTED_ACCIDENTS_RENDERED",
          count: count
        })
      );
    };

    // GPS
    window.setGPS = function(lat, lon) {
      const point = [lat, lon];

      if (gpsMarker) {
        gpsMarker.setLatLng(point);
      } else {
        gpsMarker = L.marker(point).addTo(map);
      }

      gpsMarker.bindPopup('ตำแหน่ง GPS ปัจจุบัน');

      map.setView(point, 15);
    };

    // เส้นทาง
    window.drawRoute = function(latlngs, destLat, destLon) {
      if (routeLayer) {
        map.removeLayer(routeLayer);
      }

      if (destinationMarker) {
        map.removeLayer(destinationMarker);
      }

      routeLayer = L.polyline(latlngs, {
        color: '#1565C0',
        weight: 6,
        opacity: 0.85
      }).addTo(map);

      destinationMarker = L.marker([destLat, destLon])
        .addTo(map)
        .bindPopup('ปลายทาง');

      map.fitBounds(routeLayer.getBounds(), {
        padding: [30, 30]
      });
    };

    window.clearRoute = function() {
      if (routeLayer) map.removeLayer(routeLayer);
      if (destinationMarker) map.removeLayer(destinationMarker);

      routeLayer = null;
      destinationMarker = null;
    };

    window.ReactNativeWebView.postMessage('MAP_READY');
  </script>
</body>
</html>
`;

export default function HomeScreen() {
  const webViewRef = useRef<WebView>(null);
  const lastSearchAt = useRef(0);
  const searchCache = useRef<Record<string, SearchResult[]>>({});
  const pendingAccidents = useRef<AccidentPoint[]>([]);
  const pendingReportedAccidents = useRef<ReportedAccidentPoint[]>([]);
  const mapReadyRef = useRef(false);

  const [position, setPosition] = useState<GPSPosition | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [loadingGPS, setLoadingGPS] = useState(false);
  const [searching, setSearching] = useState(false);
  const [routing, setRouting] = useState(false);
  const [loadingAccidents, setLoadingAccidents] = useState(false);
  const [loadingReportedAccidents, setLoadingReportedAccidents] = useState(false);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selected, setSelected] = useState<SearchResult | null>(null);
  const [message, setMessage] = useState("");

  const [accidentMessage, setAccidentMessage] = useState("");
  const [accidentCount, setAccidentCount] = useState<number | null>(null);

  const [reportedAccidentMessage, setReportedAccidentMessage] = useState("");
  const [reportedAccidentCount, setReportedAccidentCount] = useState<number | null>(null);

  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);

  // ส่ง JavaScript ไปยัง Leaflet ใน WebView
  const sendToMap = useCallback((script: string) => {
    webViewRef.current?.injectJavaScript(`${script}; true;`);
  }, []);

  const sendGPS = useCallback((p: GPSPosition) => {
    sendToMap(
      `if (window.setGPS) window.setGPS(${p.latitude}, ${p.longitude})`
    );
  }, [sendToMap]);

  const sendAccidentsToMap = useCallback(() => {
    if (!mapReadyRef.current) return;

    const json = JSON.stringify(pendingAccidents.current);

    sendToMap(
      `if (window.setAccidentPoints) {
        window.setAccidentPoints(${json});
      }`
    );
  }, [sendToMap]);

  const sendReportedAccidentsToMap = useCallback(() => {
    if (!mapReadyRef.current) return;

    const json = JSON.stringify(pendingReportedAccidents.current);

    sendToMap(
      `if (window.setReportedAccidents) {
        window.setReportedAccidents(${json});
      }`
    );
  }, [sendToMap]);

  // โหลดข้อมูลอุบัติเหตุย้อนหลัง
  const loadAccidents = useCallback(async () => {
    if (!mapReadyRef.current) {
      setAccidentMessage("กำลังรอแผนที่พร้อมใช้งาน");
      return;
    }

    setLoadingAccidents(true);
    setAccidentMessage("กำลังโหลดจุดอุบัติเหตุ...");

    try {
      const response = await requestBackend("/api/map_points");

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(
          `Backend HTTP ${response.status}: ${errorBody.slice(0, 200)}`
        );
      }

      const data: unknown = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("รูปแบบข้อมูลจุดอุบัติเหตุไม่ถูกต้อง");
      }

      const validPoints: AccidentPoint[] = data.filter((item: any) => {
        if (
          item?.lat === null ||
          item?.lat === undefined ||
          item?.lat === "" ||
          item?.lon === null ||
          item?.lon === undefined ||
          item?.lon === ""
        ) {
          return false;
        }

        const lat = Number(item.lat);
        const lon = Number(item.lon);

        return (
          Number.isFinite(lat) &&
          Number.isFinite(lon) &&
          lat >= -90 &&
          lat <= 90 &&
          lon >= -180 &&
          lon <= 180
        );
      });

      pendingAccidents.current = validPoints;
      sendAccidentsToMap();

      setAccidentMessage(
        `โหลดข้อมูลสำเร็จ ${validPoints.length.toLocaleString()} จุด (ข้อมูลย้อนหลัง)`
      );
    } catch (error) {
      console.error("[Accidents] Request failed:", error);

      const detail =
        error instanceof Error ? error.message : String(error);

      setAccidentMessage(`โหลดข้อมูลย้อนหลังไม่สำเร็จ: ${detail}`);
    } finally {
      setLoadingAccidents(false);
    }
  }, [sendAccidentsToMap]);

  // โหลดรายงานอุบัติเหตุจากผู้ใช้
  const loadReportedAccidents = useCallback(async () => {
    if (!mapReadyRef.current) {
      setReportedAccidentMessage("กำลังรอแผนที่พร้อมใช้งาน");
      return;
    }

    setLoadingReportedAccidents(true);
    setReportedAccidentMessage("กำลังโหลดรายงานจากผู้ใช้...");

    try {
      const response = await requestBackend("/api/accidents/reports");

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(
          `Backend HTTP ${response.status}: ${errorBody.slice(0, 200)}`
        );
      }

      const data: unknown = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("รูปแบบข้อมูลรายงานอุบัติเหตุไม่ถูกต้อง");
      }

      const validReports: ReportedAccidentPoint[] = data
        .filter((item: any) => {
          if (
            item?.latitude === null ||
            item?.latitude === undefined ||
            item?.latitude === "" ||
            item?.longitude === null ||
            item?.longitude === undefined ||
            item?.longitude === ""
          ) {
            return false;
          }

          const lat = Number(item.latitude);
          const lon = Number(item.longitude);

          return (
            Number.isFinite(lat) &&
            Number.isFinite(lon) &&
            lat >= -90 &&
            lat <= 90 &&
            lon >= -180 &&
            lon <= 180
          );
        })
        .map((item: any) => ({
          id: Number(item.id),
          latitude: Number(item.latitude),
          longitude: Number(item.longitude),
          category: item.category ?? "",
          severity: item.severity ?? "",
          description: item.description ?? "",
          occurred_at: item.occurred_at ?? "",
          image_url: item.image_url ?? "",
        }));

      pendingReportedAccidents.current = validReports;
      sendReportedAccidentsToMap();

      setReportedAccidentMessage(
        `โหลดรายงานสำเร็จ ${validReports.length.toLocaleString()} รายการ`
      );
    } catch (error) {
      console.error("[Reported Accidents] Request failed:", error);

      const detail =
        error instanceof Error ? error.message : String(error);

      setReportedAccidentMessage(`โหลดรายงานไม่สำเร็จ: ${detail}`);
    } finally {
      setLoadingReportedAccidents(false);
    }
  }, [sendReportedAccidentsToMap]);

 
// อ่านตำแหน่ง GPS
async function getGPS() {
  try {
    setLoadingGPS(true);
    setMessage("กำลังตรวจสอบตำแหน่ง GPS...");

    // 1. ตรวจสอบว่าเปิด Location Services หรือไม่
    const servicesEnabled =
      await Location.hasServicesEnabledAsync();

    if (!servicesEnabled) {
      setMessage(
        "กรุณาเปิด Location Services ในการตั้งค่าอุปกรณ์"
      );
      return;
    }

    // 2. ขอ Permission
    const permission =
      await Location.requestForegroundPermissionsAsync();

    if (!permission.granted) {
      setMessage(
        "ไม่ได้รับอนุญาต GPS กรุณาเปิดสิทธิ์ Location ให้แอป"
      );
      return;
    }

    let location: Location.LocationObject | null = null;

    // 3. ลองอ่านตำแหน่งล่าสุดที่อุปกรณ์เคยบันทึก
    try {
      location = await Location.getLastKnownPositionAsync({
        maxAge: 5 * 60 * 1000,
        requiredAccuracy: 1000,
      });
    } catch (error) {
      console.warn("Last known GPS unavailable:", error);
    }

    // 4. ถ้าไม่มีตำแหน่งล่าสุด ให้ขอตำแหน่งปัจจุบัน
    if (!location) {
      try {
        setMessage("กำลังค้นหาตำแหน่งปัจจุบัน...");

        location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
      } catch (error) {
        console.warn("Current GPS unavailable:", error);
      }
    }

    // 5. ถ้ายังไม่ได้ ลองรับตำแหน่งผ่าน GPS Watch
    if (!location) {
      setMessage("กำลังรอสัญญาณ GPS...");

      location = await new Promise<Location.LocationObject | null>(
        (resolve) => {
          let subscription:
            Location.LocationSubscription | null = null;

          let finished = false;

          const timeout = setTimeout(() => {
            finished = true;
            subscription?.remove();
            resolve(null);
          }, 15000);

          Location.watchPositionAsync(
            {
              accuracy: Location.Accuracy.Balanced,
              timeInterval: 1000,
              distanceInterval: 0,
            },
            (newLocation) => {
              if (finished) return;

              finished = true;
              clearTimeout(timeout);
              subscription?.remove();

              resolve(newLocation);
            }
          )
            .then((sub) => {
              subscription = sub;

              // กรณีหมดเวลาก่อน subscription สร้างเสร็จ
              if (finished) {
                sub.remove();
              }
            })
            .catch((error) => {
              if (finished) return;

              finished = true;
              clearTimeout(timeout);

              subscription?.remove();

              console.warn("GPS Watch error:", error);

              resolve(null);
            });
        }
      );
    }

    // 6. ถ้ายังไม่ได้พิกัด
    if (!location) {
      setMessage(
        "รับ GPS ไม่สำเร็จ กรุณาตั้ง Location ใน Emulator แล้วลองอีกครั้ง"
      );
      return;
    }

    // 7. นำพิกัดมาใช้งาน
    const p: GPSPosition = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    };

    setPosition(p);

    // ส่งตำแหน่งไปแสดงบนแผนที่
    if (mapReadyRef.current) {
      sendGPS(p);
    }

    setMessage("รับตำแหน่ง GPS สำเร็จ");

    console.log("[GPS] Position received:", p);

  } catch (error) {
    console.error("[GPS] Error:", error);

    const detail =
      error instanceof Error
        ? error.message
        : String(error);

    setMessage(`อ่าน GPS ไม่สำเร็จ: ${detail}`);

  } finally {
    setLoadingGPS(false);
  }
}


useEffect(() => {
  const timer = setTimeout(() => {
    getGPS();
  }, 1500);

  return () => clearTimeout(timer);
}, []);


  // รับข้อความจาก WebView
  function handleWebViewMessage(event: WebViewMessageEvent) {
    const data = event.nativeEvent.data;

    if (data === "MAP_READY") {
      mapReadyRef.current = true;
      setMapLoaded(true);

      if (position) {
        sendGPS(position);
      }

      loadAccidents();
      loadReportedAccidents();

      return;
    }

    try {
      const parsed = JSON.parse(data);

      if (parsed.type === "ACCIDENT_POINTS_RENDERED") {
        setAccidentCount(parsed.count);
      }

      if (parsed.type === "REPORTED_ACCIDENTS_RENDERED") {
        setReportedAccidentCount(parsed.count);
      }
    } catch {
      // ข้ามข้อความที่ไม่ใช่ JSON
    }
  }

  // ค้นหาสถานที่ผ่าน Flask Proxy
  async function searchPlaces() {
    const text = query.trim();

    if (text.length < 2) {
      setMessage("กรุณาพิมพ์ชื่อสถานที่อย่างน้อย 2 ตัวอักษร");
      setResults([]);
      return;
    }

    Keyboard.dismiss();
    setSearching(true);
    setMessage("กำลังค้นหาสถานที่...");
    setResults([]);
    setSelected(null);
    setRouteInfo(null);

    sendToMap("if (window.clearRoute) window.clearRoute()");

    const cacheKey = text.toLowerCase();

    try {
      let places = searchCache.current[cacheKey];

      if (!places) {
        const wait = Math.max(
          0,
          1100 - (Date.now() - lastSearchAt.current)
        );

        if (wait > 0) {
          await new Promise<void>((resolve) =>
            setTimeout(resolve, wait)
          );
        }

        lastSearchAt.current = Date.now();

        const path =
          `/api/places/search?q=${encodeURIComponent(text)}`;

        const response = await requestBackend(path, {
          headers: {
            Accept: "application/json",
          },
        });

        if (!response.ok) {
          const errorBody = await response.text();
          throw new Error(
            `เซิร์ฟเวอร์ค้นหาตอบกลับ HTTP ${response.status}: ${errorBody.slice(0, 200)}`
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("ข้อมูลผลการค้นหาไม่ถูกต้อง");
        }

        places = data.map((item: any) => ({
          place_id: Number(item.place_id),
          display_name: String(item.display_name),
          latitude: Number(item.latitude ?? item.lat),
          longitude: Number(item.longitude ?? item.lon),
        })).filter((item: SearchResult) =>
          Number.isFinite(item.latitude) &&
          Number.isFinite(item.longitude)
        );

        searchCache.current[cacheKey] = places;
      }

      setResults(places);

      if (places.length === 0) {
        setMessage(
          "ไม่พบสถานที่ ลองพิมพ์ชื่อสถานที่เป็นภาษาอังกฤษหรือเพิ่มชื่อจังหวัด"
        );
      } else {
        setMessage(`พบ ${places.length} สถานที่ กรุณาเลือกปลายทาง`);
      }
    } catch (error) {
      console.error("Place search error:", error);

      const detail =
        error instanceof Error ? error.message : String(error);

      setMessage(
        `ค้นหาไม่สำเร็จ: ${detail} กรุณาตรวจสอบ Backend และอินเทอร์เน็ต`
      );
    } finally {
      setSearching(false);
    }
  }

  // คำนวณเส้นทาง
  async function buildRoute(destination: SearchResult) {
    if (!position) {
      setMessage("ยังไม่มีตำแหน่งต้นทาง กรุณาอัปเดต GPS ก่อน");
      return;
    }

    setRouting(true);
    setMessage("");
    setRouteInfo(null);
    setSelected(destination);

    try {
      const start = `${position.longitude},${position.latitude}`;
      const end = `${destination.longitude},${destination.latitude}`;

      const url =
        `https://router.project-osrm.org/route/v1/driving/` +
        `${start};${end}?overview=simplified&geometries=geojson`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(
          `เซิร์ฟเวอร์เส้นทางตอบกลับ HTTP ${response.status}`
        );
      }

      const data = await response.json();

      if (data.code !== "Ok" || !data.routes?.length) {
        throw new Error("ไม่พบเส้นทางรถยนต์ไปยังสถานที่นี้");
      }

      const route = data.routes[0];
      const coordinates = route.geometry.coordinates as number[][];

      const latlngs = coordinates.map(
        ([lon, lat]) => [lat, lon]
      );

      sendToMap(
        `if (window.drawRoute) window.drawRoute(` +
        `${JSON.stringify(latlngs)},` +
        `${destination.latitude},${destination.longitude})`
      );

      setRouteInfo({
        distance: route.distance,
        duration: route.duration,
      });

      setMessage("คำนวณเส้นทางสำเร็จ");
      setResults([]);
    } catch (error) {
      console.error("Route error:", error);

      setMessage(
        "คำนวณเส้นทางไม่สำเร็จ: " +
        (error instanceof Error ? error.message : String(error))
      );
    } finally {
      setRouting(false);
    }
  }

  function clearSearch() {
    setQuery("");
    setResults([]);
    setSelected(null);
    setRouteInfo(null);
    setMessage("");
    sendToMap("if (window.clearRoute) window.clearRoute()");
  }

  function formatDistance(meters: number) {
    return meters >= 1000
      ? `${(meters / 1000).toFixed(1)} กม.`
      : `${Math.round(meters)} เมตร`;
  }

  function formatDuration(seconds: number) {
    const minutes = Math.round(seconds / 60);

    if (minutes < 60) {
      return `${minutes} นาที`;
    }

    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    return remaining
      ? `${hours} ชม. ${remaining} นาที`
      : `${hours} ชม.`;
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Do Accident</Text>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          placeholder="ค้นหาสถานที่หรือที่อยู่..."
          placeholderTextColor="#777"
          returnKeyType="search"
          onSubmitEditing={searchPlaces}
          editable={!searching}
        />

        <Pressable
          style={[
            styles.searchButton,
            searching && styles.disabledButton,
          ]}
          onPress={searchPlaces}
          disabled={searching}
        >
          {searching ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>ค้นหา</Text>
          )}
        </Pressable>
      </View>

      {!!message && (
        <Text style={styles.message}>{message}</Text>
      )}

      {results.length > 0 && (
        <View style={styles.resultsBox}>
          <Text style={styles.sectionTitle}>เลือกปลายทาง</Text>

          <ScrollView
            style={styles.resultsList}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {results.map((item) => (
              <Pressable
                key={item.place_id}
                style={styles.resultItem}
                onPress={() => buildRoute(item)}
                disabled={routing}
              >
                <Text style={styles.resultName}>
                  {item.display_name}
                </Text>
                <Text style={styles.resultAction}>
                  แตะเพื่อแสดงเส้นทางรถยนต์
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {routing && (
        <View style={styles.loadingRow}>
          <ActivityIndicator color="#1565C0" />
          <Text>กำลังคำนวณเส้นทาง...</Text>
        </View>
      )}

      {routeInfo && selected && (
        <View style={styles.routeCard}>
          <Text style={styles.sectionTitle}>เส้นทางไปยัง</Text>
          <Text>{selected.display_name}</Text>

          <View style={styles.routeStats}>
            <View>
              <Text style={styles.statValue}>
                {formatDistance(routeInfo.distance)}
              </Text>
              <Text style={styles.statLabel}>ระยะทาง</Text>
            </View>

            <View>
              <Text style={styles.statValue}>
                {formatDuration(routeInfo.duration)}
              </Text>
              <Text style={styles.statLabel}>เวลาโดยประมาณ</Text>
            </View>
          </View>

          <Text style={styles.disclaimer}>
            เวลาเป็นค่าประมาณ ไม่ใช่ข้อมูลจราจรแบบเรียลไทม์
          </Text>

          <Pressable
            style={styles.clearButton}
            onPress={clearSearch}
          >
            <Text style={styles.buttonText}>ล้างเส้นทาง</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.mapContainer}>
        <WebView
          ref={webViewRef}
          source={{
            html: MAP_HTML,
            baseUrl: "https://localhost",
          }}
          style={styles.map}
          originWhitelist={["*"]}
          javaScriptEnabled
          domStorageEnabled
          onMessage={handleWebViewMessage}
          onError={(event) => {
            setMessage(
              "เปิดแผนที่ไม่สำเร็จ: " +
              event.nativeEvent.description
            );
          }}
        />

        {!mapLoaded && (
          <View style={styles.mapLoading}>
            <ActivityIndicator size="large" color="#1565C0" />
            <Text>กำลังโหลดแผนที่...</Text>
          </View>
        )}
      </View>

      {/* แผงข้อมูลอุบัติเหตุย้อนหลัง */}
      <View style={styles.accidentPanel}>
        <View style={styles.accidentInfo}>
          <Text style={styles.accidentTitle}>
            🔴 จุดอุบัติเหตุย้อนหลัง
          </Text>

          <Text style={styles.accidentStatus}>
            {accidentMessage ||
              (accidentCount !== null
                ? `แสดง ${accidentCount.toLocaleString()} จุดบนแผนที่`
                : "ยังไม่ได้โหลดข้อมูล")}
          </Text>
        </View>

        <Pressable
          style={[
            styles.reloadButton,
            loadingAccidents && styles.disabledButton,
          ]}
          onPress={loadAccidents}
          disabled={!mapLoaded || loadingAccidents}
        >
          {loadingAccidents ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.buttonText}>โหลดใหม่</Text>
          )}
        </Pressable>
      </View>

      {/* แผงรายงานอุบัติเหตุจากผู้ใช้ */}
      <View style={styles.reportedPanel}>
        <View style={styles.reportedInfo}>
          <Text style={styles.reportedTitle}>
            🟠 จุดอุบัติเหตุที่ผู้ใช้แจ้ง
          </Text>

          <Text style={styles.reportedStatus}>
            {reportedAccidentMessage ||
              (reportedAccidentCount !== null
                ? `แสดง ${reportedAccidentCount.toLocaleString()} จุดบนแผนที่`
                : "ยังไม่ได้โหลดรายงาน")}
          </Text>
        </View>

        <Pressable
          style={[
            styles.reportedReloadButton,
            loadingReportedAccidents && styles.disabledButton,
          ]}
          onPress={loadReportedAccidents}
          disabled={!mapLoaded || loadingReportedAccidents}
        >
          {loadingReportedAccidents ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.buttonText}>โหลดรายงาน</Text>
          )}
        </Pressable>
      </View>

      <Text style={styles.attribution}>
        © OpenStreetMap contributors · เส้นทางโดย OSRM
      </Text>

      {position && (
        <Text style={styles.coordinates}>
          GPS: {position.latitude.toFixed(5)},{" "}
          {position.longitude.toFixed(5)}
        </Text>
      )}

      <Pressable
        style={[
          styles.gpsButton,
          loadingGPS && styles.disabledButton,
        ]}
        onPress={getGPS}
        disabled={loadingGPS}
      >
        {loadingGPS ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>
            อัปเดตตำแหน่ง GPS
          </Text>
        )}
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFDF9",
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#D32F2F",
    marginHorizontal: 14,
    marginTop: 8,
    marginBottom: 10,
    letterSpacing: 0.3,
  },
  searchRow: {
    flexDirection: "row",
    gap: 8,
    marginHorizontal: 14,
    marginBottom: 8,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: 46,
    borderWidth: 1.5,
    borderColor: "#FFE0B2",
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: "#212121",
    backgroundColor: "#FFFBF5",
  },
  searchButton: {
    backgroundColor: "#FF3D00",
    paddingHorizontal: 18,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    minWidth: 78,
    shadowColor: "#FF3D00",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
    textAlign: "center",
  },
  message: {
    color: "#D32F2F",
    backgroundColor: "#FFEBEE",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginHorizontal: 14,
    marginBottom: 8,
    fontSize: 13,
    fontWeight: "500",
    overflow: "hidden",
  },
  resultsBox: {
    maxHeight: 190,
    marginHorizontal: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#FFE0B2",
    borderRadius: 16,
    padding: 10,
    backgroundColor: "#FFFFFF",
    shadowColor: "#FF6F00",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  sectionTitle: {
    fontWeight: "700",
    fontSize: 14,
    color: "#4E342E",
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  resultsList: {
    flexGrow: 0,
  },
  resultItem: {
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderTopWidth: 1,
    borderTopColor: "#FFF3E0",
  },
  resultName: {
    color: "#212121",
    fontSize: 14,
    fontWeight: "500",
  },
  resultAction: {
    color: "#F57C00",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 8,
  },
  routeCard: {
    marginHorizontal: 14,
    marginBottom: 10,
    padding: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#FFE0B2",
    gap: 6,
    shadowColor: "#FF6F00",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  routeStats: {
    flexDirection: "row",
    gap: 32,
    marginTop: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "800",
    color: "#E65100",
  },
  statLabel: {
    color: "#78909C",
    fontSize: 12,
    fontWeight: "500",
  },
  disclaimer: {
    fontSize: 11,
    color: "#90A4AE",
  },
  clearButton: {
    alignSelf: "flex-start",
    backgroundColor: "#FFF3E0",
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginTop: 4,
  },
  mapContainer: {
    flex: 1,
    minHeight: 180,
    marginHorizontal: 14,
    marginTop: 4,
    marginBottom: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#FFE0B2",
    overflow: "hidden",
    backgroundColor: "#FFFBF5",
  },
  map: {
    flex: 1,
  },
  mapLoading: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FFFBF5",
  },
  accidentPanel: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginHorizontal: 14,
    marginTop: 6,
    marginBottom: 4,
    padding: 10,
    backgroundColor: "#FFF5F5",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FFCDD2",
  },
  accidentInfo: {
    flex: 1,
  },
  accidentTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#C62828",
  },
  accidentStatus: {
    fontSize: 11,
    color: "#616161",
    marginTop: 2,
  },
  reloadButton: {
    backgroundColor: "#D32F2F",
    minWidth: 84,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  reportedPanel: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginHorizontal: 14,
    marginTop: 4,
    marginBottom: 6,
    padding: 10,
    backgroundColor: "#FFF8E1",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FFE082",
  },
  reportedInfo: {
    flex: 1,
  },
  reportedTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#E65100",
  },
  reportedStatus: {
    fontSize: 11,
    color: "#616161",
    marginTop: 2,
  },
  reportedReloadButton: {
    backgroundColor: "#F57C00",
    minWidth: 100,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  attribution: {
    fontSize: 10,
    textAlign: "right",
    color: "#78909C",
    paddingHorizontal: 16,
  },
  coordinates: {
    fontSize: 11,
    color: "#78909C",
    textAlign: "center",
    paddingTop: 4,
  },
  gpsButton: {
    backgroundColor: "#FF3D00",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    marginHorizontal: 14,
    marginVertical: 10,
    shadowColor: "#FF3D00",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
});
