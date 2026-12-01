const toMs = (r) => new Date(`${r.date}T${r.time}`).getTime()

function distanceMeters(a, b) {
  const R = 6371000
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

// คืนค่าเป็น Set ของ id ที่อาจซ้ำ: ห่างไม่เกิน 100 ม. และเวลาห่างไม่เกิน 30 นาที
export function findDuplicateIds(reports, maxMeters = 100, maxMinutes = 30) {
  const ids = new Set()
  for (let i = 0; i < reports.length; i++) {
    for (let j = i + 1; j < reports.length; j++) {
      const close = distanceMeters(reports[i], reports[j]) <= maxMeters
      const soon = Math.abs(toMs(reports[i]) - toMs(reports[j])) <= maxMinutes * 60000
      if (close && soon) {
        ids.add(reports[i].id)
        ids.add(reports[j].id)
      }
    }
  }
  return ids
}