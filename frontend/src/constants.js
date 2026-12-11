export const SEVERITY = {
  high: { label: 'รุนแรง', color: '#dc2626' },
  medium: { label: 'ปานกลาง', color: '#f59e0b' },
  low: { label: 'เล็กน้อย', color: '#16a34a' },
}

export const REPORT_STATUS = {
  pending: 'รออนุมัติ',
  approved: 'อนุมัติแล้ว',
  rejected: 'ปฏิเสธ',
}

export const EVENT_TYPES = {
  accident: 'อุบัติเหตุ',
  flood: 'น้ำท่วม',
  road_closed: 'ถนนปิด/ชำรุด',
  fallen_tree: 'ต้นไม้ล้มขวางทาง',
  other: 'อื่น ๆ',
}