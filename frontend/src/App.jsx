import { useState, useEffect, createContext, useContext } from "react";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Leads from "./pages/Leads";
import Pipeline from "./pages/Pipeline";
import Outreach from "./pages/Outreach";

export const AppContext = createContext(null);
export const API = import.meta.env.VITE_API_URL || "https://futbolmas-comercial-api.workers.dev";

export function useApp() { return useContext(AppContext); }

const NAV = [
  { id: "dashboard", label: "Dashboard", labelEs: "Inicio", icon: "◈" },
  { id: "leads", label: "Leads", labelEs: "Prospectos", icon: "◎" },
  { id: "pipeline", label: "Pipeline", labelEs: "Pipeline", icon: "⬡" },
  { id: "outreach", label: "Outreach", labelEs: "Mensajes", icon: "◆" },
];

export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("fm_user")); } catch { return null; }
  });
  const [page, setPage] = useState("dashboard");
  const [selectedLead, setSelectedLead] = useState(null);
  const [lang, setLang] = useState("es");

  const logout = () => { localStorage.removeItem("fm_user"); setUser(null); };
  const login = (u) => { localStorage.setItem("fm_user", JSON.stringify(u)); setUser(u); };

  const t = (es, en) => lang === "es" ? es : en;

  if (!user) return <Login onLogin={login} />;

  const pages = { dashboard: Dashboard, leads: Leads, pipeline: Pipeline, outreach: Outreach };
  const Page = pages[page] || Dashboard;

  return (
    <AppContext.Provider value={{ user, logout, lang, setLang, t, selectedLead, setSelectedLead, setPage }}>
      <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg)", color: "var(--fg)", fontFamily: "'DM Sans', sans-serif" }}>
        {/* Sidebar */}
        <aside style={{
          width: 220, background: "var(--surface)", borderRight: "1px solid var(--border)",
          display: "flex", flexDirection: "column", padding: "0", position: "fixed", top: 0, left: 0, bottom: 0, zIndex: 10
        }}>
          <div style={{ padding: "24px 20px 20px", borderBottom: "1px solid var(--border)" }}>
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 20, fontWeight: 900, color: "var(--green)", letterSpacing: "-0.5px" }}>
              Fútbol Más
            </div>
            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4, textTransform: "uppercase", letterSpacing: "1px" }}>
              {t("Alianzas Comerciales", "Commercial")}
            </div>
          </div>

          <nav style={{ flex: 1, padding: "16px 12px" }}>
            {NAV.map(n => (
              <button key={n.id} onClick={() => setPage(n.id)} style={{
                display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 12px",
                borderRadius: 8, border: "none", cursor: "pointer", marginBottom: 4, textAlign: "left",
                background: page === n.id ? "var(--green-dim)" : "transparent",
                color: page === n.id ? "var(--green)" : "var(--muted)",
                fontWeight: page === n.id ? 600 : 400, fontSize: 14, transition: "all 0.15s"
              }}>
                <span style={{ fontSize: 16 }}>{n.icon}</span>
                {lang === "es" ? n.labelEs : n.label}
              </button>
            ))}
          </nav>

          <div style={{ padding: "16px 12px", borderTop: "1px solid var(--border)" }}>
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
              {user.name} · {user.role === "admin" ? "Admin" : user.country?.name}
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <button onClick={() => setLang("es")} style={{
                flex: 1, padding: "4px 0", borderRadius: 6, border: "1px solid var(--border)",
                background: lang === "es" ? "var(--green)" : "transparent",
                color: lang === "es" ? "white" : "var(--muted)", cursor: "pointer", fontSize: 12
              }}>ES</button>
              <button onClick={() => setLang("en")} style={{
                flex: 1, padding: "4px 0", borderRadius: 6, border: "1px solid var(--border)",
                background: lang === "en" ? "var(--green)" : "transparent",
                color: lang === "en" ? "white" : "var(--muted)", cursor: "pointer", fontSize: 12
              }}>EN</button>
            </div>
            <button onClick={logout} style={{
              width: "100%", padding: "8px", borderRadius: 8, border: "1px solid var(--border)",
              background: "transparent", color: "var(--muted)", cursor: "pointer", fontSize: 12
            }}>{t("Cerrar sesión", "Log out")}</button>
          </div>
        </aside>

        {/* Main */}
        <main style={{ marginLeft: 220, flex: 1, padding: "32px", minHeight: "100vh" }}>
          <Page />
        </main>
      </div>
    </AppContext.Provider>
  );
}
