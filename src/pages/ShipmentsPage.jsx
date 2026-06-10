import { useEffect, useState, useCallback, useMemo } from "react";
import {
    Ship, ChevronLeft, RefreshCw, Search, Loader2, CheckCircle,
    ChevronDown, ChevronRight, Monitor, XCircle, Check, X,
    Users, Truck, Package, Shield, Navigation2, FileText, Image,
    ArrowLeftRight, Save, Plus, Edit3, Eye, Trash2,
} from "lucide-react";

const API = (url, opts) => fetch(url, opts).then((r) => r.json());
const POST = (url, body) =>
    API(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
    });

const FILTERS = [
    { key: "compared", label: "Compared" },
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "scraped", label: "Scraped" },
    { key: "update_queue", label: "Update Queue" },
    { key: "completed", label: "Completed" },
];

/* Section icon mapping — lucide-react instead of material icons text */
const SECTION_ICONS = {
    Parties: Users,
    Carrier: Truck,
    Cargo: Package,
    Compliance: Shield,
    Routing: Navigation2,
};

/* ── Status pill ── */
function StatusPill({ status }) {
    const map = {
        MATCH: { bg: "#ecfdf5", color: "#16a34a" },
        ADDED: { bg: "#eff4ff", color: "#2563eb" },
        UPDATING: { bg: "#f3e8ff", color: "#9333ea" },
        UPDATED: { bg: "#fffbeb", color: "#d97706" },
        MISMATCH: { bg: "#fef2f2", color: "#dc2626" },
        MISSING: { bg: "#fdf4ff", color: "#9333ea" },
        EMPTY: { bg: "#f1f5f9", color: "#64748b" },
    };
    const s = map[status] || map.EMPTY;
    return (
        <span style={{
            fontSize: 9, fontWeight: 700, padding: "2px 8px",
            borderRadius: 10, display: "inline-block",
            background: s.bg, color: s.color,
        }}>
            {status || "\u2014"}
        </span>
    );
}

/* ═══════════════════════════════════════════════════════════
   FLAT SECTION (Parties, Carrier, Compliance)
   ═══════════════════════════════════════════════════════════ */
function FlatSection({ title, fields, tab, checkedMap, onCheck, onCheckAll, editVals, onEdit, editingSection, onToggleEdit }) {
    const [open, setOpen] = useState(true);
    const Icon = SECTION_ICONS[title] || FileText;
    const mismatches = fields.filter((f) => f.status === "MISMATCH" || f.status === "ADDED").length;
    const editableFields = fields.filter((f) => f.status === "MISMATCH" || f.status === "ADDED");
    const allChecked = editableFields.length > 0 && editableFields.every((f) => checkedMap[`${tab}::${f.field}`]);
    const isEditing = editingSection === tab;

    return (
        <div style={{ border: "1px solid #e3e6ee", borderRadius: 8, marginBottom: 12, overflow: "hidden" }}>
            <div
                style={{ padding: "8px 12px", background: "#f8fafc", borderBottom: open ? "1px solid #e3e6ee" : "none", display: "flex", alignItems: "center", gap: 6, userSelect: "none", cursor: "pointer" }}
                onClick={() => setOpen((o) => !o)}
            >
                <Icon size={14} style={{ color: "#2563eb" }} />
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "#64748b" }}>{title}</span>
                <span style={{ marginLeft: "auto", fontSize: 9, fontWeight: 700, padding: "2px 8px", borderRadius: 10, background: mismatches > 0 ? "#fef2f2" : "#ecfdf5", color: mismatches > 0 ? "#dc2626" : "#16a34a" }}>
                    {mismatches > 0 ? `${mismatches} update(s)` : "All match"}
                </span>
                {/* Edit button */}
                <button
                    onClick={(e) => { e.stopPropagation(); onToggleEdit(tab); }}
                    style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 8px", borderRadius: 5, border: "1px solid " + (isEditing ? "#2563eb" : "#e3e6ee"), background: isEditing ? "#eff6ff" : "#fff", color: isEditing ? "#2563eb" : "#64748b", fontSize: 10, fontWeight: 600, cursor: "pointer", marginLeft: 6 }}
                >
                    <Edit3 size={10} /> {isEditing ? "Done" : "Edit"}
                </button>
                {open ? <ChevronDown size={14} style={{ marginLeft: 4, color: "#94a3b8" }} /> : <ChevronRight size={14} style={{ marginLeft: 4, color: "#94a3b8" }} />}
            </div>

            {open && (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                    <thead>
                        <tr style={{ background: "#fafbfd" }}>
                            <th style={{ padding: "6px 8px", width: 28, textAlign: "center" }}>
                                <input type="checkbox" checked={allChecked} onChange={(e) => onCheckAll(tab, editableFields, e.target.checked)} />
                            </th>
                            <th style={{ padding: "6px 8px", textAlign: "left", fontSize: 10, color: "#94a3b8", textTransform: "uppercase" }}>Field</th>
                            <th style={{ padding: "6px 8px", textAlign: "left", fontSize: 10, color: "#94a3b8", textTransform: "uppercase" }}>Jordex</th>
                            <th style={{ padding: "6px 8px", textAlign: "left", fontSize: 10, color: "#94a3b8", textTransform: "uppercase" }}>Document</th>
                            <th style={{ padding: "6px 8px", textAlign: "left", fontSize: 10, color: "#94a3b8", textTransform: "uppercase" }}>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {fields.map((f) => {
                            const ck = `${tab}::${f.field}`;
                            const isChecked = !!checkedMap[ck];
                            const currentEdit = editVals[ck];
                            const isMismatch = f.status !== "MATCH";
                            const showInput = isEditing;

                            return (
                                <tr key={f.field} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                    <td style={{ padding: "6px 8px", textAlign: "center" }}>
                                        <input type="checkbox" checked={isChecked} onChange={(e) => onCheck(ck, e.target.checked)} />
                                    </td>
                                    <td style={{ padding: "6px 8px", fontWeight: 600, color: "#6b7084", fontSize: 10, minWidth: 110 }}>
                                        {f.label || f.field.replace(/_/g, " ")}
                                    </td>
                                    <td style={{ padding: "6px 8px", fontFamily: "'DM Mono',monospace", fontSize: 10, color: "#374151", maxWidth: 200, wordBreak: "break-word" }}>
                                        {tab === "Parties" && f.jordex_value ? (
                                            <span dangerouslySetInnerHTML={{ __html: f.jordex_value.replace(/\n/g, '<br>').replace(/\(from Address Book\)/g, '<br><span style="color:#94a3b8;font-style:italic;font-size:9px">(from Address Book)</span>') }} />
                                        ) : (
                                            f.jordex_value || "\u2014"
                                        )}
                                    </td>
                                    <td style={{ padding: "6px 8px", fontFamily: "'DM Mono',monospace", fontSize: 10, maxWidth: 200, wordBreak: "break-word" }}>
                                        {showInput ? (
                                            <input
                                                style={{ border: "1px solid #2563eb", borderRadius: 4, padding: "2px 6px", fontSize: 10, fontFamily: "'DM Mono',monospace", outline: "none", width: "100%", maxWidth: 200, background: "#fff" }}
                                                value={currentEdit ?? f.document_value ?? ""}
                                                onChange={(e) => onEdit(ck, e.target.value)}
                                            />
                                        ) : (
                                            <span style={{ color: "#374151", fontWeight: 400 }}>
                                                {tab === "Parties" && (currentEdit ?? f.document_value) ? (
                                                    <span dangerouslySetInnerHTML={{ __html: (currentEdit ?? f.document_value).replace(/\n/g, '<br>').replace(/\(from Address Book\)/g, '<br><span style="color:#94a3b8;font-style:italic;font-size:9px">(from Address Book)</span>') }} />
                                                ) : (
                                                    (currentEdit ?? f.document_value) || "\u2014"
                                                )}
                                            </span>
                                        )}
                                    </td>
                                    <td style={{ padding: "6px 8px" }}><StatusPill status={f.status} /></td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            )}
        </div>
    );
}

/* ═══════════════════════════════════════════════════════════
   CONTAINER SECTION (Cargo, Routing)
   ═══════════════════════════════════════════════════════════ */
function ContainerSection({ title, containers, tab, checkedMap, onCheck, onCheckAll, editVals, onEdit, editingSection, onToggleEdit, allowAddTransit, transitPorts, onAddTransit, onRemoveTransit, onEditTransit, onSaveTransit }) {
    const [open, setOpen] = useState(true);
    const Icon = SECTION_ICONS[title] || Package;
    const allFields = containers.flatMap((c) => c.fields || []);
    const mismatches = allFields.filter((f) => f.status === "MISMATCH" || f.status === "ADDED").length;
    const isEditing = editingSection === tab;

    return (
        <div style={{ border: "1px solid #e3e6ee", borderRadius: 8, marginBottom: 12, overflow: "hidden" }}>
            <div
                style={{ padding: "8px 12px", background: "#f8fafc", borderBottom: open ? "1px solid #e3e6ee" : "none", display: "flex", alignItems: "center", gap: 6, userSelect: "none", cursor: "pointer" }}
                onClick={() => setOpen((o) => !o)}
            >
                <Icon size={14} style={{ color: "#2563eb" }} />
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "#64748b" }}>{title}</span>
                <span style={{ marginLeft: "auto", fontSize: 9, fontWeight: 700, padding: "2px 8px", borderRadius: 10, background: mismatches > 0 ? "#fef2f2" : "#ecfdf5", color: mismatches > 0 ? "#dc2626" : "#16a34a" }}>
                    {mismatches > 0 ? `${mismatches} update(s)` : "All match"}
                </span>
                <button
                    onClick={(e) => { e.stopPropagation(); onToggleEdit(tab); }}
                    style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 8px", borderRadius: 5, border: "1px solid " + (isEditing ? "#2563eb" : "#e3e6ee"), background: isEditing ? "#eff6ff" : "#fff", color: isEditing ? "#2563eb" : "#64748b", fontSize: 10, fontWeight: 600, cursor: "pointer", marginLeft: 6 }}
                >
                    <Edit3 size={10} /> {isEditing ? "Done" : "Edit"}
                </button>
                {allowAddTransit && (
                    <button
                        onClick={(e) => { e.stopPropagation(); onAddTransit?.(); setOpen(true); }}
                        style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 8px", borderRadius: 5, border: "1px solid #16a34a", background: "#ecfdf5", color: "#16a34a", fontSize: 10, fontWeight: 600, cursor: "pointer", marginLeft: 6 }}
                    >
                        <Plus size={10} /> Add Transit
                    </button>
                )}
                {open ? <ChevronDown size={14} style={{ marginLeft: 4, color: "#94a3b8" }} /> : <ChevronRight size={14} style={{ marginLeft: 4, color: "#94a3b8" }} />}
            </div>

            {open && (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                    <thead>
                        <tr style={{ background: "#fafbfd" }}>
                            <th style={{ padding: "6px 8px", width: 28, textAlign: "center" }}><input type="checkbox" onChange={(e) => {
                                const allCks = containers.flatMap(c => (c.fields || []).filter(f => f.status === "MISMATCH" || f.status === "ADDED").map(f => ({ ...f, _ck: `${tab}::${c.container || c.container_no || "C"}::${f.field}` })));
                                onCheckAll(tab, allCks, e.target.checked);
                            }} /></th>
                            <th style={{ padding: "6px 8px", textAlign: "left", fontSize: 10, color: "#94a3b8", textTransform: "uppercase" }}>Field</th>
                            <th style={{ padding: "6px 8px", textAlign: "left", fontSize: 10, color: "#94a3b8", textTransform: "uppercase" }}>Jordex</th>
                            <th style={{ padding: "6px 8px", textAlign: "left", fontSize: 10, color: "#94a3b8", textTransform: "uppercase" }}>Document</th>
                            <th style={{ padding: "6px 8px", textAlign: "left", fontSize: 10, color: "#94a3b8", textTransform: "uppercase" }}>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {containers.map((c, ci) => {
                            const cn = c.container || c.container_no || `Container ${(c.container_index ?? ci) + 1}`;
                            const ct = c.container_type || "";
                            return [
                                <tr key={`div-${ci}`} style={{ background: "#eff4ff" }}>
                                    <td colSpan={5} style={{ padding: "5px 10px", fontWeight: 700, color: "#4f46e5", fontSize: 11 }}>
                                        <Package size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                                        {cn}{ct && <span style={{ marginLeft: 8, fontSize: 10, color: "#64748b" }}>{ct}</span>}
                                    </td>
                                </tr>,
                                ...(c.fields || []).map((f) => {
                                    const ck = `${tab}::${cn}::${f.field}`;
                                    const isChecked = !!checkedMap[ck];
                                    const currentEdit = editVals[ck];
                                    const isMismatch = f.status !== "MATCH";
                                    const showInput = isEditing;

                                    return (
                                        <tr key={ck} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                            <td style={{ padding: "6px 8px", textAlign: "center" }}>
                                                <input type="checkbox" checked={isChecked} onChange={(e) => onCheck(ck, e.target.checked)} />
                                            </td>
                                            <td style={{ padding: "6px 8px", fontWeight: 600, color: "#6b7084", fontSize: 10, minWidth: 110 }}>
                                                {f.label || f.field.replace(/_/g, " ")}
                                            </td>
                                            <td style={{ padding: "6px 8px", fontFamily: "'DM Mono',monospace", fontSize: 10, color: "#374151", maxWidth: 200, wordBreak: "break-word" }}>
                                                {f.jordex_value || "\u2014"}
                                            </td>
                                            <td style={{ padding: "6px 8px", fontFamily: "'DM Mono',monospace", fontSize: 10, maxWidth: 200, wordBreak: "break-word" }}>
                                                {showInput ? (
                                                    <input style={{ border: "1px solid #2563eb", borderRadius: 4, padding: "2px 6px", fontSize: 10, fontFamily: "'DM Mono',monospace", outline: "none", width: "100%", maxWidth: 200, background: "#fff" }}
                                                        value={currentEdit ?? f.document_value ?? ""}
                                                        onChange={(e) => onEdit(ck, e.target.value)}
                                                    />
                                                ) : (
                                                    <span style={{ color: "#374151", fontWeight: 400 }}>
                                                        {(currentEdit ?? f.document_value) || "\u2014"}
                                                    </span>
                                                )}
                                            </td>
                                            <td style={{ padding: "6px 8px" }}><StatusPill status={f.status} /></td>
                                        </tr>
                                    );
                                }),
                            ];
                        })}

                        {/* Transit ports (Routing only) */}
                        {allowAddTransit && transitPorts && transitPorts.map((tp, pi) => (
                            <tr key={`transit-${pi}`} style={{ background: "#f0fdf4", borderBottom: "1px solid #d1fae5" }}>
                                <td colSpan={5} style={{ padding: "8px 10px" }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                                        <Navigation2 size={12} style={{ color: "#16a34a" }} />
                                        <span style={{ fontSize: 11, fontWeight: 700, color: "#16a34a" }}>Transit Port {pi + 1}</span>
                                        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
                                            <button onClick={() => onSaveTransit?.(pi)} style={{ background: "#16a34a", color: "#fff", border: "none", borderRadius: 4, padding: "3px 8px", fontSize: 10, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}><Save size={10} /> Save</button>
                                            <button onClick={() => onRemoveTransit(pi)} style={{ background: "none", border: "none", cursor: "pointer", color: "#dc2626", display: "flex", alignItems: "center" }}><X size={14} /></button>
                                        </div>
                                    </div>
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8 }}>
                                        <div>
                                            <label style={{ fontSize: 9, fontWeight: 700, color: "#64748b", textTransform: "uppercase", display: "block", marginBottom: 2 }}>Arrival Date</label>
                                            <input type="date" style={{ width: "100%", border: "1px solid #16a34a", borderRadius: 4, padding: "4px 6px", fontSize: 10, outline: "none" }}
                                                value={tp.arrival_date || ""}
                                                onChange={(e) => onEditTransit(pi, "arrival_date", e.target.value)}
                                            />
                                        </div>
                                        <div>
                                            <label style={{ fontSize: 9, fontWeight: 700, color: "#64748b", textTransform: "uppercase", display: "block", marginBottom: 2 }}>Harbour</label>
                                            <input style={{ width: "100%", border: "1px solid #16a34a", borderRadius: 4, padding: "4px 6px", fontSize: 10, fontFamily: "'DM Mono',monospace", outline: "none" }}
                                                placeholder="Port name..."
                                                value={tp.harbour || ""}
                                                onChange={(e) => onEditTransit(pi, "harbour", e.target.value)}
                                            />
                                        </div>
                                        <div>
                                            <label style={{ fontSize: 9, fontWeight: 700, color: "#64748b", textTransform: "uppercase", display: "block", marginBottom: 2 }}>Departure Date</label>
                                            <input type="date" style={{ width: "100%", border: "1px solid #16a34a", borderRadius: 4, padding: "4px 6px", fontSize: 10, outline: "none" }}
                                                value={tp.departure_date || ""}
                                                onChange={(e) => onEditTransit(pi, "departure_date", e.target.value)}
                                            />
                                        </div>
                                        <div>
                                            <label style={{ fontSize: 9, fontWeight: 700, color: "#64748b", textTransform: "uppercase", display: "block", marginBottom: 2 }}>Voyage</label>
                                            <input style={{ width: "100%", border: "1px solid #16a34a", borderRadius: 4, padding: "4px 6px", fontSize: 10, fontFamily: "'DM Mono',monospace", outline: "none" }}
                                                placeholder="Voyage..."
                                                value={tp.voyage || ""}
                                                onChange={(e) => onEditTransit(pi, "voyage", e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {allowAddTransit && open && (
                <div style={{ padding: "8px 12px", borderTop: "1px solid #f1f5f9" }}>
                    <button onClick={onAddTransit} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 600, color: "#2563eb", background: "#eff6ff", border: "1px solid #c7d2fe", borderRadius: 6, padding: "4px 12px", cursor: "pointer" }}>
                        <Plus size={12} /> Add Transit Port
                    </button>
                </div>
            )}
        </div>
    );
}

/* ═══════════════════════════════════════════════════════════
   COMPARISON VIEW
   ═══════════════════════════════════════════════════════════ */
function ComparisonView({ folder, comparison, onRefresh }) {
    const [checkedMap, setCheckedMap] = useState({});

    useEffect(() => {
        if (!comparison) { setCheckedMap({}); return; }
        const initialChecked = {};
        ["Parties", "Carrier", "Compliance"].forEach(tab => {
            (comparison[tab] || []).forEach(f => {
                if (f.status === "MISMATCH" || f.status === "ADDED") {
                    initialChecked[`${tab}::${f.field}`] = true;
                }
            });
        });
        ["Cargo", "Routing"].forEach(tab => {
            (comparison[tab] || []).forEach(c => {
                const cn = c.container || c.container_no || "C";
                (c.fields || []).forEach(f => {
                    if (f.status === "MISMATCH" || f.status === "ADDED") {
                        initialChecked[`${tab}::${cn}::${f.field}`] = true;
                    }
                });
            });
        });
        setCheckedMap(initialChecked);
    }, [comparison]);

    const [editVals, setEditVals] = useState({});
    const [editingSection, setEditingSection] = useState(null);
    const [transitPorts, setTransitPorts] = useState([]);
    const [updating, setUpdating] = useState(false);
    const [updateResult, setUpdateResult] = useState(null);

    const handleCheck = (ck, val) => setCheckedMap(prev => { const next = { ...prev }; if (val) next[ck] = true; else delete next[ck]; return next; });
    const handleCheckAll = (tab, fields, checked) => setCheckedMap(prev => { const next = { ...prev }; fields.forEach(f => { const ck = f._ck || `${tab}::${f.field}`; if (checked) next[ck] = true; else delete next[ck]; }); return next; });
    const handleEdit = (key, val) => setEditVals(prev => ({ ...prev, [key]: val }));
    const toggleEdit = async (tab) => {
        if (editingSection === tab) {
            // "Done" was clicked. Gather edits for this tab and save locally.
            const fieldsToSave = {};
            let hasEdits = false;
            
            Object.keys(editVals).forEach(ck => {
                const parts = ck.split("::");
                if (parts[0] !== tab) return;
                
                const val = editVals[ck];
                if (tab === "Cargo" || tab === "Routing") {
                    const [, container, field] = parts;
                    if (!fieldsToSave[tab]) fieldsToSave[tab] = {};
                    if (!fieldsToSave[tab][container]) fieldsToSave[tab][container] = {};
                    fieldsToSave[tab][container][field] = val;
                    hasEdits = true;
                } else {
                    const [, field] = parts;
                    if (!fieldsToSave[tab]) fieldsToSave[tab] = {};
                    fieldsToSave[tab][field] = val;
                    hasEdits = true;
                }
            });

            if (hasEdits) {
                setUpdating(true);
                await POST(`/api/import/update/${folder}?local_only=true`, { fields: fieldsToSave });
                setUpdating(false);
                onRefresh?.();
            }
            setEditingSection(null);
        } else {
            setEditingSection(tab);
        }
    };

    const addTransit = () => setTransitPorts(prev => [...prev, { harbour: "", arrival_date: "", departure_date: "", voyage: "" }]);
    const removeTransit = (idx) => setTransitPorts(prev => prev.filter((_, i) => i !== idx));
    const editTransit = (idx, field, val) => setTransitPorts(prev => prev.map((tp, i) => i === idx ? { ...tp, [field]: val } : tp));

    const buildPayload = () => {
        const fields = {};
        Object.keys(checkedMap).forEach(ck => {
            const parts = ck.split("::");
            const [tab, ...rest] = parts;
            const val = editVals[ck];
            if (tab === "Cargo" || tab === "Routing") {
                const [container, field] = rest;
                if (!fields[tab]) fields[tab] = {};
                if (!fields[tab][container]) fields[tab][container] = {};
                const orig = findFieldVal(comparison, tab, container, field);
                fields[tab][container][field] = val ?? orig ?? "";
            } else {
                const [field] = rest;
                if (!fields[tab]) fields[tab] = {};
                const orig = findFlatFieldVal(comparison, tab, field);
                fields[tab][field] = val ?? orig ?? "";
            }
        });
        const validTransits = transitPorts.filter(tp => tp.harbour?.trim());
        if (validTransits.length) {
            if (!fields.Routing) fields.Routing = {};
            fields.Routing.__transit_ports = validTransits;
        }
        return fields;
    };

    const totalChecked = Object.keys(checkedMap).length + transitPorts.filter(tp => tp.harbour?.trim()).length;

    const handleUpdate = async () => {
        const fields = buildPayload();
        if (!Object.keys(fields).length) return;
        setUpdating(true); setUpdateResult(null);
        const d = await POST(`/api/import/update/${folder}`, { fields });
        setUpdating(false);
        setUpdateResult(d.ok ? "success" : "failed");
        if (d.ok) setTimeout(() => { setUpdateResult(null); onRefresh?.(); }, 2000);
    };

    const handleSaveTransit = async (pi) => {
        const tp = transitPorts[pi];
        if (!tp.harbour?.trim()) return;
        setUpdating(true); setUpdateResult(null);
        const payload = { Routing: { __transit_ports: [tp] } };
        const d = await POST(`/api/import/update/${folder}?local_only=true`, { fields: payload });
        setUpdating(false);
        setUpdateResult(d.ok ? "success" : "failed");
        if (d.ok) {
            setTransitPorts(prev => prev.filter((_, i) => i !== pi));
            setTimeout(() => { setUpdateResult(null); onRefresh?.(); }, 2000);
        } else {
            setTimeout(() => setUpdateResult(null), 2000);
        }
    };

    const handleQueueAdd = async () => {
        const fields = buildPayload();
        await POST("/api/import/queue-add", { items: [{ folder, fields }] });
    };

    const { Parties, Carrier, Cargo, Compliance, Routing } = comparison || {};
    const allMismatches = [...(Parties||[]), ...(Carrier||[]), ...(Compliance||[])].filter(f => f.status === "MISMATCH" || f.status === "ADDED").length +
        [...(Cargo||[]), ...(Routing||[])].flatMap(c => c.fields||[]).filter(f => f.status === "MISMATCH" || f.status === "ADDED").length;
    const allUpdating = [...(Parties||[]), ...(Carrier||[]), ...(Compliance||[])].filter(f => f.status === "UPDATING").length +
        [...(Cargo||[]), ...(Routing||[])].flatMap(c => c.fields||[]).filter(f => f.status === "UPDATING").length;

    return (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {/* Toolbar */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 16px", borderBottom: "1px solid #e3e6ee", background: "#f8fafc", flexShrink: 0 }}>
                <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>{totalChecked} selected</span>
                <div style={{ flex: 1 }} />
                {totalChecked > 0 ? (
                    <>
                        <button onClick={handleUpdate} disabled={updating} style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#16a34a", color: "#fff", border: "none", borderRadius: 6, padding: "5px 14px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>
                            {updating ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                            Update {totalChecked} Field{totalChecked !== 1 ? "s" : ""}
                        </button>
                        <button onClick={handleQueueAdd} style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#fff", color: "#7c3aed", border: "1px solid #7c3aed", borderRadius: 6, padding: "5px 14px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>
                            <Plus size={12} /> Queue
                        </button>
                    </>
                ) : allUpdating > 0 ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#fffbeb", color: "#d97706", border: "1px solid #fef3c7", borderRadius: 6, padding: "5px 14px", fontSize: 11, fontWeight: 700 }}>
                        <Loader2 size={12} className="animate-spin" /> Updating in Background...
                    </span>
                ) : allMismatches === 0 ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#ecfdf5", color: "#059669", border: "1px solid #a7f3d0", borderRadius: 6, padding: "5px 14px", fontSize: 11, fontWeight: 700 }}>
                        <CheckCircle size={12} /> Completed
                    </span>
                ) : (
                    <button onClick={async () => {
                        await POST(`/api/import/complete/${folder}`);
                        onRefresh?.();
                    }} style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#16a34a", color: "#fff", border: "none", borderRadius: 6, padding: "5px 14px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>
                        <CheckCircle size={12} /> Mark as Completed
                    </button>
                )}
                {updateResult === "success" && <span style={{ fontSize: 11, fontWeight: 700, color: "#16a34a", display: "flex", alignItems: "center", gap: 4 }}><CheckCircle size={12} /> Updated</span>}
                {updateResult === "failed" && <span style={{ fontSize: 11, fontWeight: 700, color: "#dc2626", display: "flex", alignItems: "center", gap: 4 }}><XCircle size={12} /> Failed</span>}
            </div>

            {/* Sections */}
            <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
                {Parties?.length > 0 && <FlatSection title="Parties" fields={Parties} tab="Parties" checkedMap={checkedMap} onCheck={handleCheck} onCheckAll={handleCheckAll} editVals={editVals} onEdit={handleEdit} editingSection={editingSection} onToggleEdit={toggleEdit} />}
                {Carrier?.length > 0 && <FlatSection title="Carrier" fields={comparison?.is_direct ? Carrier.filter(f => f.field !== 'HBL_Number' && f.field !== 'HBL_Type') : Carrier} tab="Carrier" checkedMap={checkedMap} onCheck={handleCheck} onCheckAll={handleCheckAll} editVals={editVals} onEdit={handleEdit} editingSection={editingSection} onToggleEdit={toggleEdit} />}
                {Cargo?.length > 0 && <ContainerSection title="Cargo" containers={Cargo} tab="Cargo" checkedMap={checkedMap} onCheck={handleCheck} onCheckAll={handleCheckAll} editVals={editVals} onEdit={handleEdit} editingSection={editingSection} onToggleEdit={toggleEdit} />}
                {Compliance?.length > 0 && <FlatSection title="Compliance" fields={Compliance} tab="Compliance" checkedMap={checkedMap} onCheck={handleCheck} onCheckAll={handleCheckAll} editVals={editVals} onEdit={handleEdit} editingSection={editingSection} onToggleEdit={toggleEdit} />}
                {Routing?.length > 0 && <ContainerSection title="Routing" containers={Routing} tab="Routing" checkedMap={checkedMap} onCheck={handleCheck} onCheckAll={handleCheckAll} editVals={editVals} onEdit={handleEdit} editingSection={editingSection} onToggleEdit={toggleEdit} allowAddTransit={true} transitPorts={transitPorts} onAddTransit={addTransit} onRemoveTransit={removeTransit} onEditTransit={editTransit} onSaveTransit={handleSaveTransit} />}
                {(!Parties?.length && !Carrier?.length && !Cargo?.length && !Compliance?.length && !Routing?.length) && (
                    <div style={{ textAlign: "center", padding: 40, color: "#94a3b8", fontSize: 13 }}>No comparison data available.</div>
                )}
            </div>
        </div>
    );
}

function findFlatFieldVal(comparison, tab, field) {
    const arr = comparison?.[tab]; if (!arr) return "";
    const f = arr.find(x => x.field === field); return f?.document_value ?? "";
}
function findFieldVal(comparison, tab, container, field) {
    const arr = comparison?.[tab]; if (!arr) return "";
    const c = arr.find(x => (x.container || x.container_no) === container); if (!c) return "";
    const f = (c.fields || []).find(x => x.field === field); return f?.document_value ?? "";
}

/* ═══════════════════════════════════════════════════════════
   JSON PREVIEW PANEL
   ═══════════════════════════════════════════════════════════ */
function JsonPreview({ folder, pdfName }) {
    const [jsonData, setJsonData] = useState(null);
    const [jsonFile, setJsonFile] = useState("");
    const [loading, setLoading] = useState(true);
    const [allFiles, setAllFiles] = useState([]);
    const [selectedFile, setSelectedFile] = useState("");

    useEffect(() => {
        setLoading(true);
        // We don't have an endpoint for json-files, so just use the PDF name mapping directly
        const stem = (pdfName || "").replace(/\.pdf$/i, "").toUpperCase();
        let docType = stem;
        if (stem.includes("HBL") || stem.startsWith("HBL")) docType = "HBL";
        else if (stem.includes("MBL") || stem.startsWith("MBL")) docType = "MBL";

        API(`/api/shipments/${folder}/json/${docType}.json`).then(d => {
            if (d.ok) { setJsonData(d.data); setJsonFile(`${docType}.json`); setSelectedFile(`${docType}.json`); }
            else setJsonData(null);
            setLoading(false);
        }).catch(() => { setJsonData(null); setLoading(false); });
    }, [folder, pdfName]);

    const loadFile = (fname) => {
        setSelectedFile(fname);
        setLoading(true);
        API(`/api/shipments/${folder}/json/${fname}`).then(d => {
            if (d.ok) { setJsonData(d.data); setJsonFile(fname); }
            else setJsonData(null);
            setLoading(false);
        });
    };

    if (loading) return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#94a3b8" }}><Loader2 size={18} className="animate-spin" /></div>;

    return (
        <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
            {/* File selector tabs */}
            {allFiles.length > 0 && (
                <div style={{ display: "flex", gap: 4, padding: "6px 10px", borderBottom: "1px solid #e3e6ee", background: "#fafbfd", flexWrap: "wrap" }}>
                    {allFiles.map(f => (
                        <button key={f.name} onClick={() => loadFile(f.name)}
                            style={{ padding: "2px 8px", borderRadius: 4, fontSize: 10, fontWeight: selectedFile === f.name ? 700 : 500, border: "1px solid " + (selectedFile === f.name ? "#4f46e5" : "#e3e6ee"), background: selectedFile === f.name ? "#eef2ff" : "#fff", color: selectedFile === f.name ? "#4f46e5" : "#64748b", cursor: "pointer" }}>
                            {f.stem}
                        </button>
                    ))}
                </div>
            )}

            {/* JSON content */}
            <div style={{ flex: 1, overflow: "auto", padding: 12 }}>
                {jsonData ? (
                    <div style={{ display: "flex", flexDirection: "column" }}>
                        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                            <span style={{ background: (jsonData.document_type || "").toUpperCase().includes("MASTER") ? "#fffbeb" : "#eff6ff", color: (jsonData.document_type || "").toUpperCase().includes("MASTER") ? "#d97706" : "#2563eb", border: "1px solid " + ((jsonData.document_type || "").toUpperCase().includes("MASTER") ? "#fef3c7" : "#dbeafe"), padding: "4px 12px", borderRadius: 6, fontSize: 11, fontWeight: 700, fontFamily: "'DM Mono', monospace" }}>
                                {(jsonData.document_type || "").toUpperCase()}
                            </span>
                            {jsonData.is_direct && (
                                <span style={{ background: "#ecfdf5", color: "#10b981", border: "1px solid #a7f3d0", padding: "4px 12px", borderRadius: 6, fontSize: 11, fontWeight: 700, fontFamily: "'DM Mono', monospace" }}>
                                    DIRECT FILE
                                </span>
                            )}
                        </div>
                        {jsonData.reference_number && (
                            <div style={{ display: "flex", padding: "8px 0", borderBottom: "1px solid #f1f5f9" }}>
                                <span style={{ width: "36%", fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase" }}>Reference</span>
                                <span style={{ flex: 1, fontSize: 12, fontWeight: 700, color: "#4f46e5", fontFamily: "'DM Mono', monospace" }}>{jsonData.reference_number}</span>
                            </div>
                        )}
                        {["shipper", "consignee", "notify", "carrier_name"].map(k => jsonData[k] !== undefined && (
                            <div key={k} style={{ display: "flex", padding: "8px 0", borderBottom: "1px solid #f1f5f9" }}>
                                <span style={{ width: "36%", fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase" }}>{k.replace(/_/g, " ")}</span>
                                <span style={{ flex: 1, fontSize: 12, fontWeight: 600, fontFamily: "'DM Mono', monospace", color: !jsonData[k] ? "#94a3b8" : "#1e293b", fontStyle: !jsonData[k] ? "italic" : "normal" }}>{jsonData[k] || "null"}</span>
                            </div>
                        ))}
                        
                        <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "24px 0 12px" }}>
                            <span style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".15em", color: "#94a3b8" }}>Route</span>
                            <div style={{ flex: 1, height: 1, background: "#e2e8f0" }} />
                        </div>
                        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden", marginBottom: 12 }}>
                            <div style={{ padding: "10px 14px" }}>
                                {["vessel", "voyage", "port_of_loading", "port_of_discharge"].map(k => jsonData[k] !== undefined && (
                                    <div key={k} style={{ display: "flex", padding: "8px 0", borderBottom: "1px solid #f1f5f9" }}>
                                        <span style={{ width: "36%", fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase" }}>{k.replace(/_/g, " ")}</span>
                                        <span style={{ flex: 1, fontSize: 12, fontWeight: 600, fontFamily: "'DM Mono', monospace" }}>{jsonData[k] || "--"}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* ALL OTHER FIELDS */}
                        {(() => {
                            const handled = ["document_type", "document_title", "skip", "original_filename", "reference_number", "shipper", "consignee", "notify", "carrier_name", "vessel", "voyage", "port_of_loading", "port_of_discharge", "containers"];
                            const otherKeys = Object.keys(jsonData).filter(k => !handled.includes(k) && typeof jsonData[k] !== "object");
                            if (otherKeys.length === 0) return null;
                            return (
                                <>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "24px 0 12px" }}>
                                        <span style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".15em", color: "#94a3b8" }}>Other Fields</span>
                                        <div style={{ flex: 1, height: 1, background: "#e2e8f0" }} />
                                    </div>
                                    <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden", marginBottom: 12 }}>
                                        <div style={{ padding: "10px 14px" }}>
                                            {otherKeys.map(k => (
                                                <div key={k} style={{ display: "flex", padding: "8px 0", borderBottom: "1px solid #f1f5f9" }}>
                                                    <span style={{ width: "36%", fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase" }}>{k.replace(/_/g, " ")}</span>
                                                    <span style={{ flex: 1, fontSize: 12, fontWeight: 600, fontFamily: "'DM Mono', monospace", wordBreak: "break-word" }}>{jsonData[k] || "--"}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            );
                        })()}

                        {jsonData.containers?.length > 0 && (
                            <>
                                <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "24px 0 12px" }}>
                                    <span style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".15em", color: "#94a3b8" }}>Containers ({jsonData.containers.length})</span>
                                    <div style={{ flex: 1, height: 1, background: "#e2e8f0" }} />
                                </div>
                                {jsonData.containers.map((c, i) => (
                                    <div key={i} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden", marginBottom: 12 }}>
                                        <div style={{ padding: "10px 14px", borderBottom: "1px solid #f1f5f9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                            <span style={{ fontFamily: "'DM Mono', monospace", fontWeight: 700, fontSize: 13 }}>{c.container_no || `Container ${i + 1}`}</span>
                                            {c.container_type && <span style={{ background: "#eef2ff", color: "#4f46e5", border: "1px solid #c7d2fe", padding: "4px 10px", borderRadius: 99, fontSize: 9, fontWeight: 700, textTransform: "uppercase" }}>{c.container_type}</span>}
                                        </div>
                                        <div style={{ padding: "10px 14px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                                            {[
                                                { label: "Qty", val: c.package_qty },
                                                { label: "Type", val: c.package_type },
                                                { label: "Weight", val: c.gross_weight },
                                                { label: "Volume", val: c.measurement }
                                            ].map(f => (
                                                <div key={f.label} style={{ display: "flex", padding: "4px 0" }}>
                                                    <span style={{ width: "45%", fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase" }}>{f.label}</span>
                                                    <span style={{ flex: 1, fontSize: 12, fontWeight: 600, fontFamily: "'DM Mono', monospace" }}>{f.val || "--"}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </>
                        )}
                    </div>
                ) : (
                    <div style={{ textAlign: "center", padding: 20, color: "#94a3b8", fontSize: 12 }}>
                        No extracted JSON found for this document.
                    </div>
                )}
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════════════════ */
export default function ShipmentsPage() {
    const [shipments, setShipments] = useState([]);
    const [filter, setFilter] = useState("compared");
    const [search, setSearch] = useState("");
    const [selected, setSelected] = useState(null);
    const [expandedFolder, setExpandedFolder] = useState(null);
    const [activeFile, setActiveFile] = useState(null);
    const [comparison, setComparison] = useState(null);
    const [compLoading, setCompLoading] = useState(false);
    const [loading, setLoading] = useState(true);
    const [filterOpen, setFilterOpen] = useState(false);
    const [browserStatus, setBrowserStatus] = useState(null);

    const fetchShipments = useCallback(async () => {
        setLoading(true);
        try {
            const [s, q] = await Promise.all([API("/api/shipments"), API("/api/queue")]);
            if (s.ok) {
                const queueMap = {};
                (q.queue || []).forEach(qi => { queueMap[qi.oi_number || qi.folder] = qi.status; });
                setShipments((s.shipments || []).map(sh => ({
                    ...sh,
                    queue_status: queueMap[sh.folder] || (sh.has_hbl || sh.has_mbl ? "compared" : "pending"),
                })));
            }
        } catch (e) { console.error(e); }
        setLoading(false);
    }, []);

    useEffect(() => { fetchShipments(); }, [fetchShipments]);

    const toggleExpand = (folder) => setExpandedFolder(prev => prev === folder ? null : folder);

    const selectOI = async (folder) => {
        toggleExpand(folder);
        setActiveFile(null);
        setSelected(folder);
        setCompLoading(true); setComparison(null);
        const d = await API(`/api/import/comparison/${folder}`);
        if (d.ok) setComparison(d); else setComparison(null);
        setCompLoading(false);
    };

    const openFile = async (folder, file) => {
        setActiveFile({ folder, file });
        setSelected(folder);
        // Also load comparison for split view
        if (!comparison) {
            const d = await API(`/api/import/comparison/${folder}`);
            if (d.ok) setComparison(d);
        }
    };

    useEffect(() => {
        API("/api/jordex/status").then(d => d.ok && setBrowserStatus(d.status));
        const iv = setInterval(() => { API("/api/jordex/status").then(d => d.ok && setBrowserStatus(d.status)); }, 5000);
        return () => clearInterval(iv);
    }, []);

    const filtered = useMemo(() => {
        let list = shipments;
        if (filter !== "all") {
            list = list.filter(s => {
                if (filter === "pending") return s.queue_status === "pending";
                if (filter === "scraped") return s.queue_status === "scraped" || s.queue_status === "compared";
                if (filter === "compared") return s.queue_status === "compared" || s.has_hbl || s.has_mbl;
                if (filter === "update_queue") return s.queue_status === "queued_update" || s.queue_status === "processing_update";
                if (filter === "completed") return s.queue_status === "updated" || s.queue_status === "done";
                return true;
            });
        }
        if (search) { const q = search.toLowerCase(); list = list.filter(s => s.folder.toLowerCase().includes(q)); }
        return list;
    }, [shipments, filter, search]);

    return (
        <div style={{ display: "flex", height: "100%", overflow: "hidden" }}>
            <style>{`
.animate-spin { animation: spin 1s linear infinite; }
@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@media (max-width: 768px) { .hidden-mobile { display: none !important; } }
            `}</style>

            {/* ── Left: OI List ── */}
            <div style={{ width: 280, flexShrink: 0, background: "#fff", borderRight: "1px solid #e3e6ee", display: "flex", flexDirection: "column", height: "100%" }} className={selected ? "hidden-mobile" : ""}>
                <div style={{ padding: "10px 14px", borderBottom: "1px solid #e3e6ee" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                        <span style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".15em", color: "#94a3b8" }}>Shipments</span>
                        <button onClick={fetchShipments} style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8", display: "flex", alignItems: "center" }}>
                            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                        </button>
                    </div>
                    {/* Filter dropdown */}
                    <div style={{ position: "relative", marginBottom: 6 }}>
                        <button onClick={() => setFilterOpen(o => !o)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#f8fafc", border: "1px solid #e3e6ee", borderRadius: 6, padding: "5px 10px", fontSize: 11, fontWeight: 600, cursor: "pointer", color: "#374151" }}>
                            <span>{FILTERS.find(f => f.key === filter)?.label || "Compared"}</span>
                            <ChevronDown size={13} style={{ color: "#94a3b8" }} />
                        </button>
                        {filterOpen && (
                            <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, background: "#fff", border: "1px solid #e3e6ee", borderRadius: 8, boxShadow: "0 8px 24px rgba(0,0,0,.12)", zIndex: 20 }}>
                                {FILTERS.map(f => <button key={f.key} onClick={() => { setFilter(f.key); setFilterOpen(false); setSelected(null); setActiveFile(null); }} style={{ width: "100%", textAlign: "left", padding: "8px 12px", fontSize: 11, fontWeight: filter === f.key ? 700 : 500, color: filter === f.key ? "#2563eb" : "#374151", background: "none", border: "none", cursor: "pointer" }}>{f.label}</button>)}
                            </div>
                        )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, background: "#f8fafc", border: "1px solid #e3e6ee", borderRadius: 6, padding: "5px 10px" }}>
                        <Search size={12} style={{ color: "#94a3b8" }} />
                        <input style={{ flex: 1, background: "none", border: "none", outline: "none", fontSize: 11 }} placeholder="Search OI..." value={search} onChange={e => setSearch(e.target.value)} />
                    </div>
                </div>
                {/* Browser toggle */}
                <div style={{ padding: "6px 14px", borderBottom: "1px solid #e3e6ee", display: "flex", alignItems: "center", gap: 6 }}>
                    <Monitor size={12} style={{ color: "#94a3b8" }} />
                    <span style={{ fontSize: 10, color: "#64748b", flex: 1 }}>Browser</span>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: browserStatus === "running" ? "#059669" : "#94a3b8", display: "inline-block" }} />
                    {browserStatus === "running" ? (
                        <button onClick={() => POST("/api/jordex/close").then(() => setBrowserStatus("idle"))} style={{ fontSize: 10, color: "#dc2626", fontWeight: 700, background: "none", border: "none", cursor: "pointer" }}>Close</button>
                    ) : (
                        <button onClick={() => POST("/api/jordex/start", {}).then(() => setBrowserStatus("running"))} style={{ fontSize: 10, color: "#2563eb", fontWeight: 700, background: "none", border: "none", cursor: "pointer" }}>Open</button>
                    )}
                </div>
                {/* OI list */}
                <div style={{ flex: 1, overflowY: "auto" }}>
                    {filtered.length === 0 ? <div style={{ textAlign: "center", padding: 32, color: "#94a3b8", fontSize: 12 }}>No shipments</div> : filtered.map(s => {
                        const isSelected = selected === s.folder;
                        const isExpanded = expandedFolder === s.folder;
                        const hasComp = s.files?.some?.(f => f.name === "Comparison_Result.json" || f.path?.includes("Comparison_Result"));
                        const pdfs = (s.files || []).filter(f => f.type === "pdf");
                        const trackingImgs = (s.files || []).filter(f => f.type === "tracking_img");

                        return (
                            <div key={s.folder}>
                                <div onClick={() => selectOI(s.folder)} style={{ padding: "9px 14px", borderBottom: isExpanded ? "none" : "1px solid #e3e6ee", cursor: "pointer", background: isSelected ? "#eff6ff" : "transparent", borderLeft: isSelected ? "2px solid #2563eb" : "2px solid transparent", transition: "all .15s", display: "flex", flexDirection: "column", gap: 3 }}>
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                        <span style={{ fontSize: 12, fontWeight: 700, fontFamily: "'DM Mono',monospace" }}>{s.folder}</span>
                                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                            <span style={{ fontSize: 10, color: "#94a3b8" }}>{s.date}</span>
                                            {isExpanded ? <ChevronDown size={12} style={{ color: "#94a3b8" }} /> : <ChevronRight size={12} style={{ color: "#94a3b8" }} />}
                                        </div>
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                                        <span style={{ fontSize: 10, color: "#94a3b8" }}>{s.pdf_count} PDFs</span>
                                        {s.has_hbl && <span style={{ fontSize: 9, fontWeight: 700, padding: "1px 6px", borderRadius: 10, background: "#eff6ff", color: "#2563eb", border: "1px solid #dbeafe" }}>HBL</span>}
                                        {s.has_mbl && <span style={{ fontSize: 9, fontWeight: 700, padding: "1px 6px", borderRadius: 10, background: "#fffbeb", color: "#d97706", border: "1px solid #fef3c7" }}>MBL</span>}
                                        {s.has_tracking && <span style={{ fontSize: 9, fontWeight: 700, padding: "1px 6px", borderRadius: 10, background: "#ecfdf5", color: "#059669", border: "1px solid #a7f3d0" }}>TRK</span>}
                                        {hasComp && <span style={{ fontSize: 9, fontWeight: 700, padding: "1px 6px", borderRadius: 10, background: "#eef2ff", color: "#4f46e5", border: "1px solid #c7d2fe" }}>CMP</span>}
                                    </div>
                                </div>
                                {isExpanded && (
                                    <div style={{ marginLeft: 12, paddingLeft: 12, borderLeft: "2px solid #e2e8f0", borderBottom: "1px solid #e3e6ee", paddingBottom: 4, paddingTop: 2, background: "#f8fafc" }}>
                                        {pdfs.map(f => {
                                            const isActive = activeFile?.folder === s.folder && activeFile?.file?.name === f.name;
                                            return (
                                                <div key={f.name} onClick={e => { e.stopPropagation(); openFile(s.folder, f); }}
                                                    style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 10px", borderRadius: 6, margin: "2px 0", cursor: "pointer", fontSize: 11, fontWeight: 500, color: isActive ? "#fff" : "#64748b", background: isActive ? "#2563eb" : "transparent", transition: "all .12s" }}
                                                    onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = "#eff0f1"; }}
                                                    onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = "transparent"; }}>
                                                    <FileText size={12} /> {f.name}
                                                </div>
                                            );
                                        })}
                                        {trackingImgs.map(f => {
                                            const isActive = activeFile?.folder === s.folder && activeFile?.file?.name === f.name;
                                            return (
                                                <div key={f.name} onClick={e => { e.stopPropagation(); openFile(s.folder, f); }}
                                                    style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 10px", borderRadius: 6, margin: "2px 0", cursor: "pointer", fontSize: 11, fontWeight: 500, color: isActive ? "#fff" : "#059669", background: isActive ? "#059669" : "transparent", transition: "all .12s" }}
                                                    onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = "#ecfdf5"; }}
                                                    onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = "transparent"; }}>
                                                    <Image size={12} /> Tracking
                                                </div>
                                            );
                                        })}
                                        {hasComp && (
                                            <div onClick={e => { e.stopPropagation(); setActiveFile(null); selectOI(s.folder); }}
                                                style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 10px", borderRadius: 6, margin: "2px 0", cursor: "pointer", fontSize: 11, fontWeight: 600, color: !activeFile && isSelected ? "#fff" : "#4f46e5", background: !activeFile && isSelected ? "#4f46e5" : "transparent", transition: "all .12s" }}
                                                onMouseEnter={e => { if (activeFile || !isSelected) e.currentTarget.style.background = "#eef2ff"; }}
                                                onMouseLeave={e => { if (activeFile || !isSelected) e.currentTarget.style.background = "transparent"; }}>
                                                <ArrowLeftRight size={12} /> Comparison
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ── Right panel ── */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: "#fff" }}>
                {filter === "update_queue" && !selected && !activeFile ? (
                    <div style={{ padding: 40, overflowY: "auto", height: "100%" }}>
                        <h2 style={{ fontSize: 18, marginBottom: 20, color: "#1e293b", display: "flex", alignItems: "center", gap: 10 }}>
                            <Save size={20} style={{ color: "#7c3aed" }} /> Update Queue
                        </h2>
                        {filtered.length === 0 ? (
                            <div style={{ color: "#64748b", fontSize: 13 }}>The update queue is currently empty.</div>
                        ) : (
                            <div style={{ background: "#f8fafc", borderRadius: 12, border: "1px solid #e3e6ee", overflow: "hidden" }}>
                                {filtered.map((s, idx) => (
                                    <div key={s.folder} style={{ 
                                        padding: "12px 16px", 
                                        borderBottom: idx < filtered.length - 1 ? "1px solid #e3e6ee" : "none",
                                        display: "flex", alignItems: "center", gap: 16
                                    }}>
                                        <span style={{ fontSize: 14, fontWeight: 700, color: "#94a3b8", width: 24 }}>{idx + 1}.</span>
                                        <div>
                                            <div style={{ fontSize: 14, fontWeight: 700, color: "#1e293b", fontFamily: "'DM Mono',monospace" }}>{s.folder}</div>
                                            <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{s.subject}</div>
                                        </div>
                                        <div style={{ flex: 1 }} />
                                        <StatusBadge status={s.queue_status} />
                                        <button 
                                            onClick={() => setSelectedOI(s.folder)}
                                            style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#fff", border: "1px solid #e3e6ee", padding: "6px 12px", borderRadius: 6, fontSize: 11, fontWeight: 600, color: "#64748b", cursor: "pointer" }}>
                                            View <ChevronRight size={12} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ) : !selected && !activeFile ? (
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", color: "#94a3b8" }}>
                        <Ship size={36} style={{ marginBottom: 8, opacity: 0.3 }} />
                        <span style={{ fontSize: 13 }}>Select a shipment to view comparison</span>
                    </div>
                ) : null}

                {/* FILE PREVIEW MODE — PDF/Image left + Extracted JSON right */}
                {activeFile && (() => {
                    const f = activeFile.file;
                    const isImg = f.type === "tracking_img" || f.name?.match(/\.(png|jpg|jpeg)$/i);

                    return (
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                            <div style={{ height: 46, display: "flex", alignItems: "center", padding: "0 16px", borderBottom: "1px solid #e3e6ee", gap: 8, flexShrink: 0, background: "#fff" }}>
                                <span style={{ fontSize: 13, fontWeight: 700, flex: 1, fontFamily: "'DM Mono',monospace" }}>{f.name}</span>
                                <a href={`/api/shipments/${f.path}`} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, background: "#fff", border: "1px solid #e3e6ee", borderRadius: 6, padding: "4px 10px", cursor: "pointer", color: "#64748b", textDecoration: "none" }}>
                                    <Eye size={11} /> Open
                                </a>
                                <button onClick={() => setActiveFile(null)} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, background: "#fff", border: "1px solid #e3e6ee", borderRadius: 6, padding: "4px 10px", cursor: "pointer", color: "#64748b" }}>
                                    <ChevronLeft size={11} /> Back
                                </button>
                            </div>
                            <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
                                {/* Left: PDF / Image preview */}
                                <div style={{ flex: 1, borderRight: "1px solid #e3e6ee", display: "flex", flexDirection: "column", minWidth: 0 }}>
                                    <div style={{ height: 32, background: "#f8fafc", borderBottom: "1px solid #e3e6ee", display: "flex", alignItems: "center", padding: "0 14px", fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase" }}>
                                        {isImg ? "Tracking Image" : "PDF Preview"}
                                    </div>
                                    <div style={{ flex: 1, overflow: "hidden" }}>
                                        {isImg ? (
                                            <div style={{ width: "100%", height: "100%", overflow: "auto", background: "#e2e8f0", display: "flex", justifyContent: "center", padding: 20 }}>
                                                <img src={`/api/shipments/${f.path}`} style={{ maxWidth: "100%", objectFit: "contain" }} alt="tracking" />
                                            </div>
                                        ) : (
                                            <iframe src={`/api/shipments/${f.path}#toolbar=0`} style={{ width: "100%", height: "100%", border: "none" }} title={f.name} />
                                        )}
                                    </div>
                                </div>
                                {/* Right: Extracted JSON */}
                                <div style={{ width: 420, flexShrink: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                                    <div style={{ height: 32, background: "#f8fafc", borderBottom: "1px solid #e3e6ee", display: "flex", alignItems: "center", padding: "0 14px", fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase" }}>
                                        Extracted JSON
                                    </div>
                                    <JsonPreview folder={activeFile.folder} pdfName={f.name} />
                                </div>
                            </div>
                        </div>
                    );
                })()}

                {/* COMPARISON-ONLY MODE */}
                {selected && !activeFile && (
                    compLoading ? (
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%" }}>
                            <Loader2 size={24} className="animate-spin" style={{ color: "#94a3b8" }} />
                        </div>
                    ) : (
                        <>
                            <div style={{ padding: "10px 20px", borderBottom: "1px solid #e3e6ee", background: "#fff", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: 14, fontWeight: 800, fontFamily: "'DM Mono',monospace" }}>{selected}</div>
                                    <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{comparison ? "Comparison loaded" : "No comparison data \u2014 run scrape first"}</div>
                                </div>
                                <button onClick={() => window.open(`/api/shipments/${selected}/files/`, "_blank")} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, background: "#fff", border: "1px solid #e3e6ee", borderRadius: 6, padding: "4px 10px", cursor: "pointer", color: "#64748b" }}>
                                    <Eye size={11} /> Files
                                </button>
                                <button onClick={() => selectOI(selected)} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, background: "#fff", border: "1px solid #e3e6ee", borderRadius: 6, padding: "4px 10px", cursor: "pointer", color: "#64748b" }}>
                                    <RefreshCw size={11} />
                                </button>
                            </div>
                            {comparison ? (
                                <ComparisonView folder={selected} comparison={comparison} onRefresh={() => selectOI(selected)} />
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flex: 1, gap: 10 }}>
                                    <FileText size={32} style={{ color: "#94a3b8", opacity: 0.4 }} />
                                    <p style={{ fontSize: 13, color: "#94a3b8" }}>No comparison result found.</p>
                                    <p style={{ fontSize: 12, color: "#94a3b8" }}>Run the scrape process from the Import page.</p>
                                </div>
                            )}
                        </>
                    )
                )}
            </div>
        </div>
    );
}