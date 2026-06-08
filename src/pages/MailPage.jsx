import { useEffect, useState, useCallback } from "react";
import {
  Mail, Star, Paperclip, ChevronLeft, RefreshCw, Search, Loader2,
  ArrowRight, CheckCircle, Clock, FileText, ExternalLink, Download, Image as ImageIcon
} from "lucide-react";

const API = (url, opts) => fetch(url, opts).then((r) => r.json());
const POST = (url, body) =>
  API(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });

const STATUS_TABS = [
  { key: "all",     label: "All",          icon: Mail },
  { key: "pending", label: "New Shipment", icon: Clock },
  { key: "done",    label: "Completed",    icon: CheckCircle },
];

function ShipmentBadge({ status }) {
  const m = {
    new_shipment: { cls: "badge-blue",   label: "New" },
    pending:      { cls: "badge-orange", label: "Pending" },
    files_saved:  { cls: "badge-purple", label: "Files Saved" },
    extracted:    { cls: "badge-blue",   label: "Extracted" },
    done:         { cls: "badge-green",  label: "Done" },
  };
  const b = m[status] || { cls: "badge-gray", label: status || "—" };
  return <span className={`badge ${b.cls}`}>{b.label}</span>;
}

export default function MailPage() {
  const [authOk, setAuthOk] = useState(null);
  const [tab, setTab] = useState("all");
  const [emails, setEmails] = useState([]);
  const [query, setQuery] = useState("");
  const [nextPage, setNextPage] = useState("");
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [processing, setProcessing] = useState({});

  /* ── Check auth ── */
  useEffect(() => {
    API("/api/gmail/status").then((d) => setAuthOk(d.authenticated));
  }, []);

  /* ── Fetch emails ── */
  const fetchEmails = useCallback(async (pageToken = "") => {
    setLoading(true);
    const params = new URLSearchParams({ status: tab });
    if (query) params.set("q", query);
    if (pageToken) params.set("pageToken", pageToken);
    const d = await API(`/api/emails?${params}`);
    if (d.ok) {
      if (pageToken) setEmails((prev) => [...prev, ...(d.emails || [])]);
      else setEmails(d.emails || []);
      setNextPage(d.nextPageToken || "");
    }
    setLoading(false);
  }, [tab, query]);

  useEffect(() => {
    if (authOk) fetchEmails();
  }, [authOk, tab, fetchEmails]);

  /* ── Load detail ── */
  const openEmail = async (id) => {
    setSelected(id);
    setDetailLoading(true);
    // Mark read
    POST(`/api/emails/${id}/read`);
    const d = await API(`/api/emails/${id}`);
    if (d.ok) setDetail(d.email);
    setDetailLoading(false);
  };

  /* ── Auto-select first email ── */
  useEffect(() => {
    if (emails.length > 0 && !selected) {
      openEmail(emails[0].id);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emails, selected]);

  /* ── Process email (extract PDFs) ── */
  const processEmail = async (id) => {
    setProcessing((p) => ({ ...p, [id]: true }));
    await POST(`/api/emails/${id}/process`);
    setProcessing((p) => ({ ...p, [id]: false }));
    fetchEmails();
  };

  /* ── Toggle star ── */
  const toggleStar = async (id, current) => {
    await POST(`/api/emails/${id}/star`, { star: !current });
    setEmails((prev) => prev.map((e) => e.id === id ? { ...e, is_starred: !current } : e));
    if (detail?.id === id) setDetail((d) => ({ ...d, is_starred: !current }));
  };

  /* ── Not authenticated ── */
  if (authOk === false) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <Mail size={40} className="text-[var(--text-muted)]" />
        <p className="text-[14px] text-[var(--text-sec)]">Connect your Gmail to get started</p>
        <a href="/api/gmail/auth" className="btn btn-primary">
          <ExternalLink size={14} /> Sign in with Google
        </a>
      </div>
    );
  }
  if (authOk === null) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 size={24} className="animate-spin text-[var(--text-muted)]" />
      </div>
    );
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* ── Left: Email list ── */}
      <div className={`${selected ? "hidden lg:flex" : "flex"} flex-col w-full lg:w-[380px] border-r border-[var(--border)] bg-white shrink-0`}>
        {/* Tabs */}
        <div className="flex border-b border-[var(--border)]">
          {STATUS_TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              className={`flex-1 py-2.5 text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors border-b-2 ${
                tab === key
                  ? "border-[var(--accent)] text-[var(--accent)]"
                  : "border-transparent text-[var(--text-sec)] hover:text-[var(--text)]"
              }`}
              onClick={() => { setTab(key); setSelected(null); setDetail(null); }}
            >
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="px-3 py-2 border-b border-[var(--border)]">
          <div className="flex items-center gap-2 bg-[var(--bg)] rounded-lg px-3 py-1.5">
            <Search size={14} className="text-[var(--text-muted)]" />
            <input
              className="flex-1 bg-transparent outline-none text-[13px]"
              placeholder="Search emails..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchEmails()}
            />
            {loading && <Loader2 size={14} className="animate-spin text-[var(--text-muted)]" />}
          </div>
        </div>

        {/* Email list */}
        <div className="flex-1 overflow-auto">
          {emails.length === 0 && !loading ? (
            <div className="text-center text-[13px] text-[var(--text-muted)] py-12">No emails found</div>
          ) : (
            emails.map((e) => (
              <div
                key={e.id}
                className={`px-4 py-3 border-b border-[var(--border)] cursor-pointer transition-colors ${
                  selected === e.id ? "bg-[var(--accent)]/5" : "hover:bg-[var(--bg)]"
                } ${e.is_unread ? "" : "opacity-80"}`}
                onClick={() => openEmail(e.id)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`text-[13px] truncate ${e.is_unread ? "font-semibold" : "font-medium"}`}>
                        {e.from_name}
                      </span>
                      <ShipmentBadge status={e.shipment_status} />
                    </div>
                    <div className="text-[12px] font-medium truncate">{e.subject}</div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">{e.snippet}</div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-[11px] text-[var(--text-muted)]">{e.date}</span>
                    <div className="flex items-center gap-1">
                      {e.has_attachment && <Paperclip size={12} className="text-[var(--text-muted)]" />}
                      <button
                        className="p-0.5"
                        onClick={(ev) => { ev.stopPropagation(); toggleStar(e.id, e.is_starred); }}
                      >
                        <Star
                          size={13}
                          className={e.is_starred ? "text-yellow-500 fill-yellow-500" : "text-[var(--text-muted)]"}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
          {nextPage && (
            <button
              className="w-full py-3 text-[12px] text-[var(--accent)] font-medium hover:bg-[var(--bg)]"
              onClick={() => fetchEmails(nextPage)}
              disabled={loading}
            >
              Load more
            </button>
          )}
        </div>
      </div>

      {/* ── Right: Detail panel ── */}
      <div className={`${selected ? "flex" : "hidden lg:flex"} flex-1 flex-col bg-white overflow-hidden`}>
        {!selected ? (
          <div className="flex flex-col items-center justify-center h-full text-[var(--text-muted)]">
            <Mail size={36} className="mb-2 opacity-40" />
            <span className="text-[13px]">Select an email to view</span>
          </div>
        ) : detailLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 size={24} className="animate-spin text-[var(--text-muted)]" />
          </div>
        ) : detail ? (
          <>
            {/* Detail header */}
            <div className="px-5 py-3 border-b border-[var(--border)] flex items-center gap-3">
              <button className="lg:hidden p-1" onClick={() => { setSelected(null); setDetail(null); }}>
                <ChevronLeft size={18} />
              </button>
              <div className="flex-1 min-w-0">
                <div className="text-[15px] font-semibold truncate">{detail.subject}</div>
                <div className="text-[12px] text-[var(--text-sec)] mt-0.5">
                  {detail.from_name} &lt;{detail.from_email}&gt; · {detail.date}
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  className="btn btn-primary btn-sm"
                  disabled={processing[detail.id]}
                  onClick={() => processEmail(detail.id)}
                >
                  {processing[detail.id] ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} />}
                  Process
                </button>
                <button
                  className="p-1.5"
                  onClick={() => toggleStar(detail.id, detail.is_starred)}
                >
                  <Star
                    size={16}
                    className={detail.is_starred ? "text-yellow-500 fill-yellow-500" : "text-[var(--text-muted)]"}
                  />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto flex flex-col">
              {/* Attachments Cards */}
              {detail.attachments?.length > 0 && (
                <div className="m-5 p-4 border border-[var(--border)] rounded-xl bg-[#fafbfd]">
                  <div className="flex items-center gap-2 mb-4 font-semibold text-[13px] text-gray-700">
                    <Paperclip size={16} className="text-gray-500" /> {detail.attachments.length} Attachments
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    {detail.attachments.map((a, i) => (
                      <a
                        key={i}
                        href={`/api/emails/${detail.id}/attachments/${a.attachmentId}?filename=${encodeURIComponent(a.name)}`}
                        className="flex items-center gap-3 p-3 bg-white border border-[var(--border)] rounded-lg hover:border-[#4F46E5] hover:shadow-sm transition-all group"
                      >
                        <div className="flex items-center justify-center w-8 h-8 rounded bg-[#f3f4f8] text-[#9da3b4] shrink-0 group-hover:text-[#4F46E5] transition-colors">
                          {a.name.toLowerCase().endsWith('.pdf') ? <FileText size={16} /> : <ImageIcon size={16} />}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-[12px] font-semibold text-[#1a1d26] truncate">{a.name}</span>
                          <span className="text-[11px] text-[#9da3b4] mt-0.5">{a.size}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Body */}
              <div className="p-5 flex-1">
                {detail.body_html ? (
                  <div
                    className="text-[13px] leading-relaxed max-w-none [&_a]:text-[var(--accent)] [&_a]:underline"
                    dangerouslySetInnerHTML={{ __html: detail.body_html }}
                  />
                ) : (
                  <pre className="text-[13px] leading-relaxed whitespace-pre-wrap font-[var(--font-sans)]">
                    {detail.body_plain || "No content"}
                  </pre>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}