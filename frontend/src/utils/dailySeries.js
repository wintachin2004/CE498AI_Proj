const TH_MONTHS = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.']

const parse = (s) => new Date(`${s}T00:00:00Z`)
const toKey = (d) => d.toISOString().slice(0, 10)
const todayKey = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' })

export function buildDailySeries(reports, range) {
    const counts = {}
    reports.forEach((r) => {
        if (r.date) counts[r.date] = (counts[r.date] || 0) + 1
    })
    const keys = Object.keys(counts).sort()

    let start
    let end = parse(todayKey())
    if (range === 'today') {
        start = end
    } else if (range === '7d') {
        start = new Date(end)
        start.setUTCDate(start.getUTCDate() - 6)
    } else {
        if (!keys.length) return []
        start = parse(keys[0])
        end = parse(keys[keys.length - 1])
    }

    const spanDays = Math.round((end - start) / 86400000) + 1

    if (spanDays > 60) {
        const monthly = {}
        keys.forEach((k) => {
            const m = k.slice(0, 7)
            monthly[m] = (monthly[m] || 0) + counts[k]
        })
        const out = []
        const cur = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1))
        while (cur <= end) {
            out.push({
                label: `${TH_MONTHS[cur.getUTCMonth()]} ${cur.getUTCFullYear()}`,
                value: monthly[toKey(cur).slice(0, 7)] || 0,
            })
            cur.setUTCMonth(cur.getUTCMonth() + 1)
        }
        return out
    }

    const out = []
    for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
        out.push({
            label: `${d.getUTCDate()} ${TH_MONTHS[d.getUTCMonth()]}`,
            value: counts[toKey(d)] || 0,
        })
    }
    return out
}