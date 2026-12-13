export type GPSPosition = {
  latitude: number;
  longitude: number;
};

export type AccidentRecord = {
  lat: number;
  lon: number;
  province?: string | null;
  severity_score?: number | null;
  source: "historical" | "reported";
  category?: string;
  description?: string;
};

export type RouteSummaryPayload = {
  origin: GPSPosition;
  destinationName: string;
  destination: GPSPosition;
  distanceKm: number;
  durationMin: number;
  nearbyAccidents: AccidentRecord[];
};

export function haversineKm(a: GPSPosition, b: GPSPosition): number {
  const R = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;

  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export function findAccidentsNearRoute(
  routeLatLngs: [number, number][],
  allAccidents: AccidentRecord[],
  thresholdKm = 0.8
): AccidentRecord[] {
  const sampled = routeLatLngs.filter((_, idx) => idx % 5 === 0);
  if (sampled.length === 0 && routeLatLngs.length > 0) {
    sampled.push(routeLatLngs[0]);
  }

  return allAccidents.filter((acc) => {
    const accPos = { latitude: acc.lat, longitude: acc.lon };
    return sampled.some(
      ([lat, lon]) => haversineKm({ latitude: lat, longitude: lon }, accPos) <= thresholdKm
    );
  });
}

export function buildLocalRiskSummary(
  payload: RouteSummaryPayload,
  question: string
): string {
  const { destinationName, distanceKm, durationMin, nearbyAccidents } = payload;
  const total = nearbyAccidents.length;
  const historicalCount = nearbyAccidents.filter((a) => a.source === "historical").length;
  const reportedCount = nearbyAccidents.filter((a) => a.source === "reported").length;

  const scores = nearbyAccidents
    .map((a) => Number(a.severity_score))
    .filter((n) => Number.isFinite(n));
  const avgSeverity =
    scores.length > 0 ? (scores.reduce((sum, v) => sum + v, 0) / scores.length).toFixed(2) : "-";

  let level = "ความเสี่ยงต่ำ";
  if (total >= 3 || Number(avgSeverity) >= 4.0) {
    level = "ความเสี่ยงปานกลางถึงสูง";
  } else if (total >= 1) {
    level = "ความเสี่ยงปานกลาง";
  }

  const highlights = nearbyAccidents
    .slice(0, 3)
    .map((item, idx) => {
      const tag = item.source === "historical" ? "ข้อมูลย้อนหลัง" : "รายงานผู้ใช้";
      const detail = item.description || item.category || item.province || "จุดเกิดเหตุ";
      return `${idx + 1}. [${tag}] ${detail} (คะแนนความรุนแรง: ${item.severity_score ?? "-"})`;
    })
    .join("\n");

  return [
    `สรุปเส้นทางไป "${destinationName}" (${distanceKm.toFixed(1)} กม., ~${durationMin} นาที)`,
    `ระดับความเสี่ยงโดยรวม: ${level}`,
    `จุดอุบัติเหตุที่พบใกล้เส้นทาง: ${total} จุด (ย้อนหลัง ${historicalCount} จุด / รายงานผู้ใช้ ${reportedCount} จุด)`,
    `คะแนนความรุนแรงเฉลี่ย: ${avgSeverity}`,
    highlights ? `\nจุดเด่นที่ควรระวัง:\n${highlights}` : "\nไม่พบจุดอุบัติเหตุในระยะใกล้เส้นทางตามข้อมูลที่มีอยู่",
    question
      ? `\nคำตอบสำหรับคำถาม "${question}": แนะนำให้ระมัดระวังบริเวณทางแยก จุดเปลี่ยนเลน และตรวจสอบสภาพจราจรก่อนออกเดินทางครับ`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function askRouteRiskAi(params: {
  question: string;
  routeContext: RouteSummaryPayload | null;
  cloudEndpoint: string;
  useCloud: boolean;
  authToken?: string | null;
}): Promise<string> {
  const { question, routeContext, cloudEndpoint, useCloud, authToken } = params;

  if (!routeContext) {
    return "กรุณาเลือกเส้นทางปลายทางก่อน เพื่อให้ระบบดึงข้อมูลจุดอุบัติเหตุตามเส้นทางมาสรุปความเสี่ยงให้ครับ";
  }

  if (!useCloud) {
    return buildLocalRiskSummary(routeContext, question);
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(cloudEndpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({ question, routeContext }),
  });

  if (!res.ok) {
    throw new Error(`Cloud AI HTTP ${res.status}`);
  }

  const data = await res.json();
  return data.reply || data.message || "ไม่ได้รับคำตอบจาก Cloud AI";
}