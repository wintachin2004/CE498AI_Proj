import {
  AccidentRecord,
  buildLocalRiskSummary,
  findAccidentsNearRoute,
  haversineKm,
} from "../src/services/routeRiskChat";

describe("AI Route Chat - route risk calculation & summary", () => {
  const sampleAccidents: AccidentRecord[] = [
    {
      lat: 13.7565,
      lon: 100.502,
      province: "กรุงเทพมหานคร",
      severity_score: 4.2,
      source: "historical",
      description: "จุดตัดทางแยกและรถหนาแน่น",
    },
    {
      lat: 13.7652,
      lon: 100.5382,
      province: "กรุงเทพมหานคร",
      severity_score: 3.9,
      source: "reported",
      category: "รถเฉี่ยวชน",
      description: "ผู้ใช้แจ้งอุบัติเหตุเปลี่ยนเลนกะทันหัน",
    },
    {
      lat: 14.8,
      lon: 101.2,
      province: "นครราชสีมา",
      severity_score: 5.0,
      source: "historical",
      description: "นอกเส้นทางที่กำลังเดินทาง",
    },
  ];

  test("คำนวณระยะห่างระหว่างพิกัด GPS เป็นกิโลเมตรได้ถูกต้อง", () => {
    const dist = haversineKm(
      { latitude: 13.7563, longitude: 100.5018 },
      { latitude: 13.765, longitude: 100.538 }
    );
    expect(dist).toBeGreaterThan(3.5);
    expect(dist).toBeLessThan(4.5);
  });

  test("กรองเฉพาะจุดอุบัติเหตุที่อยู่ใกล้เส้นทางตามระยะที่กำหนด", () => {
    const routeLatLngs: [number, number][] = [
      [13.7563, 100.5018],
      [13.758, 100.506],
      [13.76, 100.511],
      [13.762, 100.516],
      [13.764, 100.522],
      [13.765, 100.538],
    ];

    const nearby = findAccidentsNearRoute(routeLatLngs, sampleAccidents, 0.8);
    expect(nearby).toHaveLength(2);
    expect(nearby.some((item) => item.description?.includes("นอกเส้นทาง"))).toBe(false);
  });

  test("สรุปข้อมูลความเสี่ยงตามเส้นทางเป็นข้อความพร้อมส่งให้ AI / แสดงผล", () => {
    const summary = buildLocalRiskSummary(
      {
        origin: { latitude: 13.7563, longitude: 100.5018 },
        destinationName: "อนุสาวรีย์ชัยสมรภูมิ",
        destination: { latitude: 13.7649, longitude: 100.5383 },
        distanceKm: 4.3,
        durationMin: 15,
        nearbyAccidents: sampleAccidents.slice(0, 2),
      },
      "เส้นทางนี้มีอุบัติเหตุเกิดมากน้อยแค่ไหน"
    );

    expect(summary).toContain("อนุสาวรีย์ชัยสมรภูมิ");
    expect(summary).toContain("2 จุด");
    expect(summary).toContain("ย้อนหลัง 1");
    expect(summary).toContain("รายงานผู้ใช้ 1");
  });
});