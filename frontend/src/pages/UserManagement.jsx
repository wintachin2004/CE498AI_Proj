import { useState } from "react";

// ข้อมูลจำลอง เปลี่ยนเป็นเรียก API ตอนมีดาต้าเบส
const mockUsers = [
    { id: 1, name: "Test001", email: "test001@gmail.com", reportCount: 5, rejectedCount: 0, status: "active" },
    { id: 2, name: "Test002", email: "test002@gmail.com", reportCount: 12, rejectedCount: 7, status: "active" },
    { id: 3, name: "Test003", email: "test003@gmail.com", reportCount: 3, rejectedCount: 3, status: "suspended" },
];

export default function UserManagement() {
    const [users, setUsers] = useState(mockUsers);
    const [search, setSearch] = useState("");

    const keyword = search.trim().toLowerCase();
    const shown = users.filter((u) =>
        `${u.name} ${u.email}`.toLowerCase().includes(keyword)
    );

    const toggle = (user) => {
        const action = user.status === "active" ? "ระงับบัญชี" : "ปลดระงับ";
        if (!window.confirm(`ต้องการ${action} ${user.name} ใช่ไหม`)) return;
        setUsers(users.map((u) =>
            u.id === user.id
                ? { ...u, status: u.status === "active" ? "suspended" : "active" }
                : u
            )
        );
    };
        
    return (
        <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">จัดการผู้ใช้งาน</h2>

            <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อหรืออีเมล"
                className="mb-4 w-full max-w-sm rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="border-b text-gray-500">
                        <tr>
                            {["ชื่อ", "อีเมล", "รายงาน", "ถูกปฏิเสธ", "สถานะ", "จัดการ"].map((h) => (
                                <th key={h} className="py-2 pr-4 font-medium">{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {shown.map((u) => (
                            <tr key={u.id} className="border-b">
                                <td className="py-3 pr-4">{u.name}</td>
                                <td className="py-3 pr-4">{u.email}</td>
                                <td className="py-3 pr-4">{u.reportCount}</td>
                                <td className="py-3 pr-4">{u.rejectedCount}</td>
                                <td className={`py-3 pr-4 ${u.status === "active" ? "text-green-700" : "text-red-600"}`}>
                                    {u.status === "active" ? "ใช้งานอยู่" : "ถูกระงับ"}
                                </td>
                                <td className="py-3">
                                    <button
                                        onClick={() => toggle(u)}
                                        className={`rounded-lg px-3 py-1 text-white ${u.status === "active" ? "bg-red-600" : "bg-green-700"}`}
                                    >
                                        {u.status === "active" ? "ระงับบัญชี" : "ปลดระงับ"}
                                    </button>
                                </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            );
        }