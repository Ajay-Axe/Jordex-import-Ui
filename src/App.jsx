import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import { LayoutDashboard, Mail, Ship } from "lucide-react";
import DashboardPage from "./pages/DashboardPage";
import MailPage from "./pages/MailPage";
import ShipmentsPage from "./pages/ShipmentsPage";
import ImportPage from "./pages/ImportPage";
import "./index.css";

const NAV = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/mail", icon: Mail, label: "Mail" },
  { to: "/shipments", icon: Ship, label: "Shipments" },
];

function Header() {
  return (
    <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-[var(--border)] shrink-0 z-10 relative">
      {/* Logo */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-[var(--indigo)] flex items-center justify-center shadow-sm">
          <Ship size={16} className="text-white" />
        </div>
        <span className="font-bold text-[16px] tracking-tight text-[var(--text)]">
          Jordex <span className="text-[var(--text-muted)] font-normal">Import</span>
        </span>
      </div>

      {/* Center Nav */}
      <nav className="flex items-center gap-2 absolute left-1/2 -translate-x-1/2">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-semibold transition-all ${
                isActive
                  ? "bg-[var(--accent)] text-white shadow-sm"
                  : "text-[var(--text-sec)] hover:bg-[var(--bg)] hover:text-[var(--text)]"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={15} className={isActive ? "text-white" : "text-[var(--text-muted)]"} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Right side placeholder to balance the header flex */}
      <div className="w-[120px] flex justify-end">
        <div className="text-[11px] font-medium text-[var(--text-muted)] tracking-wide">
          AXE GLOBAL
        </div>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex flex-col h-screen overflow-hidden bg-[var(--bg)] font-sans">
        <Header />

        <main className="flex-1 overflow-auto relative">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/mail" element={<MailPage />} />
            <Route path="/shipments" element={<ShipmentsPage />} />
            <Route path="/import" element={<ImportPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}