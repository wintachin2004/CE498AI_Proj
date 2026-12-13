import { useState } from "react";
import Dashboard from "./Dashboard";
import { mockReports } from "../data/mockReports";
import { mockRiskZones } from "../data/mockRiskZones";
import LiveMap from "./LiveMap";
import Stats from "./Stats";
import RiskZones from "./RiskZones";
import UserManagement from './UserManagement'


const MENU = [
  { key: "dashboard", label: "ตรวจสอบรายงาน" },
  { key: "live-map", label: "แผนที่เหตุการณ์" },
  { key: "stats", label: "สถิติ" },
  { key: "hazards", label: "จัดการจุดเสี่ยง" },
  { key: "users", label: "จัดการผู้ใช้งาน" },
  { key: "analytics", label: "AI Analytics" },
];

function Sidebar({ active, onSelect, onLogout, open, onClose, reports }) {
  const pendingCount = reports.filter((r) => r.status === "pending").length;
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={onClose}
        />
      )}
 
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#122c4d] text-white transition-transform md:static md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-6 py-6 text-lg font-bold">SafeRoute AI Admin</div>
 
        <nav className="flex-1 space-y-1 px-3">
          {MENU.map((item) => {
            const isActive = item.key === active;
            return (
              <button
                key={item.key}
                onClick={() => {
                  onSelect(item.key);
                  onClose();
                }}
                aria-current={isActive ? "page" : undefined}
                className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  isActive
                    ? "bg-white font-semibold text-[#0f233b]"
                    : "text-white/80 hover:bg-white/10"
                }`}
              >
                {item.label}
                {item.key === "dashboard" && pendingCount > 0 && (
                  <span className="ml-2 rounded-full bg-red-500 px-2 py-0.5 text-xs text-white">
                    {pendingCount}
                 </span>
                )}
              </button>
            );
          })}
        </nav>
 
        <div className="border-t border-white/15 p-3">
          <button
            onClick={onLogout}
            className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-white/80 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            ออกจากระบบ
          </button>
        </div>
      </aside>
    </>
  );
}
 
function ComingSoon({ title }) {
  return (
    <div className="rounded-xl bg-white p-8 shadow-sm">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-gray-500">
        หน้านี้ยังอยู่ระหว่างพัฒนา
      </p>
    </div>
  );
}
 
export default function AdminLayout({ onLogout = () => {} }) {
  const [page, setPage] = useState("dashboard");
  const [open, setOpen] = useState(false);
  const [reports, setReports] = useState(mockReports);
  const [zones, setZones] = useState(mockRiskZones);
 
  const current = MENU.find((m) => m.key === page);

  return (
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar
        active={page}
        onSelect={setPage}
        onLogout={onLogout}
        open={open}
        onClose={() => setOpen(false)}
        reports={reports}
      />
 
      <main className="flex-1 p-4 md:p-8">
        <button
          onClick={() => setOpen(true)}
          className="mb-4 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm md:hidden"
        >
          เมนู
        </button>
 
        {page === "dashboard" ? (
          <Dashboard
            onLogout={onLogout}
            reports={reports}
            setReports={setReports}
          />
        ) : page === "live-map" ? (
          <LiveMap reports={reports} />
        ) : page === "stats" ? (
          <Stats reports={reports} />
        ) : page === "hazards" ? (
          <RiskZones zones={zones} setZones={setZones} />
        ) : page === "users" ? (
          <UserManagement />
        ) : (
          <ComingSoon title={current.label} />
        )}
      </main>
    </div>
  );
}