import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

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
import { useRouter } from "expo-router";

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

const LAN_API_URLS = [
  "http://10.0.2.2:5000",
];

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

let ACTIVE_API_BASE_URL: string | null = null;

const API_TIMEOUT = 7000;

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

/* =====================================================
   GPS HELPER
   ===================================================== */

const GPS_TIMEOUT = 20000;

function getCurrentGPSPosition(): Promise<Location.LocationObject> {
  return new Promise((resolve, reject) => {
    let finished = false;

    const timeout = setTimeout(() => {
      if (finished) return;

      finished = true;

      reject(
        new Error(
          "หมดเวลารอ GPS 20 วินาที กรุณาตั้ง Location ใน Emulator"
        )
      );
    }, GPS_TIMEOUT);

    Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
      mayShowUserSettingsDialog: true,
    })
      .then((location) => {
        if (finished) return;

        finished = true;
        clearTimeout(timeout);

        resolve(location);
      })
      .catch((error) => {
        if (finished) return;

        finished = true;
        clearTimeout(timeout);

        reject(error);
      });
  });
}

/* =====================================================
   MAP HTML
   ===================================================== */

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
        ) return;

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
        ) return;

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

    window.drawRoute = function(latlngs, destLat, destLon) {
      if (routeLayer) map.removeLayer(routeLayer);

      if (destinationMarker) {
        map.removeLayer(destinationMarker);
      }

      routeLayer = L.polyline(latlngs, {
        color: '#c05715',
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

/* =====================================================
   MAIN SCREEN
   ===================================================== */

export default function HomeScreen() {
  const router = useRouter();
  const webViewRef = useRef<WebView>(null);

  const lastSearchAt = useRef(0);

  const searchCache = useRef<Record<string, SearchResult[]>>({});

  const pendingAccidents = useRef<AccidentPoint[]>([]);

  const pendingReportedAccidents =
    useRef<ReportedAccidentPoint[]>([]);

  const mapReadyRef = useRef(false);

  const gpsRunningRef = useRef(false);

  const positionRef = useRef<GPSPosition | null>(null);

  const [position, setPosition] = useState<GPSPosition | null>(null);

  const [mapLoaded, setMapLoaded] = useState(false);

  const [loadingGPS, setLoadingGPS] = useState(false);

  const [searching, setSearching] = useState(false);

  const [routing, setRouting] = useState(false);

  const [loadingAccidents, setLoadingAccidents] = useState(false);

  const [loadingReportedAccidents, setLoadingReportedAccidents] =
    useState(false);

  const [query, setQuery] = useState("");

  const [results, setResults] = useState<SearchResult[]>([]);

  const [selected, setSelected] = useState<SearchResult | null>(null);

  const [message, setMessage] = useState("");

  const [accidentMessage, setAccidentMessage] = useState("");

  const [accidentCount, setAccidentCount] = useState<number | null>(null);

  const [reportedAccidentMessage, setReportedAccidentMessage] =
    useState("");

  const [reportedAccidentCount, setReportedAccidentCount] =
    useState<number | null>(null);

  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);

  /* =====================================================
     MAP FUNCTIONS
     ===================================================== */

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

  /* =====================================================
     GPS FUNCTION
     ===================================================== */

  const getGPS = useCallback(async () => {
    if (gpsRunningRef.current) {
      console.log("[GPS] Already running");
      return;
    }

    gpsRunningRef.current = true;
    setLoadingGPS(true);

    try {
      setMessage("กำลังตรวจสอบ GPS...");

      console.log("[GPS] Checking location services");

      const servicesEnabled =
        await Location.hasServicesEnabledAsync();

      console.log("[GPS] Services enabled:", servicesEnabled);

      if (!servicesEnabled) {
        throw new Error(
          "กรุณาเปิด Location Services ใน Emulator"
        );
      }

      console.log("[GPS] Requesting permission");

      const permission =
        await Location.requestForegroundPermissionsAsync();

      console.log("[GPS] Permission:", permission.status);

      if (permission.status !== "granted") {
        throw new Error(
          "ไม่ได้รับอนุญาต GPS กรุณาเปิด Location Permission"
        );
      }

      let location: Location.LocationObject | null = null;

      try {
        location = await Location.getLastKnownPositionAsync({
          maxAge: 5 * 60 * 1000,
          requiredAccuracy: 1000,
        });

        console.log(
          "[GPS] Last known:",
          location?.coords ?? null
        );
      } catch (error) {
        console.warn("[GPS] Last known error:", error);
      }

      if (!location) {
        setMessage("กำลังค้นหาตำแหน่งปัจจุบัน...");

        console.log("[GPS] Requesting current position");

        location = await getCurrentGPSPosition();
      }

      if (!location) {
        throw new Error("ไม่พบตำแหน่ง GPS");
      }

      const p: GPSPosition = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      if (
        !Number.isFinite(p.latitude) ||
        !Number.isFinite(p.longitude) ||
        p.latitude < -90 ||
        p.latitude > 90 ||
        p.longitude < -180 ||
        p.longitude > 180
      ) {
        throw new Error("พิกัด GPS ไม่ถูกต้อง");
      }

      positionRef.current = p;

      setPosition(p);

      if (mapReadyRef.current) {
        sendGPS(p);
      }

      setMessage("รับตำแหน่ง GPS สำเร็จ");

      console.log("[GPS] SUCCESS:", p);

    } catch (error) {
      console.error("[GPS] FAILED:", error);

      const detail =
        error instanceof Error
          ? error.message
          : String(error);

      setMessage(`อ่าน GPS ไม่สำเร็จ: ${detail}`);

    } finally {
      gpsRunningRef.current = false;
      setLoadingGPS(false);
    }
  }, [sendGPS]);

  /* =====================================================
     LOAD ACCIDENTS
     ===================================================== */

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
        const body = await response.text();

        throw new Error(
          `Backend HTTP ${response.status}: ${body.slice(0, 200)}`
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
        ) return false;

        const lat = Number(item.lat);
        const lon = Number(item.lon);

        return (
          Number.isFinite(lat) &&
          Number.isFinite(lon) &&
          lat >= -90 && lat <= 90 &&
          lon >= -180 && lon <= 180
        );
      });

      pendingAccidents.current = validPoints;

      sendAccidentsToMap();

      setAccidentMessage(
        `โหลดข้อมูลสำเร็จ ${validPoints.length.toLocaleString()} จุด (ข้อมูลย้อนหลัง)`
      );

    } catch (error) {
      console.error("[Accidents] Request failed:", error);

      setAccidentMessage(
        `โหลดข้อมูลย้อนหลังไม่สำเร็จ: ${
          error instanceof Error ? error.message : String(error)
        }`
      );

    } finally {
      setLoadingAccidents(false);
    }
  }, [sendAccidentsToMap]);

  /* =====================================================
     LOAD REPORTED ACCIDENTS
     ===================================================== */

  const loadReportedAccidents = useCallback(async () => {
    if (!mapReadyRef.current) {
      setReportedAccidentMessage("กำลังรอแผนที่พร้อมใช้งาน");
      return;
    }

    setLoadingReportedAccidents(true);

    setReportedAccidentMessage("กำลังโหลดรายงานจากผู้ใช้...");

    try {
      const response = await requestBackend(
        "/api/accidents/reports"
      );

      if (!response.ok) {
        const body = await response.text();

        throw new Error(
          `Backend HTTP ${response.status}: ${body.slice(0, 200)}`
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
          ) return false;

          const lat = Number(item.latitude);
          const lon = Number(item.longitude);

          return (
            Number.isFinite(lat) &&
            Number.isFinite(lon) &&
            lat >= -90 && lat <= 90 &&
            lon >= -180 && lon <= 180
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

      setReportedAccidentMessage(
        `โหลดรายงานไม่สำเร็จ: ${
          error instanceof Error ? error.message : String(error)
        }`
      );

    } finally {
      setLoadingReportedAccidents(false);
    }
  }, [sendReportedAccidentsToMap]);

  /* =====================================================
     AUTO GPS
     ===================================================== */

  useEffect(() => {
    const timer = setTimeout(() => {
      getGPS();
    }, 1500);

    return () => clearTimeout(timer);
  }, [getGPS]);

  /* =====================================================
     WEBVIEW MESSAGE
     ===================================================== */

  function handleWebViewMessage(event: WebViewMessageEvent) {
    const data = event.nativeEvent.data;

    if (data === "MAP_READY") {
      mapReadyRef.current = true;

      setMapLoaded(true);

      if (positionRef.current) {
        sendGPS(positionRef.current);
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
      // Ignore non-JSON messages
    }
  }

  /* =====================================================
     SEARCH PLACES
     ===================================================== */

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
          const body = await response.text();

          throw new Error(
            `HTTP ${response.status}: ${body.slice(0, 200)}`
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("ข้อมูลผลการค้นหาไม่ถูกต้อง");
        }

        places = data
          .map((item: any) => ({
            place_id: Number(item.place_id),
            display_name: String(item.display_name),
            latitude: Number(item.latitude ?? item.lat),
            longitude: Number(item.longitude ?? item.lon),
          }))
          .filter((item: SearchResult) =>
            Number.isFinite(item.latitude) &&
            Number.isFinite(item.longitude)
          );

        searchCache.current[cacheKey] = places;
      }

      setResults(places);

      if (places.length === 0) {
        setMessage("ไม่พบสถานที่");
      } else {
        setMessage(
          `พบ ${places.length} สถานที่ กรุณาเลือกปลายทาง`
        );
      }

    } catch (error) {
      console.error("[Place Search] Error:", error);

      setMessage(
        `ค้นหาไม่สำเร็จ: ${
          error instanceof Error ? error.message : String(error)
        }`
      );

    } finally {
      setSearching(false);
    }
  }

  /* =====================================================
     BUILD ROUTE
     ===================================================== */

  async function buildRoute(destination: SearchResult) {
    if (!positionRef.current) {
      setMessage("ยังไม่มีตำแหน่งต้นทาง กรุณาอัปเดต GPS ก่อน");
      return;
    }

    setRouting(true);

    setMessage("");
    setRouteInfo(null);
    setSelected(destination);

    try {
      const currentPosition = positionRef.current;

      const start =
        `${currentPosition.longitude},${currentPosition.latitude}`;

      const end =
        `${destination.longitude},${destination.latitude}`;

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
      console.error("[Route] Error:", error);

      setMessage(
        "คำนวณเส้นทางไม่สำเร็จ: " +
        (error instanceof Error ? error.message : String(error))
      );

    } finally {
      setRouting(false);
    }
  }

  /* =====================================================
     CLEAR SEARCH
     ===================================================== */

  function clearSearch() {
    setQuery("");
    setResults([]);
    setSelected(null);
    setRouteInfo(null);
    setMessage("");

    sendToMap("if (window.clearRoute) window.clearRoute()");
  }

  function openAiRouteChat() {
    router.push({
      pathname: "/ai-route-chat",
      params: selected
        ? {
            destName: selected.display_name,
            destLat: String(selected.latitude),
            destLon: String(selected.longitude),
          }
        : {},
    });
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

  /* =====================================================
     UI
     ===================================================== */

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
          <ActivityIndicator color="#c06515" />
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

        <Pressable
          style={styles.floatingAiButton}
          onPress={openAiRouteChat}
        >
          <Text style={styles.floatingAiButtonText}>แชต AI</Text>
        </Pressable>
      </View>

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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFBEB",
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  title: {
    fontSize: 23,
    fontWeight: "bold",
    color: "#9A3412",
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  searchRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 6,
  },
  input: {
    flex: 1,
    height: 44,
    borderWidth: 1.5,
    borderColor: "#FACC15",
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: "#FFFFFF",
    color: "#431407",
    shadowColor: "#EA580C",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  searchButton: {
    backgroundColor: "#EA580C",
    paddingHorizontal: 18,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#FACC15",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#EA580C",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },
  message: {
    fontSize: 12,
    color: "#9A3412",
    backgroundColor: "#FEF9C3",
    borderWidth: 1,
    borderColor: "#FDE047",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 6,
  },
  resultsBox: {
    maxHeight: 160,
    borderWidth: 1.5,
    borderColor: "#FACC15",
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    marginBottom: 8,
    padding: 8,
    shadowColor: "#EA580C",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#9A3412",
    marginBottom: 4,
  },
  resultsList: {
    maxHeight: 120,
  },
  resultItem: {
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: "#FEF08A",
  },
  resultName: {
    fontSize: 13,
    color: "#431407",
    fontWeight: "500",
  },
  resultAction: {
    fontSize: 11,
    color: "#EA580C",
    fontWeight: "600",
    marginTop: 2,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#FDE047",
    borderRadius: 8,
    padding: 8,
  },
  routeCard: {
    borderWidth: 1.5,
    borderColor: "#FACC15",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 11,
    marginBottom: 8,
    shadowColor: "#EA580C",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  routeStats: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FEF08A",
    borderRadius: 8,
    paddingVertical: 6,
    marginVertical: 8,
  },
  statValue: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#DC2626",
    textAlign: "center",
  },
  statLabel: {
    fontSize: 11,
    color: "#9A3412",
    textAlign: "center",
  },
  disclaimer: {
    fontSize: 11,
    color: "#78350F",
    marginBottom: 8,
  },
  clearButton: {
    backgroundColor: "#F97316",
    borderWidth: 1,
    borderColor: "#FACC15",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  mapContainer: {
    flex: 1,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#FACC15",
    backgroundColor: "#FFFFFF",
    position: "relative",
    marginBottom: 8,
    shadowColor: "#EA580C",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  map: {
    flex: 1,
  },
  mapLoading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255, 251, 235, 0.88)",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  floatingAiButton: {
    position: "absolute",
    right: 12,
    bottom: 12,
    backgroundColor: "#DC2626",
    borderWidth: 2,
    borderColor: "#FACC15",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    shadowColor: "#991B1B",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 5,
    zIndex: 10,
  },
  floatingAiButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },
  accidentPanel: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FEF2F2",
    borderWidth: 1.5,
    borderColor: "#FCA5A5",
    borderRadius: 10,
    padding: 8,
    marginBottom: 6,
  },
  accidentInfo: {
    flex: 1,
    paddingRight: 8,
  },
  accidentTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#B91C1C",
  },
  accidentStatus: {
    fontSize: 11,
    color: "#7F1D1D",
  },
  reloadButton: {
    backgroundColor: "#DC2626",
    borderWidth: 1,
    borderColor: "#FECACA",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
  },
  reportedPanel: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFF7ED",
    borderWidth: 1.5,
    borderColor: "#FDBA74",
    borderRadius: 10,
    padding: 8,
    marginBottom: 6,
  },
  reportedInfo: {
    flex: 1,
    paddingRight: 8,
  },
  reportedTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#C2410C",
  },
  reportedStatus: {
    fontSize: 11,
    color: "#7C2D12",
  },
  reportedReloadButton: {
    backgroundColor: "#EA580C",
    borderWidth: 1,
    borderColor: "#FDE047",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
  },
  attribution: {
    fontSize: 11,
    color: "#9A3412",
    textAlign: "center",
  },
  coordinates: {
    fontSize: 11,
    color: "#7C2D12",
    fontWeight: "600",
    textAlign: "center",
    marginTop: 2,
    marginBottom: 4,
  },
});