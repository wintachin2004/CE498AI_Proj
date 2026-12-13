import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Location from "expo-location";
import * as SecureStore from "expo-secure-store";
import { useLocalSearchParams, useRouter } from "expo-router";

import {
  AccidentRecord,
  askRouteRiskAi,
  findAccidentsNearRoute,
  GPSPosition,
  haversineKm,
  RouteSummaryPayload,
} from "../services/routeRiskChat";

type PlaceItem = GPSPosition & {
  place_id: number;
  display_name: string;
};

type ChatMessage = {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
};

const API_BASE_URL = "http://172.20.10.3:5000";
// เปลี่ยน USE_CLOUD_AI เป็น true และชี้ CLOUD_AI_CHAT_URL ไปที่ Cloud จริงเมื่อพร้อมใช้งาน
const CLOUD_AI_CHAT_URL = `${API_BASE_URL}/api/ai/route-risk-chat`;
const USE_CLOUD_AI = false;

function nowTimeLabel() {
  const d = new Date();
  return d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
}

export default function AiRouteChatScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    destName?: string;
    destLat?: string;
    destLon?: string;
  }>();

  const scrollRef = useRef<ScrollView>(null);

  const [origin, setOrigin] = useState<GPSPosition>({
    latitude: 13.7563,
    longitude: 100.5018,
  });
  const [destQuery, setDestQuery] = useState("");
  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [selectedDest, setSelectedDest] = useState<PlaceItem | null>(null);
  const [routeContext, setRouteContext] = useState<RouteSummaryPayload | null>(null);
  const [allAccidents, setAllAccidents] = useState<AccidentRecord[]>([]);

  const [loadingRoute, setLoadingRoute] = useState(false);
  const [sendingChat, setSendingChat] = useState(false);
  const [statusNote, setStatusNote] = useState("กำลังโหลดข้อมูลจุดอุบัติเหตุ...");
  const [chatInput, setChatInput] = useState("");

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      sender: "ai",
      text: "สวัสดีครับ เลือกปลายทางที่ต้องการเดินทางเพื่อให้ผมสรุปสถิติอุบัติเหตุและจุดเสี่ยงตามเส้นทางได้เลยครับ",
      timestamp: nowTimeLabel(),
    },
  ]);

  useEffect(() => {
    let active = true;

    (async () => {
      let currentOrigin: GPSPosition = { latitude: 13.7563, longitude: 100.5018 };

      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status === "granted") {
          const loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          currentOrigin = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          };
          if (active) setOrigin(currentOrigin);
        }
      } catch {
        // ใช้พิกัดเริ่มต้นหากอ่าน GPS ไม่สำเร็จ
      }

      const merged: AccidentRecord[] = [];
      try {
        const [histRes, repRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/map_points`),
          fetch(`${API_BASE_URL}/api/accidents/reports`),
        ]);

        if (histRes.ok) {
          const histData = await histRes.json();
          if (Array.isArray(histData)) {
            histData.forEach((item: any) => {
              const lat = Number(item.lat);
              const lon = Number(item.lon);
              if (Number.isFinite(lat) && Number.isFinite(lon)) {
                merged.push({
                  lat,
                  lon,
                  province: item.province ?? null,
                  severity_score:
                    item.severity_score !== null &&
                    item.severity_score !== undefined &&
                    item.severity_score !== ""
                      ? Number(item.severity_score)
                      : null,
                  source: "historical",
                });
              }
            });
          }
        }

        if (repRes.ok) {
          const repData = await repRes.json();
          if (Array.isArray(repData)) {
            repData.forEach((item: any) => {
              const lat = Number(item.latitude);
              const lon = Number(item.longitude);
              if (Number.isFinite(lat) && Number.isFinite(lon)) {
                merged.push({
                  lat,
                  lon,
                  category: item.category ?? "",
                  description: item.description ?? "",
                  source: "reported",
                });
              }
            });
          }
        }

        if (active) {
          setAllAccidents(merged);
          setStatusNote(`โหลดข้อมูลอุบัติเหตุแล้ว ${merged.length.toLocaleString()} จุด`);
        }
      } catch {
        if (active) {
          setStatusNote("ไม่สามารถโหลดข้อมูลอุบัติเหตุจาก Backend ได้");
        }
      }

      const paramLat = Number(params.destLat);
      const paramLon = Number(params.destLon);
      if (
        active &&
        Number.isFinite(paramLat) &&
        Number.isFinite(paramLon) &&
        (paramLat !== 0 || paramLon !== 0)
      ) {
        const presetDest: PlaceItem = {
          place_id: Date.now(),
          display_name: params.destName || "ปลายทางที่เลือกจากแผนที่",
          latitude: paramLat,
          longitude: paramLon,
        };
        await prepareRouteContext(presetDest, currentOrigin, merged);
      }
    })();

    return () => {
      active = false;
    };
  }, [params.destLat, params.destLon, params.destName]);

  async function searchDestination() {
    const q = destQuery.trim();
    if (q.length < 2) return;

    try {
      const url =
        "https://nominatim.openstreetmap.org/search?" +
        new URLSearchParams({
          q,
          format: "jsonv2",
          limit: "4",
          "accept-language": "th",
        }).toString();

      const res = await fetch(url, { headers: { Accept: "application/json" } });
      const data = await res.json();
      if (Array.isArray(data)) {
        setPlaces(
          data.map((d: any) => ({
            place_id: Number(d.place_id),
            display_name: String(d.display_name),
            latitude: Number(d.lat),
            longitude: Number(d.lon),
          }))
        );
      }
    } catch {
      setStatusNote("ค้นหาปลายทางไม่สำเร็จ");
    }
  }

  async function prepareRouteContext(
    dest: PlaceItem,
    startPos: GPSPosition = origin,
    accidentsPool: AccidentRecord[] = allAccidents
  ) {
    setSelectedDest(dest);
    setPlaces([]);
    setLoadingRoute(true);

    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${startPos.longitude},${startPos.latitude};${dest.longitude},${dest.latitude}?overview=simplified&geometries=geojson`;
      const res = await fetch(url);
      const data = await res.json();
      const route = data?.routes?.[0];

      const latlngs: [number, number][] = Array.isArray(route?.geometry?.coordinates)
        ? route.geometry.coordinates.map(([lon, lat]: number[]) => [lat, lon])
        : [
            [startPos.latitude, startPos.longitude],
            [dest.latitude, dest.longitude],
          ];

      const nearby = findAccidentsNearRoute(latlngs, accidentsPool, 0.8);
      const payload: RouteSummaryPayload = {
        origin: startPos,
        destinationName: dest.display_name,
        destination: { latitude: dest.latitude, longitude: dest.longitude },
        distanceKm: route?.distance ? Number(route.distance) / 1000 : haversineKm(startPos, dest),
        durationMin: route?.duration ? Math.round(Number(route.duration) / 60) : 15,
        nearbyAccidents: nearby,
      };

      setRouteContext(payload);
      const initialSummary = await askRouteRiskAi({
        question: "สรุปสถิติอุบัติเหตุตามเส้นทางนี้",
        routeContext: payload,
        cloudEndpoint: CLOUD_AI_CHAT_URL,
        useCloud: USE_CLOUD_AI,
        authToken: await SecureStore.getItemAsync("auth_token"),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-route-${Date.now()}`,
          sender: "ai",
          text: initialSummary,
          timestamp: nowTimeLabel(),
        },
      ]);
    } catch {
      setStatusNote("คำนวณเส้นทางไม่สำเร็จ");
    } finally {
      setLoadingRoute(false);
    }
  }

  async function handleAsk(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || sendingChat) return;

    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        sender: "user",
        text: trimmed,
        timestamp: nowTimeLabel(),
      },
    ]);
    setChatInput("");
    setSendingChat(true);

    try {
      const token = await SecureStore.getItemAsync("auth_token");
      const reply = await askRouteRiskAi({
        question: trimmed,
        routeContext,
        cloudEndpoint: CLOUD_AI_CHAT_URL,
        useCloud: USE_CLOUD_AI,
        authToken: token,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now() + 1}`,
          sender: "ai",
          text: reply,
          timestamp: nowTimeLabel(),
        },
      ]);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now() + 1}`,
          sender: "ai",
          text: `ไม่สามารถเรียก AI ได้ในขณะนี้ (${detail})`,
          timestamp: nowTimeLabel(),
        },
      ]);
    } finally {
      setSendingChat(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>กลับ</Text>
          </Pressable>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.title}>แชต AI สรุปความเสี่ยงเส้นทาง</Text>
            <Text style={styles.subNote}>{statusNote}</Text>
          </View>
        </View>

        <View style={styles.topCard}>
          <View style={styles.row}>
            <TextInput
              style={styles.input}
              placeholder="พิมพ์ปลายทางเพื่อวิเคราะห์เส้นทาง..."
              value={destQuery}
              onChangeText={setDestQuery}
              onSubmitEditing={searchDestination}
            />
            <Pressable style={styles.btn} onPress={searchDestination}>
              <Text style={styles.btnText}>ค้นหา</Text>
            </Pressable>
          </View>

          {places.length > 0 && (
            <View style={styles.placeBox}>
              {places.map((p) => (
                <Pressable
                  key={p.place_id}
                  style={styles.placeItem}
                  onPress={() => prepareRouteContext(p)}
                >
                  <Text numberOfLines={2} style={styles.placeText}>
                    {p.display_name}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {loadingRoute && (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color="#1769AA" />
              <Text style={styles.loadingText}>กำลังคำนวณเส้นทางและจุดอุบัติเหตุ...</Text>
            </View>
          )}

          {selectedDest && !loadingRoute && (
            <Text style={styles.selectedText} numberOfLines={1}>
              ปลายทาง: {selectedDest.display_name}
            </Text>
          )}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickRow}>
            <Pressable
              style={styles.chip}
              onPress={() => handleAsk("เส้นทางนี้มีอุบัติเหตุเกิดมากน้อยแค่ไหน")}
            >
              <Text style={styles.chipText}>สรุปสถิติอุบัติเหตุตามทาง</Text>
            </Pressable>
            <Pressable
              style={styles.chip}
              onPress={() => handleAsk("จุดไหนควรระวังเป็นพิเศษ")}
            >
              <Text style={styles.chipText}>จุดเสี่ยงที่ควรระวัง</Text>
            </Pressable>
          </ScrollView>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.chatList}
          contentContainerStyle={styles.chatContent}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.map((m) => (
            <View
              key={m.id}
              style={[
                styles.bubble,
                m.sender === "user" ? styles.userBubble : styles.aiBubble,
              ]}
            >
              <Text
                style={[
                  styles.bubbleText,
                  m.sender === "user" ? styles.userText : styles.aiText,
                ]}
              >
                {m.text}
              </Text>
              <Text style={styles.timeText}>{m.timestamp}</Text>
            </View>
          ))}
          {sendingChat && <ActivityIndicator size="small" color="#1769AA" />}
        </ScrollView>

        <View style={styles.inputBar}>
          <TextInput
            style={styles.chatInput}
            placeholder="ถามเกี่ยวกับเส้นทางและจุดอุบัติเหตุ..."
            value={chatInput}
            onChangeText={setChatInput}
            onSubmitEditing={() => handleAsk(chatInput)}
          />
          <Pressable style={styles.sendBtn} onPress={() => handleAsk(chatInput)}>
            <Text style={styles.btnText}>ส่ง</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFBEB" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1.5,
    borderBottomColor: "#FACC15",
    gap: 10,
  },
  backBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#FEF08A",
    borderWidth: 1,
    borderColor: "#F59E0B",
  },
  backText: { fontSize: 13, fontWeight: "700", color: "#9A3412" },
  headerTitleWrap: { flex: 1 },
  title: { fontSize: 16, fontWeight: "700", color: "#9A3412" },
  subNote: { fontSize: 11, color: "#B45309", marginTop: 1 },
  topCard: {
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: "#FDE047",
    shadowColor: "#EA580C",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  row: { flexDirection: "row", gap: 8 },
  input: {
    flex: 1,
    height: 42,
    borderWidth: 1.5,
    borderColor: "#FACC15",
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: "#FFFFFF",
    color: "#431407",
  },
  btn: {
    backgroundColor: "#EA580C",
    borderWidth: 1.5,
    borderColor: "#FACC15",
    borderRadius: 10,
    paddingHorizontal: 15,
    justifyContent: "center",
    shadowColor: "#EA580C",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  btnText: { color: "#FFFFFF", fontWeight: "700" },
  placeBox: {
    marginTop: 6,
    borderWidth: 1.5,
    borderColor: "#FACC15",
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
  },
  placeItem: {
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#FEF08A",
  },
  placeText: { fontSize: 13, color: "#431407" },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 },
  loadingText: { fontSize: 12, color: "#9A3412" },
  selectedText: {
    fontSize: 12,
    color: "#DC2626",
    fontWeight: "600",
    marginTop: 6,
  },
  quickRow: { marginTop: 8 },
  chip: {
    backgroundColor: "#FEF9C3",
    borderWidth: 1,
    borderColor: "#FACC15",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  chipText: { fontSize: 12, color: "#9A3412", fontWeight: "600" },
  chatList: { flex: 1 },
  chatContent: { padding: 12, gap: 10 },
  bubble: {
    maxWidth: "86%",
    padding: 12,
    borderRadius: 14,
    shadowColor: "#EA580C",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: "#EA580C",
    borderWidth: 1.5,
    borderColor: "#FACC15",
  },
  aiBubble: {
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#FDE047",
  },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  userText: { color: "#FFFFFF", fontWeight: "500" },
  aiText: { color: "#431407" },
  timeText: {
    fontSize: 10,
    color: "#FDE047",
    marginTop: 4,
    textAlign: "right",
  },
  inputBar: {
    flexDirection: "row",
    gap: 8,
    padding: 10,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1.5,
    borderTopColor: "#FACC15",
  },
  chatInput: {
    flex: 1,
    height: 42,
    borderWidth: 1.5,
    borderColor: "#FACC15",
    borderRadius: 20,
    paddingHorizontal: 14,
    backgroundColor: "#FFFBEB",
    color: "#431407",
  },
  sendBtn: {
    backgroundColor: "#DC2626",
    borderWidth: 1.5,
    borderColor: "#FACC15",
    borderRadius: 20,
    paddingHorizontal: 18,
    justifyContent: "center",
    shadowColor: "#DC2626",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
});