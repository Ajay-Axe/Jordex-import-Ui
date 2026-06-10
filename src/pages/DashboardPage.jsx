import { useEffect, useState, useRef, useCallback } from "react";
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import {
    Mail, Zap, Clock, Cloud, RefreshCw, Cpu, Eye,
    CheckCircle, IndianRupee,
} from "lucide-react";

const API = (url) => fetch(url).then((r) => r.json());
const POST = (url, body) =>
    fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
    }).then((r) => r.json());

function timeAgo(iso) {
    if (!iso) return "--";
    const diff = Math.floor((new Date() - new Date(iso)) / 1000);
    if (diff < 60) return "just now";
    if (diff < 3600) return Math.floor(diff / 60) + "m ago";
    if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
    return new Date(iso).toLocaleDateString();
}

function Toggle({ checked, onChange, color = "#22C55E" }) {
    return (
        <label style={{ position: "relative", display: "inline-block", width: 44, height: 24, cursor: "pointer", flexShrink: 0 }}>
            <input type="checkbox" checked={checked} onChange={onChange}
                style={{ opacity: 0, width: 0, height: 0, position: "absolute" }} />
            <span style={{ position: "absolute", inset: 0, background: checked ? color : "#cbd5e1", borderRadius: 24, transition: ".25s" }}>
                <span style={{ position: "absolute", width: 18, height: 18, left: checked ? 23 : 3, bottom: 3, background: "#fff", borderRadius: "50%", transition: ".25s", boxShadow: "0 1px 3px rgba(0,0,0,.2)" }} />
            </span>
        </label>
    );
}

function StatCard({ icon: Icon, label, value, iconColor, iconBg, desc, index }) {
    return (
        <div style={{ background: "#fff", border: "1px solid #e3e6ee", borderRadius: 14, padding: 20, animation: "fadeUp .4s ease both", animationDelay: index * 60 + "ms" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: "#6b7084", textTransform: "uppercase", letterSpacing: ".6px" }}>{label}</span>
                <div style={{ width: 36, height: 36, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", background: iconBg, color: iconColor }}><Icon size={17} /></div>
            </div>
            <div style={{ fontSize: 30, fontWeight: 800, lineHeight: 1, marginBottom: 5, letterSpacing: "-1px" }}>{value ?? "\u2014"}</div>
            <div style={{ fontSize: 12, color: "#9da3b4" }}>{desc}</div>
        </div>
    );
}

function Card({ children, style }) {
    return <div style={{ background: "#fff", border: "1px solid #e3e6ee", borderRadius: 14, overflow: "hidden", ...style }}>{children}</div>;
}

function CardHeader({ title, actions }) {
    return (
        <div style={{ padding: "14px 20px", borderBottom: "1px solid #e3e6ee", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: "#1a1d26" }}>{title}</span>
            {actions && <div style={{ display: "flex", alignItems: "center", gap: 10 }}>{actions}</div>}
        </div>
    );
}

function Dot({ state }) {
    const c = { idle: "#9da3b4", running: "#16a34a", stopped: "#9da3b4", error: "#dc2626" };
    return <span style={{ width: 8, height: 8, borderRadius: "50%", display: "inline-block", flexShrink: 0, background: c[state] || "#9da3b4", animation: state === "running" ? "pulse 1.2s infinite" : "none" }} />;
}

function Pill({ status }) {
    const map = { pending: { bg: "#fff7ed", color: "#ea580c" }, scraped: { bg: "#eff4ff", color: "#2563eb" }, done: { bg: "#ecfdf5", color: "#16a34a" }, updated: { bg: "#ecfdf5", color: "#16a34a" }, error: { bg: "#fef2f2", color: "#dc2626" } };
    const s = map[status] || { bg: "#f3f4f8", color: "#6b7084" };
    return <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 9px", borderRadius: 20, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color, letterSpacing: ".3px" }}><span style={{ width: 5, height: 5, borderRadius: "50%", background: s.color, display: "inline-block" }} />{status.toUpperCase()}</span>;
}

function LogDot({ tag }) {
    const c = { IMPORT: "#4F46E5", DONE: "#16a34a", ERROR: "#dc2626", TRACKING: "#7c3aed", SCRAPE: "#2563eb", UPDATE: "#16a34a", JORDEX: "#4F46E5", WORKER: "#6b7084", FILES: "#ea580c", STAR: "#4F46E5" };
    return <span style={{ width: 7, height: 7, borderRadius: "50%", flexShrink: 0, marginTop: 4, background: c[tag] || "#9da3b4", display: "inline-block" }} />;
}

function ChartTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    return (
        <div style={{ background: "#fff", border: "1px solid #e3e6ee", borderRadius: 10, padding: "10px 14px", fontSize: 12, boxShadow: "0 4px 16px rgba(0,0,0,.08)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6, color: "#1a1d26" }}>{label}</div>
            {payload.map((p, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: p.fill, display: "inline-block" }} />
                    <span style={{ color: "#6b7084" }}>{p.name}:</span>
                    <span style={{ fontWeight: 600, color: "#1a1d26" }}>{p.value}</span>
                </div>
            ))}
        </div>
    );
}

export default function Dashboard() {
    const [stats, setStats] = useState({});
    const [queue, setQueue] = useState([]);
    const [logs, setLogs] = useState([]);
    const [chartData, setChartData] = useState([]);
    const [workerStatus, setWorkerStatus] = useState({});
    const [jordexStatus, setJordexStatus] = useState({ state: "idle" });
    const [llmUsage, setLlmUsage] = useState(null);
    const [trackingStats, setTrackingStats] = useState(null);
    const [showScraped, setShowScraped] = useState(false);
    const [workerOn, setWorkerOn] = useState(false);
    const [workerLoading, setWorkerLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [showCostMgmt, setShowCostMgmt] = useState(false);
    const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
    const [passwordInput, setPasswordInput] = useState("");
    const [passwordError, setPasswordError] = useState(false);
    const pollRef = useRef(null);

    const refresh = useCallback(async (silent = false) => {
        if (!silent) setRefreshing(true);
        try {
            const [s, l, q, w, jx, llm, trk] = await Promise.all([
                API("/api/dashboard/chart-data").catch(() => ({})),
                API("/api/dashboard/logs?limit=1000").catch(() => ({})),
                API("/api/queue").catch(() => ({})),
                API("/api/worker/status").catch(() => ({})),
                API("/api/jordex/status").catch(() => ({})),
                API("/api/dashboard/llm-usage").catch(() => ({})),
                API("/api/dashboard/tracking-stats").catch(() => ({})),
            ]);
            if (s.ok) {
                // Update stats state with the new chart-data counts format
                setStats({
                    total_processed: s.counts?.total ?? 0,
                    completed: s.counts?.done ?? 0,
                    compared: s.counts?.extracted ?? 0,
                    pending_scrape: s.counts?.pending ?? 0,
                });
            }
            if (l.ok) {
                setLogs((l.logs || []).slice(0, 40));
                const counts = {};
                (l.logs || []).forEach((log) => {
                    const d = (log.timestamp || "").slice(0, 10);
                    if (!d) return;
                    if (!counts[d]) counts[d] = { date: d.slice(5), scraped: 0, completed: 0, errors: 0 };
                    if (["IMPORT", "SCRAPE"].includes(log.action)) counts[d].scraped++;
                    if (["DONE", "UPDATE"].includes(log.action)) counts[d].completed++;
                    if (log.action === "ERROR") counts[d].errors++;
                });
                setChartData(Object.values(counts).sort((a, b) => a.date.localeCompare(b.date)).slice(-14));
            }
            if (q.ok) setQueue((q.queue || []).filter(i => i.status === "pending").slice(0, 8));
            if (w.ok) { setWorkerStatus(w); setWorkerOn((w.running || w.status === "running") && w.mode !== "stopping" && w.mode !== "stopped"); }
            if (jx.ok) setJordexStatus(jx);
            if (llm.ok) setLlmUsage(llm);
            if (trk.ok) setTrackingStats(trk);
        } finally { if (!silent) setRefreshing(false); }
    }, []);

    useEffect(() => { refresh(); pollRef.current = setInterval(() => refresh(true), 8000); return () => clearInterval(pollRef.current); }, [refresh]);

    const toggleWorker = async () => {
        setWorkerLoading(true);
        try {
            if (workerOn) { await POST("/api/worker/mode", { mode: "manual" }); setWorkerOn(false); }
            else { await POST("/api/worker/mode", { mode: "auto" }); setWorkerOn(true); }
            await refresh(true);
        } finally { setWorkerLoading(false); }
    };

    const jordexLabel = { idle: "OFFLINE", starting: "STARTING", logged_in: "ONLINE", processing: "SCRAPING", error: "ERROR", mfa_required: "MFA" };

    return (
        <div style={{ fontFamily: "'DM Sans', sans-serif", background: "#f5f6fa", minHeight: "100vh", color: "#1a1d26" }}>
            <style>{`
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&family=DM+Mono:wght@400;500&display=swap');
@keyframes fadeUp { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }
@keyframes pulse { 0%,100%{opacity:1}50%{opacity:.35} }
@keyframes spin { to { transform: rotate(360deg) } }
* { box-sizing: border-box; }
::-webkit-scrollbar { width: 5px; height: 5px; }
::-webkit-scrollbar-track { background: #f5f6fa; }
::-webkit-scrollbar-thumb { background: #dde1ec; border-radius: 10px; }
table { border-collapse: collapse; width: 100%; }
            `}</style>
            <div style={{ padding: "28px 32px", width: "100%" }}>
                {/* Header */}
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28 }}>
                    <div>
                        <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.5px" }}>Dashboard</div>
                        <div style={{ fontSize: 13, color: "#9da3b4", marginTop: 3 }}>Jordex Import Manager — live overview</div>
                    </div>
                    <button onClick={() => refresh()} disabled={refreshing} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 8, border: "1px solid #e3e6ee", background: "#fff", fontSize: 12, fontWeight: 600, color: "#6b7084", cursor: refreshing ? "not-allowed" : "pointer", fontFamily: "'DM Sans', sans-serif" }}>
                        <RefreshCw size={13} style={{ animation: refreshing ? "spin .8s linear infinite" : "none" }} /> Refresh
                    </button>
                </div>

                {/* ROW 1 — 4 Stats */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 20 }}>
                    <StatCard index={0} label="Emails Processed" value={stats.total_processed ?? 0} icon={Mail} iconColor="#2563eb" iconBg="#eff4ff" desc="Total import emails handled" />
                    <StatCard index={1} label="Completed" value={stats.completed ?? 0} icon={CheckCircle} iconColor="#16a34a" iconBg="#ecfdf5" desc={`${stats.compared ?? 0} compared, ${stats.completed ?? 0} updated`} />
                    <StatCard index={2} label="Pending Scrape" value={stats.pending_scrape ?? 0} icon={Clock} iconColor="#ea580c" iconBg="#fff7ed" desc="OI numbers awaiting scrape" />
                    <StatCard index={3} label="Jordex" value={jordexLabel[jordexStatus.state] || "OFFLINE"} icon={Cloud} iconColor="#7c3aed" iconBg="#f5f3ff" desc="Browser session status" />
                </div>

                {/* ROW 2 — Chart + Worker */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 16, marginBottom: 20 }}>
                    <Card>
                        <CardHeader title="Activity \u2014 Last 14 Days" actions={<div style={{ display: "flex", alignItems: "center", gap: 10 }}><span style={{ fontSize: 11, fontWeight: 700, color: showScraped ? "#2563eb" : "#9da3b4", letterSpacing: ".4px", transition: "color .2s" }}>{showScraped ? "SCRAPED" : "COMPLETED"}</span><Toggle checked={showScraped} onChange={() => setShowScraped(v => !v)} color="#2563eb" /></div>} />
                        <div style={{ padding: "20px 16px 16px" }}>
                            {chartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height={220}>
                                    <BarChart data={chartData} barGap={3} barCategoryGap="30%">
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f1f5" vertical={false} />
                                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#9da3b4" }} axisLine={false} tickLine={false} />
                                        <YAxis tick={{ fontSize: 10, fill: "#9da3b4" }} axisLine={false} tickLine={false} allowDecimals={false} width={28} />
                                        <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f5f6fa" }} />
                                        {showScraped ? <Bar dataKey="scraped" fill="#2563eb" radius={[5, 5, 0, 0]} name="Scraped" maxBarSize={32} /> : <><Bar dataKey="completed" fill="#22C55E" radius={[5, 5, 0, 0]} name="Completed" maxBarSize={32} /><Bar dataKey="errors" fill="#fca5a5" radius={[5, 5, 0, 0]} name="Errors" maxBarSize={32} /></>}
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : <div style={{ height: 220, display: "flex", alignItems: "center", justifyContent: "center", color: "#9da3b4", fontSize: 13 }}>No activity data yet</div>}
                        </div>
                    </Card>

                    <Card>
                        <CardHeader title="Email Worker" />
                        <div style={{ padding: 20 }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 18px", background: workerOn ? "#ecfdf5" : "#f9fafb", borderRadius: 10, border: "1px solid " + (workerOn ? "#bbf7d0" : "#e3e6ee"), marginBottom: 16, transition: "all .25s" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <Dot state={workerOn ? "running" : "idle"} />
                                    <div>
                                        <div style={{ fontSize: 13, fontWeight: 700, color: workerOn ? "#16a34a" : "#1a1d26" }}>{workerOn ? "Running" : "Stopped"}</div>
                                        <div style={{ fontSize: 11, color: "#9da3b4", marginTop: 1 }}>{workerStatus.mode ? workerStatus.mode + " mode" : "email worker"}</div>
                                    </div>
                                </div>
                                {workerLoading ? <div style={{ width: 18, height: 18, border: "2px solid #e3e6ee", borderTopColor: "#4F46E5", borderRadius: "50%", animation: "spin .7s linear infinite" }} /> : <Toggle checked={workerOn} onChange={toggleWorker} color="#22C55E" />}
                            </div>
                            <div style={{ fontSize: 12, color: "#9da3b4", lineHeight: 1.6, marginBottom: 16 }}>Toggle to start or stop the email worker. When active, it scans for new import emails and queues OI numbers automatically.</div>
                            <div style={{ display: "flex", gap: 6 }}>
                                {["auto", "manual"].map(m => <button key={m} onClick={() => POST("/api/worker/mode", { mode: m })} style={{ flex: 1, padding: "6px 10px", borderRadius: 7, fontSize: 11, fontWeight: 700, letterSpacing: ".4px", border: "1px solid " + (workerStatus.mode === m ? "#4F46E5" : "#e3e6ee"), background: workerStatus.mode === m ? "#eff4ff" : "#fff", color: workerStatus.mode === m ? "#4F46E5" : "#9da3b4", cursor: "pointer", fontFamily: "'DM Sans', sans-serif", transition: "all .15s", textTransform: "uppercase" }}>{m}</button>)}
                            </div>
                            {workerStatus.processed_count !== undefined && <div style={{ marginTop: 14, padding: "10px 14px", background: "#f5f6fa", borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}><span style={{ fontSize: 11, color: "#6b7084" }}>Emails processed</span><span style={{ fontSize: 14, fontWeight: 800, color: "#1a1d26", fontFamily: "'DM Mono', monospace" }}>{workerStatus.processed_count}</span></div>}
                        </div>
                    </Card>
                </div>

                {/* ROW 3 — LLM + Tracking */}
                {!showCostMgmt ? (
                    <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
                        <button
                            onClick={() => {
                                setShowPasswordPrompt(true);
                                setPasswordInput("");
                                setPasswordError(false);
                            }}
                            style={{ background: "#1a1d26", color: "#fff", border: "none", borderRadius: 8, padding: "10px 24px", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}
                        >
                            <IndianRupee size={16} /> Cost Management
                        </button>
                    </div>
                ) : (
                    <div style={{ marginBottom: 20 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                            <span style={{ fontSize: 15, fontWeight: 800, color: "#1a1d26" }}>Cost Management & Tracking</span>
                            <button onClick={() => setShowCostMgmt(false)} style={{ background: "#fef2f2", color: "#dc2626", border: "none", borderRadius: 6, padding: "6px 14px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>Close</button>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    {/* LLM Calls with real INR cost */}
                    <Card>
                        <CardHeader title="LLM Calls" actions={llmUsage && <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "3px 10px", borderRadius: 20, background: "#f5f3ff", fontSize: 11, fontWeight: 700, color: "#7c3aed" }}><IndianRupee size={11} />{llmUsage.total_cost_inr?.toFixed(2) || "0.00"}</div>} />
                        <div style={{ padding: 20, display: "flex", alignItems: "flex-start", gap: 16 }}>
                            <div style={{ width: 48, height: 48, borderRadius: 12, background: "#f5f3ff", color: "#7c3aed", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Cpu size={22} /></div>
                            <div style={{ flex: 1 }}>
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                    <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-1px", lineHeight: 1, color: "#1a1d26" }}>{llmUsage?.total_calls ?? 0}</div>
                                    <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-1px", lineHeight: 1, color: "#1a1d26", display: "flex", alignItems: "center", gap: 4 }}><IndianRupee size={28} />{llmUsage?.total_cost_inr?.toFixed(2) || "0.00"}</div>
                                </div>
                                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#9da3b4", marginTop: 4 }}>
                                    <span>Total Gemini API calls</span>
                                    <span>Total Cost</span>
                                </div>
                                <div style={{ marginTop: 14 }}>
                                    {(llmUsage?.breakdown || []).map(row => (
                                        <div key={row.type} style={{ marginBottom: 8 }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 3 }}>
                                                <span style={{ color: "#6b7084" }}>{row.label}</span>
                                                <span style={{ fontWeight: 700, fontFamily: "'DM Mono',monospace", color: "#7c3aed" }}>{row.count} calls</span>
                                            </div>
                                            <div style={{ height: 4, background: "#f3f4f8", borderRadius: 10, overflow: "hidden" }}>
                                                <div style={{ height: "100%", borderRadius: 10, background: "#7c3aed", width: Math.min(100, row.count > 0 ? Math.max(20, (row.count / Math.max(llmUsage?.total_calls || 1, 1)) * 100) : 0) + "%", transition: "width .6s ease" }} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </Card>

                    {/* Vision Tracking with real counts */}
                    <Card>
                        <CardHeader title="Vision Tracking" actions={trackingStats && <span style={{ padding: "3px 10px", borderRadius: 20, background: "#ecfdf5", fontSize: 11, fontWeight: 700, color: "#16a34a" }}>{trackingStats.total_oi_tracked} OIs tracked</span>} />
                        <div style={{ padding: 20, display: "flex", alignItems: "flex-start", gap: 16 }}>
                            <div style={{ width: 48, height: 48, borderRadius: 12, background: "#ecfdf5", color: "#16a34a", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Eye size={22} /></div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-1px", lineHeight: 1 }}>{trackingStats?.total_containers ?? 0}</div>
                                <div style={{ fontSize: 12, color: "#9da3b4", marginTop: 4 }}>Containers tracked via screenshot</div>
                                <div style={{ marginTop: 14 }}>
                                    {[
                                        { label: "Containers Tracked", val: trackingStats?.total_containers ?? 0, color: "#16a34a" },
                                        { label: "Screenshots Taken", val: trackingStats?.total_screenshots ?? 0, color: "#22C55E" },
                                        { label: "OIs with Tracking", val: trackingStats?.total_oi_tracked ?? 0, color: "#059669" },
                                    ].map(row => (
                                        <div key={row.label} style={{ marginBottom: 8 }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 3 }}>
                                                <span style={{ color: "#6b7084" }}>{row.label}</span>
                                                <span style={{ fontWeight: 700, fontFamily: "'DM Mono',monospace", color: row.color }}>{row.val}</span>
                                            </div>
                                            <div style={{ height: 4, background: "#f3f4f8", borderRadius: 10, overflow: "hidden" }}>
                                                <div style={{ height: "100%", borderRadius: 10, background: row.color, width: Math.min(100, row.val > 0 ? Math.max(20, (row.val / Math.max(trackingStats?.total_containers || 1, 1)) * 100) : 0) + "%", transition: "width .6s ease" }} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </Card>
                        </div>
                    </div>
                )}

                {/* ROW 4 — Pending Queue */}
                <Card style={{ marginBottom: 20 }}>
                    <CardHeader title="Pending Queue" actions={<span style={{ fontSize: 11, fontWeight: 700, background: queue.length > 0 ? "#fff7ed" : "#f5f6fa", color: queue.length > 0 ? "#ea580c" : "#9da3b4", padding: "3px 10px", borderRadius: 20 }}>{queue.length} OI pending</span>} />
                    {queue.length === 0 ? <div style={{ padding: 40, textAlign: "center", color: "#9da3b4", fontSize: 13 }}>No pending items — queue is clear</div> : (
                        <div style={{ overflowX: "auto" }}>
                            <table>
                                <thead><tr style={{ background: "#fafbfd" }}>
                                    {["OI Number", "Carrier", "BL Ref", "Vessel", "Route", "Status", "Queued"].map(h => <th key={h} style={{ textAlign: "left", fontSize: 10, fontWeight: 700, color: "#9da3b4", textTransform: "uppercase", letterSpacing: ".6px", padding: "9px 16px", borderBottom: "1px solid #e3e6ee" }}>{h}</th>)}
                                </tr></thead>
                                <tbody>{queue.map((item, i) => {
                                    const s = item.extraction_summary || {}; return (
                                        <tr key={i} onMouseEnter={e => e.currentTarget.style.background = "#fafbfd"} onMouseLeave={e => e.currentTarget.style.background = ""} style={{ borderBottom: "1px solid #f3f4f8", transition: "background .1s" }}>
                                            <td style={{ padding: "9px 16px", fontWeight: 700, fontFamily: "'DM Mono',monospace", fontSize: 12 }}>{item.oi_number || item.folder || "\u2014"}</td>
                                            <td style={{ padding: "9px 16px", fontSize: 12, color: "#6b7084" }}>{item.carrier || "\u2014"}</td>
                                            <td style={{ padding: "9px 16px", fontFamily: "'DM Mono',monospace", fontSize: 11, color: "#6b7084" }}>{s.reference_number || "--"}</td>
                                            <td style={{ padding: "9px 16px", fontSize: 12 }}>{s.vessel || "--"}</td>
                                            <td style={{ padding: "9px 16px", fontSize: 11, color: "#6b7084" }}>{s.port_of_loading ? s.port_of_loading + " \u2192 " + (s.port_of_discharge || "?") : "--"}</td>
                                            <td style={{ padding: "9px 16px" }}><Pill status={item.status || "pending"} /></td>
                                            <td style={{ padding: "9px 16px", fontSize: 11, color: "#9da3b4" }}>{timeAgo(item.queued_at)}</td>
                                        </tr>
                                    );
                                })}</tbody>
                            </table>
                        </div>
                    )}
                </Card>

                {/* ROW 5 — Activity Log */}
                <Card>
                    <CardHeader title="Activity Log" actions={<button onClick={() => refresh()} style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 12px", borderRadius: 7, border: "1px solid #e3e6ee", background: "#fff", fontSize: 11, fontWeight: 600, color: "#6b7084", cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}><RefreshCw size={11} /> Refresh</button>} />
                    <div style={{ maxHeight: 300, overflowY: "auto" }}>
                        {logs.length === 0 ? <div style={{ padding: 40, textAlign: "center", color: "#9da3b4", fontSize: 13 }}>No activity yet.</div> : logs.map((log, i) => (
                            <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "9px 20px", borderBottom: i < logs.length - 1 ? "1px solid #f3f4f8" : "none" }}>
                                <LogDot tag={log.tag || log.action} />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".4px", fontFamily: "'DM Mono',monospace", color: { IMPORT: "#4F46E5", DONE: "#16a34a", ERROR: "#dc2626", TRACKING: "#7c3aed", SCRAPE: "#2563eb", UPDATE: "#16a34a", JORDEX: "#4F46E5", WORKER: "#6b7084" }[log.tag || log.action] || "#9da3b4" }}>{log.tag || log.action}</span>
                                    <div style={{ fontSize: 12, color: "#6b7084", marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{log.message || log.detail}</div>
                                </div>
                                <span style={{ fontSize: 10, color: "#9da3b4", fontFamily: "'DM Mono',monospace", whiteSpace: "nowrap" }}>{timeAgo(log.timestamp)}</span>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
            
            {/* Password Prompt Modal */}
            {showPasswordPrompt && (
                <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
                    <div style={{ background: "#fff", padding: 24, borderRadius: 16, width: 320, boxShadow: "0 10px 25px rgba(0,0,0,0.1)", animation: "fadeUp 0.2s ease" }}>
                        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 8, color: "#1a1d26" }}>Admin Verification</div>
                        <div style={{ fontSize: 13, color: "#6b7084", marginBottom: 20 }}>Enter password to view cost management</div>
                        <input 
                            type="password" 
                            autoFocus
                            placeholder="Password"
                            value={passwordInput}
                            onChange={(e) => {
                                setPasswordInput(e.target.value);
                                setPasswordError(false);
                            }}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    if (passwordInput === "admin123") {
                                        setShowPasswordPrompt(false);
                                        setShowCostMgmt(true);
                                    } else {
                                        setPasswordError(true);
                                    }
                                }
                            }}
                            style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: "1px solid " + (passwordError ? "#ef4444" : "#e3e6ee"), marginBottom: 6, fontSize: 14, outline: "none" }}
                        />
                        {passwordError && <div style={{ color: "#ef4444", fontSize: 11, marginBottom: 14 }}>Incorrect password. Please try again.</div>}
                        {!passwordError && <div style={{ height: 14, marginBottom: 14 }}></div>}
                        
                        <div style={{ display: "flex", gap: 10 }}>
                            <button 
                                onClick={() => setShowPasswordPrompt(false)}
                                style={{ flex: 1, padding: "10px", background: "#f3f4f8", border: "none", borderRadius: 8, color: "#6b7084", fontWeight: 700, cursor: "pointer" }}
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={() => {
                                    if (passwordInput === "admin123") {
                                        setShowPasswordPrompt(false);
                                        setShowCostMgmt(true);
                                    } else {
                                        setPasswordError(true);
                                    }
                                }}
                                style={{ flex: 1, padding: "10px", background: "#4F46E5", border: "none", borderRadius: 8, color: "#fff", fontWeight: 700, cursor: "pointer" }}
                            >
                                Verify
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}