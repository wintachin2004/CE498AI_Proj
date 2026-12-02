export default function Stats({ reports = [] }) {
    const totalCount = reports.length;
    const pendingCount = reports.filter((r) => r.status === "pending").length;
    const approvedCount = reports.filter((r) => r.status === "approved").length;
    const rejectedCount = reports.filter((r) => r.status === "rejected").length;

    const highCount = reports.filter((r) => r.severity === "high").length;
    const mediumCount = reports.filter((r) => r.severity === "medium").length;
    const lowCount = reports.filter((r) => r.severity === "low").length;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">สถิติรายงานเหตุการณ์</h1>
                <p className="mt-1 text-sm text-slate-500">
                    สรุปภาพรวมสถานะและความรุนแรงของข้อมูลจากรายงานในระบบ
                </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">รายงานทั้งหมด</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{totalCount}</p>
            </div>

            <div className="rounded-xl bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">รออนุมัติ</p>
                <p className="mt-2 text-2xl font-bold text-amber-600">{pendingCount}</p>
            </div>

            <div className="rounded-xl bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">อนุมัติแล้ว</p>
                <p className="mt-2 text-2xl font-bold text-emerald-600">{approvedCount}</p>
            </div>

            <div className="rounded-xl bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">ปฏิเสธ</p>
                <p className="mt-2 text-2xl font-bold text-rose-600">{rejectedCount}</p>
            </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold text-slate-900">
                    สัดส่วนตามระดับความรุนแรง
                </h2>
                <div className="mt-4 space-y-3 text-sm">
                    <div className="flex items-center justify-between">
                        <span className="text-slate-600">รุนแรง</span>
                        <span className="font-semibold text-rose-600">{highCount} รายการ</span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-slate-600">ปานกลาง</span>
                        <span className="font-semibold text-amber-600">{mediumCount} รายการ</span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-slate-600">เล็กน้อย</span>
                        <span className="font-semibold text-emerald-600">{lowCount} รายการ</span>
                    </div>
                </div>
            </div>

            <div className="rounded-xl bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold text-slate-900">
                    ความพร้อมของข้อมูลสำหรับแผนที่และ AI
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    มีรายงานที่อนุมัติแล้ว{" "}
                    <span className="font-semibold text-slate-900">{approvedCount}</span>{" "}
                    รายการจากทั้งหมด {totalCount} รายการ ซึ่งเป็นชุดข้อมูลที่พร้อมใช้แสดงบนแผนที่และนำไปต่อยอดปรับปรุงโมเดลต่อไป[cite: 8, 11]
                </p>
            </div>
        </div>
    </div>
);
}
       