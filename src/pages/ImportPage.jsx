import { useEffect, useState, useRef, useCallback } from "react";
import {
  Play, Square, Zap, Trash2, RotateCw, Monitor, LogIn, Loader2,
  CheckCircle, XCircle, AlertTriangle, Clock, Mail, Cloud,
} from "lucide-react";

const API = (url, opts) => fetch(url, opts).then((r) => r.json());
const POST = (url, body) =>
  API(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });

function timeAgo(iso) {
  if (!iso) return "--";
  const diff = Math.floor((new Date() - new Date(iso)) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return Math.floor(diff / 60) + "m ago";
  if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
  return new Date(iso).toLocaleDateString();
}

/* ── Stat Card ── */
function StatCard({ label, value, icon: Icon, iconColor, iconBg, desc }) {
  return (
    <div style={{
      background: "#fff",
      border: "1px solid #e3e6ee",
      borderRadius: 12,
      padding: 20,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: "#6b7084", textTransform: "uppercase", letterSpacing: ".5px" }}>
          {label}
        </span>
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: iconBg, color: iconColor,
        }}>
          <Icon size={18} />
        </div>
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, lineHeight: 1, marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 12, color: "#9da3b4" }}>{desc}</div>
    </div>
  );
}

/* ── Status Dot ── */
function StatusDot({ state }) {
  const colorMap = {
    idle: "#9da3b4",
    starting: "#ea580c",
    mfa_required: "#ea580c",
    logged_in: "#16a34a",
    processing: "#ea580c",
    error: "#dc2626",
    running: "#16a34a",
    stopped: "#9da3b4",
  };
  const isPulsing = ["starting", "mfa_required", "processing", "running"].includes(state);
  return (
    <span style={{
      display: "inline-block",
      width: 10, height: 10,
      borderRadius: "50%",
      background: colorMap[state] || "#9da3b4",
      flexShrink: 0,
      animation: isPulsing ? "pulse 1s infinite" : "none",
    }} />
  );
}

/* ── Pill ── */
function Pill({ status }) {
  const map = {
    pending:        { bg: "#fff7ed", color: "#ea580c" },
    processing:     { bg: "#eff4ff", color: "#2563eb" },
    scraping:       { bg: "#eff4ff", color: "#2563eb" },
    scraped:        { bg: "#eff4ff", color: "#2563eb" },
    compared:       { bg: "#f5f3ff", color: "#7c3aed" },
    queued_update:  { bg: "#eff4ff", color: "#2563eb" },
    done:           { bg: "#ecfdf5", color: "#16a34a" },
    updated:        { bg: "#ecfdf5", color: "#16a34a" },
    update_failed:  { bg: "#fef2f2", color: "#dc2626" },
    error:          { bg: "#fef2f2", color: "#dc2626" },
  };
  const s = map[status] || { bg: "#f3f4f8", color: "#6b7084" };
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "3px 10px", borderRadius: 20,
      fontSize: 11, fontWeight: 600,
      background: s.bg, color: s.color,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: s.color, display: "inline-block" }} />
      {status}
    </span>
  );
}

/* ── Section wrapper ── */
function Section({ title, badge, actions, children }) {
  return (
    <div style={{
      background: "#fff",
      border: "1px solid #e3e6ee",
      borderRadius: 12,
      overflow: "hidden",
      marginBottom: 20,
    }}>
      <div style={{
        padding: "14px 20px",
        borderBottom: "1px solid #e3e6ee",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{title}</span>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {actions}
          {badge !== undefined && (
            <span style={{
              fontSize: 11, fontWeight: 600,
              background: "#f5f6fa", color: "#6b7084",
              padding: "3px 10px", borderRadius: 20,
            }}>{badge}</span>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

/* ── Btn ── */
function Btn({ children, variant = "primary", size = "md", disabled, onClick, style }) {
  const variants = {
    primary: { background: "#4F46E5", color: "#fff" },
    danger:  { background: "#dc2626", color: "#fff" },
    green:   { background: "#22C55E", color: "#fff" },
    outline: { background: "none", border: "1px solid #e3e6ee", color: "#6b7084" },
    ghost:   { background: "none", color: "#6b7084" },
  };
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      style={{
        padding: size === "sm" ? "5px 12px" : "8px 16px",
        borderRadius: 8,
        fontSize: size === "sm" ? 12 : 13,
        fontWeight: 600,
        cursor: disabled ? "not-allowed" : "pointer",
        border: "none",
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontFamily: "'DM Sans', sans-serif",
        opacity: disabled ? 0.5 : 1,
        transition: "all .15s",
        ...variants[variant],
        ...style,
      }}
    >
      {children}
    </button>
  );
}

/* ── Log dot ── */
function LogDot({ action }) {
  const colorMap = {
    WORKER:   "#7c3aed",
    JORDEX:   "#4F46E5",
    EXTRACTED:"#16a34a",
    SKIPPED:  "#9da3b4",
    ERROR:    "#dc2626",
    IMPORT:   "#4F46E5",
  };
  return (
    <span style={{
      width: 8, height: 8, borderRadius: "50%", flexShrink: 0, marginTop: 5,
      background: colorMap[action] || "#9da3b4",
      display: "inline-block",
    }} />
  );
}

/* ── Queue tab ── */
function QueueTab({ id, label, active, onClick }) {
  return (
    <span
      onClick={onClick}
      style={{
        cursor: "pointer", fontSize: 12, fontWeight: 600,
        color: active ? "#2563eb" : "#6b7084",
        borderBottom: active ? "2px solid #2563eb" : "none",
        paddingBottom: 5,
      }}
    >{label}</span>
  );
}

/* ── Main page ── */
export default function ImportPage() {
  const [queue, setQueue]           = useState([]);
  const [workerStatus, setWorkerStatus] = useState({});
  const [importStatus, setImportStatus] = useState({});
  const [logs, setLogs]             = useState([]);
  const [processLogs, setProcessLogs] = useState([]);
  const [stats, setStats]           = useState({ total_processed: 0, extracted: 0 });
  const [jordexStatus, setJordexStatus] = useState({ state: "idle", message: "Click Start to login and scrape all pending queue items." });
  const [mfaData, setMfaData]       = useState(null);
  const [loading, setLoading]       = useState({});
  const [activeTab, setActiveTab]   = useState("pending");
  const [mode, setMode]             = useState("manual");
  const pollRef = useRef(null);

  /* ── Fetch ── */
  const refresh = useCallback(async () => {
    const [q, w, imp, l, s, jx] = await Promise.all([
      API("/api/queue").catch(() => ({})),
      API("/api/worker/status").catch(() => ({})),
      API("/api/import/status").catch(() => ({})),
      API("/api/dashboard/logs?limit=30").catch(() => ({})),
      API("/api/dashboard/stats").catch(() => ({})),
      API("/api/jordex/status").catch(() => ({})),
    ]);
    if (q.ok)   setQueue(q.queue || []);
    if (w.ok)   { setWorkerStatus(w); setMode(w.mode || "manual"); }
    if (imp.ok) {
      setImportStatus(imp);
      setProcessLogs(imp.logs || []);
      if (imp.state === "mfa_required") {
        setMfaData({ number: imp.mfa_number, screenshot: imp.mfa_screenshot });
      } else {
        setMfaData(null);
      }
    }
    if (l.ok) setLogs(l.logs || []);
    if (s.ok) setStats(s.stats || {});
    if (jx.ok) setJordexStatus(jx);
  }, []);

  useEffect(() => {
    refresh();
    pollRef.current = setInterval(refresh, 4000);
    return () => clearInterval(pollRef.current);
  }, [refresh]);

  const act = async (key, fn) => {
    setLoading((p) => ({ ...p, [key]: true }));
    try { await fn(); await refresh(); }
    finally { setLoading((p) => ({ ...p, [key]: false })); }
  };

  /* Derived */
  const isRunning    = workerStatus.running || workerStatus.status === "running";
  const importState  = jordexStatus.state || "idle";
  const importActive = ["starting", "auth0", "microsoft", "mfa_required", "logged_in", "processing"].includes(importState);
  const pendingCount = queue.filter(i => i.status === "pending").length;

  const filteredQueue = queue.filter(i => {
    if (activeTab === "pending")  return i.status === "pending";
    if (activeTab === "scraped")  return ["scraped", "processing"].includes(i.status);
    if (activeTab === "done")     return ["done", "updated"].includes(i.status);
    if (activeTab === "error")    return i.status?.includes("error") || i.status?.includes("fail");
    return true;
  });

  const jordexStateLabel = {
    idle: "OFFLINE", starting: "STARTING", auth0: "AUTH0",
    microsoft: "LOGIN", mfa_required: "MFA",
    logged_in: "ONLINE", processing: "SCRAPING", error: "ERROR",
  };

  return (
    <div style={{
      fontFamily: "'DM Sans', sans-serif",
      background: "#f5f6fa",
      minHeight: "100vh",
      color: "#1a1d26",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        @keyframes pulse { 0%,100%{opacity:1}50%{opacity:.4} }
        @keyframes spin { to { transform: rotate(360deg) } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: #f5f6fa; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
        table { border-collapse: collapse; }
        mono { font-family: 'DM Mono', monospace; }
      `}</style>

      <div style={{ padding: "28px 32px" }}>
        {/* Page header */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 22, fontWeight: 700 }}>Import Operations</div>
          <div style={{ fontSize: 13, color: "#9da3b4", marginTop: 4 }}>
            Email extraction, Jordex login, and queue management
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 28 }}>
          <StatCard label="Emails Processed" value={stats.total_processed ?? 0}
            icon={Mail} iconColor="#2563eb" iconBg="#eff4ff"
            desc="Total import emails handled" />
          <StatCard label="AI Extracted" value={stats.extracted ?? 0}
            icon={Zap} iconColor="#16a34a" iconBg="#ecfdf5"
            desc="BL documents extracted" />
          <StatCard label="Queue" value={pendingCount}
            icon={Clock} iconColor="#ea580c" iconBg="#fff7ed"
            desc="OI numbers pending" />
          <StatCard label="Jordex" value={jordexStateLabel[importState] || "OFFLINE"}
            icon={Cloud} iconColor="#7c3aed" iconBg="#f5f3ff"
            desc="Browser session status" />
        </div>

        {/* Two col: Jordex + Worker */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>

          {/* Jordex Import */}
          <Section
            title="Jordex Import"
            actions={
              <>
                {(!importActive || importState === "error") && (
                  <Btn size="sm" disabled={loading.import} onClick={() => act("import", () => POST("/api/import/start", { approve_mode: "auto" }))}>
                    {loading.import
                      ? <><div style={{ width: 14, height: 14, border: "2px solid #fff", borderTopColor: "transparent", borderRadius: "50%", animation: "spin .8s linear infinite" }} /> Starting...</>
                      : <><Play size={14} /> Start Automation</>}
                  </Btn>
                )}
                {importActive && importState !== "error" && (
                  <Btn size="sm" variant="danger" onClick={() => act("close", () => POST("/api/jordex/close"))}>
                    <XCircle size={14} /> Stop
                  </Btn>
                )}
              </>
            }
          >
            <div style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0" }}>
                <StatusDot state={importState} />
                <span style={{ fontSize: 13, fontWeight: 500 }}>
                  {jordexStatus.message || importState}
                </span>
              </div>
            </div>
          </Section>

          {/* Email Worker / Extraction Mode */}
          <Section
            title="Extraction Mode"
            actions={
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{
                  fontSize: 12, fontWeight: 600,
                  color: mode === "auto" ? "#22C55E" : "#6b7084",
                }}>{mode.toUpperCase()}</span>
                <label style={{ position: "relative", display: "inline-block", width: 44, height: 24, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={mode === "auto"}
                    onChange={async () => {
                      const next = mode === "auto" ? "manual" : "auto";
                      await POST("/api/worker/mode", { mode: next });
                      setMode(next);
                      refresh();
                    }}
                    style={{ opacity: 0, width: 0, height: 0 }}
                  />
                  <span style={{
                    position: "absolute", inset: 0,
                    background: mode === "auto" ? "#22C55E" : "#cbd5e1",
                    borderRadius: 24,
                    transition: ".25s",
                  }}>
                    <span style={{
                      position: "absolute",
                      width: 18, height: 18,
                      left: mode === "auto" ? 23 : 3,
                      bottom: 3,
                      background: "#fff",
                      borderRadius: "50%",
                      transition: ".25s",
                      boxShadow: "0 1px 3px rgba(0,0,0,.2)",
                    }} />
                  </span>
                </label>
              </div>
            }
          >
            <div style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid #f3f4f8" }}>
                <StatusDot state={isRunning ? "running" : "idle"} />
                <span style={{ fontSize: 13, fontWeight: 500 }}>
                  {isRunning
                    ? `Auto running. ${workerStatus.current_task || (workerStatus.processed_count ?? "") + " extracted."}`
                    : mode === "auto"
                      ? "Auto mode. Extracts 5 emails every 5 min."
                      : "Manual mode. Process emails from the Mail tab."}
                </span>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                <Btn size="sm" disabled={isRunning || loading.worker}
                  onClick={() => act("worker", () => POST("/api/worker/start"))}
                  style={{ flex: 1 }}>
                  <Play size={13} /> Start Worker
                </Btn>
                <Btn size="sm" variant="danger" disabled={!isRunning || loading.worker}
                  onClick={() => act("worker", () => POST("/api/worker/stop"))}
                  style={{ flex: 1 }}>
                  <Square size={13} /> Stop
                </Btn>
              </div>
            </div>
          </Section>
        </div>

        {/* MFA Popup overlay */}
        {mfaData && (
          <div style={{
            position: "fixed", inset: 0,
            background: "rgba(0,0,0,.6)",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 999,
          }}>
            <div style={{
              background: "#fff", borderRadius: 16, padding: 28,
              maxWidth: 480, width: "90%", textAlign: "center",
              boxShadow: "0 20px 60px rgba(0,0,0,.3)",
            }}>
              <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>MFA Verification Required</div>
              <div style={{ fontSize: 13, color: "#6b7084", marginBottom: 16 }}>
                Open your Authenticator app and enter this number:
              </div>
              {mfaData.number && (
                <div style={{
                  fontSize: 48, fontWeight: 800, color: "#4F46E5",
                  fontFamily: "'DM Mono', monospace",
                  margin: "16px 0", padding: "12px 24px",
                  border: "2px solid #e3e6ee", borderRadius: 12,
                  display: "inline-block",
                }}>{mfaData.number}</div>
              )}
              {mfaData.screenshot && (
                <img
                  src={`data:image/png;base64,${mfaData.screenshot}`}
                  alt="MFA Screen"
                  style={{ maxWidth: "100%", borderRadius: 8, border: "1px solid #e3e6ee", marginTop: 12 }}
                />
              )}
              <div style={{ fontSize: 12, color: "#ea580c", fontWeight: 600, marginTop: 12 }}>
                Waiting for approval on your phone...
              </div>
              <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 16 }}>
                <Btn onClick={() => POST("/api/import/approve")}>Continue</Btn>
                <Btn variant="ghost" onClick={() => POST("/api/import/skip")}>Skip</Btn>
              </div>
            </div>
          </div>
        )}

        {/* Process Log */}
        <Section title="Process Log" badge={processLogs.length}>
          <div style={{ maxHeight: 240, overflowY: "auto" }}>
            {processLogs.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "#9da3b4", fontSize: 13 }}>
                Logs appear here when Start is clicked.
              </div>
            ) : processLogs.slice(0, 50).map((l, i) => {
              const isErr = l.msg?.includes("Error") || l.msg?.includes("✗");
              const isOk  = l.msg?.includes("✓") || l.msg?.includes("complete");
              return (
                <div key={i} style={{
                  display: "flex", alignItems: "flex-start", gap: 12,
                  padding: "10px 20px",
                  borderBottom: "1px solid #f3f4f8",
                }}>
                  <LogDot action={isErr ? "ERROR" : isOk ? "EXTRACTED" : "default"} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, color: "#6b7084", whiteSpace: "normal" }}>{l.msg}</div>
                  </div>
                  <span style={{ fontSize: 11, color: "#9da3b4", fontFamily: "'DM Mono',monospace", whiteSpace: "nowrap" }}>
                    {l.time}
                  </span>
                </div>
              );
            })}
          </div>
        </Section>

        {/* Queue */}
        <Section
          title="Processing Queue"
          badge={filteredQueue.length + " items"}
          actions={
            <div style={{ display: "flex", gap: 15, marginRight: 8 }}>
              {["pending","scraped","done","error"].map(t => (
                <QueueTab key={t} id={t} label={t.charAt(0).toUpperCase()+t.slice(1)}
                  active={activeTab === t} onClick={() => setActiveTab(t)} />
              ))}
            </div>
          }
        >
          {filteredQueue.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "#9da3b4", fontSize: 13 }}>
              No {activeTab} items in queue.
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%" }}>
                <thead>
                  <tr style={{ background: "#fafbfd" }}>
                    {["OI Number","Type","BL Ref","Vessel","Route","Containers","Status","Queued"].map(h => (
                      <th key={h} style={{
                        textAlign: "left", fontSize: 11, fontWeight: 600,
                        color: "#9da3b4", textTransform: "uppercase", letterSpacing: ".5px",
                        padding: "10px 16px", borderBottom: "1px solid #e3e6ee",
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredQueue.map((item, i) => {
                    const s = item.extraction_summary || {};
                    const isMBL = (s.document_type || "").includes("MASTER");
                    return (
                      <tr key={i} style={{ borderBottom: "1px solid #f3f4f8" }}
                        onMouseEnter={e => e.currentTarget.style.background = "#fafbfd"}
                        onMouseLeave={e => e.currentTarget.style.background = ""}
                      >
                        <td style={{ padding: "10px 16px", fontWeight: 700, fontFamily: "'DM Mono',monospace", fontSize: 12 }}>
                          {item.oi_number || item.folder || "—"}
                        </td>
                        <td style={{ padding: "10px 16px" }}>
                          <Pill status={isMBL ? "processing" : "pending"} />
                        </td>
                        <td style={{ padding: "10px 16px", fontFamily: "'DM Mono',monospace", fontSize: 12 }}>
                          {s.reference_number || "--"}
                        </td>
                        <td style={{ padding: "10px 16px", fontSize: 12 }}>{s.vessel || "--"}</td>
                        <td style={{ padding: "10px 16px", fontSize: 12 }}>
                          {(s.port_of_loading || "") + " → " + (s.port_of_discharge || "")}
                        </td>
                        <td style={{ padding: "10px 16px", textAlign: "center" }}>{s.containers || 0}</td>
                        <td style={{ padding: "10px 16px" }}><Pill status={item.status} /></td>
                        <td style={{ padding: "10px 16px", fontSize: 11, color: "#9da3b4" }}>
                          {timeAgo(item.queued_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        {/* Activity Log */}
        <Section
          title="Activity Log"
          actions={
            <Btn size="sm" variant="outline" onClick={refresh}>
              <RotateCw size={14} /> Refresh
            </Btn>
          }
        >
          <div style={{ maxHeight: 300, overflowY: "auto" }}>
            {logs.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "#9da3b4", fontSize: 13 }}>No activity yet.</div>
            ) : logs.map((l, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "flex-start", gap: 12,
                padding: "10px 20px", borderBottom: "1px solid #f3f4f8",
              }}>
                <LogDot action={l.action} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, fontFamily: "'DM Mono',monospace" }}>{l.action}</div>
                  <div style={{ fontSize: 12, color: "#6b7084", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {l.detail}
                  </div>
                </div>
                <span style={{ fontSize: 11, color: "#9da3b4", fontFamily: "'DM Mono',monospace", whiteSpace: "nowrap" }}>
                  {timeAgo(l.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}