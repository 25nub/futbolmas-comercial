import { useState, useEffect } from "react";
import { useApp, API } from "../App";

const STAGE_LABELS = {
  new: { es: "Nuevo", en: "New", color: "#6b7a6e" },
  contacted: { es: "Contactado", en: "Contacted", color: "#60a5fa" },
  interested: { es: "Interesado", en: "Interested", color: "#fbbf24" },
  proposal: { es: "Propuesta", en: "Proposal", color: "#c084fc" },
  won: { es: "Ganado", en: "Won", color: "#4ade80" },
  lost: { es: "Perdido", en: "Lost", color: "#f87171" },
};

export default function Dashboard() {
  const { user, t, setPage, setSelectedLead } = useApp();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetch(`${API}/api/stats`, { headers: { "x-user-id": user.id } })
      .then(r => r.json()).then(setStats).catch(() => {});
  }, []);

  const total = stats?.stages?.reduce((a, b) => a + b.count, 0) || 0;

  return (
    <div>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: 32, fontWeight: 900, color: "var(--fg)", letterSpacing: "-1px" }}>
          {t("Bienvenido", "Welcome")}, {user.name.split(" ")[0]} 👋
        </h1>
        <p style={{ color: "var(--muted)", marginTop: 6 }}>
          {user.role === "admin" ? t("Vista global · todos los países", "Global view · all countries") : user.country?.name}
        </p>
      </div>

      {/* Stage cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12, marginBottom: 32 }}>
        {Object.entries(STAGE_LABELS).map(([key, info]) => {
          const count = stats?.stages?.find(s => s.stage === key)?.count || 0;
          return (
            <div key={key} onClick={() => setPage("pipeline")} style={{
              background: "var(--surface)", border: `1px solid var(--border)`,
              borderRadius: 12, padding: "20px 16px", cursor: "pointer",
              borderLeft: `3px solid ${info.color}`, transition: "background 0.15s"
            }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: info.color }}>{count}</div>
              <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>
                {t(info.es, info.en)}
              </div>
            </div>
          );
        })}
        <div style={{
          background: "var(--green-dim)", border: "1px solid var(--green)", borderRadius: 12,
          padding: "20px 16px", borderLeft: "3px solid var(--green)"
        }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: "var(--green)" }}>{total}</div>
          <div style={{ fontSize: 13, color: "var(--green)", marginTop: 4 }}>Total</div>
        </div>
      </div>

      {/* Recent activity */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, padding: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20 }}>
          {t("Actividad Reciente", "Recent Activity")}
        </h2>
        {stats?.recent?.length === 0 && (
          <p style={{ color: "var(--muted)", fontSize: 14 }}>{t("Sin actividad aún. ¡Agrega tu primer prospecto!", "No activity yet. Add your first lead!")}</p>
        )}
        {stats?.recent?.map((item, i) => {
          const stage = STAGE_LABELS[item.stage];
          return (
            <div key={i} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "12px 0", borderBottom: i < stats.recent.length - 1 ? "1px solid var(--border)" : "none"
            }}>
              <div>
                <div style={{ fontWeight: 500, fontSize: 14 }}>{item.company_name}</div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                  {item.contact_name} · {item.country_code}
                </div>
              </div>
              <div style={{
                padding: "4px 10px", borderRadius: 20, fontSize: 12, fontWeight: 500,
                background: `${stage?.color}20`, color: stage?.color
              }}>
                {t(stage?.es, stage?.en)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick actions */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 20 }}>
        <button onClick={() => setPage("leads")} style={{
          padding: "16px", borderRadius: 12, border: "1px dashed var(--border)",
          background: "transparent", color: "var(--fg)", cursor: "pointer", textAlign: "left"
        }}>
          <div style={{ fontSize: 20, marginBottom: 6 }}>◎</div>
          <div style={{ fontWeight: 600, fontSize: 14 }}>{t("Nuevo prospecto", "New lead")}</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("Agregar empresa", "Add company")}</div>
        </button>
        <button onClick={() => setPage("outreach")} style={{
          padding: "16px", borderRadius: 12, border: "1px dashed var(--border)",
          background: "transparent", color: "var(--fg)", cursor: "pointer", textAlign: "left"
        }}>
          <div style={{ fontSize: 20, marginBottom: 6 }}>◆</div>
          <div style={{ fontWeight: 600, fontSize: 14 }}>{t("Generar mensaje", "Generate message")}</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("IA para outreach", "AI outreach")}</div>
        </button>
      </div>
    </div>
  );
}
