import { useState, useEffect } from "react";
import { useApp, API } from "../App";

const INDUSTRIES = ["Tecnología", "Banca/Finanzas", "Retail/Consumo", "Minería", "Construcción", "Salud", "Educación", "Consultoría", "Manufactura", "Otro"];
const SIZES = ["1-50", "51-200", "201-500", "500+"];
const FIT_REASONS = ["Tiene área de RSE/CSR", "Cultura de equipo visible", "En crecimiento (contrataciones)", "Sector con alto presupuesto", "Publicaciones sociales activas"];

function scoreLeadAuto(data) {
  let score = 0;
  if (data.csr_signals) score += 30;
  if (data.company_size === "201-500") score += 20;
  if (data.company_size === "500+") score += 25;
  if (data.industry === "Banca/Finanzas" || data.industry === "Tecnología") score += 15;
  if (data.contact_email) score += 10;
  if (data.website) score += 5;
  return Math.min(score, 100);
}

const EMPTY = { company_name: "", industry: "", company_size: "", country_id: "", contact_name: "", contact_role: "", contact_email: "", contact_linkedin: "", website: "", csr_signals: "", notes: "", language: "es" };

export default function Leads() {
  const { user, t, setPage, setSelectedLead } = useApp();
  const [leads, setLeads] = useState([]);
  const [countries, setCountries] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const headers = { "x-user-id": user.id, "Content-Type": "application/json" };

  const load = async () => {
    const [l, c] = await Promise.all([
      fetch(`${API}/api/leads`, { headers }).then(r => r.json()),
      fetch(`${API}/api/countries`).then(r => r.json()),
    ]);
    setLeads(Array.isArray(l) ? l : []);
    setCountries(Array.isArray(c) ? c : []);
    if (!form.country_id && user.country_id) setForm(f => ({ ...f, country_id: user.country_id }));
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    setLoading(true);
    const scored = { ...form, fit_score: scoreLeadAuto(form) };
    if (editing) {
      await fetch(`${API}/api/leads/${editing}`, { method: "PUT", headers, body: JSON.stringify(scored) });
    } else {
      await fetch(`${API}/api/leads`, { method: "POST", headers, body: JSON.stringify(scored) });
    }
    setShowForm(false); setForm(EMPTY); setEditing(null);
    await load(); setLoading(false);
  };

  const del = async (id) => {
    if (!confirm(t("¿Eliminar este prospecto?", "Delete this lead?"))) return;
    await fetch(`${API}/api/leads/${id}`, { method: "DELETE", headers });
    await load();
  };

  const edit = (lead) => {
    setForm({ ...lead }); setEditing(lead.id); setShowForm(true);
  };

  const goOutreach = (lead) => {
    setSelectedLead(lead); setPage("outreach");
  };

  const filtered = leads.filter(l =>
    l.company_name?.toLowerCase().includes(search.toLowerCase()) ||
    l.contact_name?.toLowerCase().includes(search.toLowerCase()) ||
    l.industry?.toLowerCase().includes(search.toLowerCase())
  );

  const scoreColor = s => s >= 70 ? "var(--green)" : s >= 40 ? "var(--yellow)" : "var(--red)";

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 900, letterSpacing: "-0.5px" }}>
            {t("Prospectos", "Leads")}
          </h1>
          <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>{filtered.length} {t("empresas", "companies")}</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditing(null); setForm({ ...EMPTY, country_id: user.country_id }); }} style={{
          padding: "10px 20px", borderRadius: 10, border: "none",
          background: "var(--green)", color: "#0f1210", fontWeight: 700, cursor: "pointer", fontSize: 14
        }}>+ {t("Agregar", "Add lead")}</button>
      </div>

      <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("Buscar empresa, contacto...", "Search company, contact...")}
        style={{ marginBottom: 20, maxWidth: 400 }} />

      {/* Lead cards */}
      <div style={{ display: "grid", gap: 12 }}>
        {filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: 48, color: "var(--muted)" }}>
            {t("Sin prospectos aún. ¡Agrega el primero!", "No leads yet. Add the first one!")}
          </div>
        )}
        {filtered.map(lead => (
          <div key={lead.id} style={{
            background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14,
            padding: "20px 24px", display: "grid", gridTemplateColumns: "1fr auto", gap: 16, alignItems: "center"
          }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
                <span style={{ fontWeight: 700, fontSize: 16 }}>{lead.company_name}</span>
                <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 20, background: "var(--surface2)", color: "var(--muted)" }}>
                  {lead.country_code} · {lead.industry}
                </span>
                <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 20, fontWeight: 700,
                  background: `${scoreColor(lead.fit_score)}20`, color: scoreColor(lead.fit_score) }}>
                  {lead.fit_score}% {t("fit", "fit")}
                </span>
              </div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>
                {lead.contact_name}{lead.contact_role ? ` · ${lead.contact_role}` : ""}{lead.contact_email ? ` · ${lead.contact_email}` : ""}
              </div>
              {lead.csr_signals && <div style={{ fontSize: 12, color: "var(--green)", marginTop: 4 }}>✓ {lead.csr_signals}</div>}
            </div>
            <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
              <button onClick={() => goOutreach(lead)} style={{
                padding: "8px 14px", borderRadius: 8, border: "1px solid var(--border)",
                background: "transparent", color: "var(--green)", cursor: "pointer", fontSize: 12, fontWeight: 600
              }}>◆ {t("Mensaje", "Message")}</button>
              <button onClick={() => edit(lead)} style={{
                padding: "8px 14px", borderRadius: 8, border: "1px solid var(--border)",
                background: "transparent", color: "var(--muted)", cursor: "pointer", fontSize: 12
              }}>{t("Editar", "Edit")}</button>
              <button onClick={() => del(lead.id)} style={{
                padding: "8px 14px", borderRadius: 8, border: "1px solid var(--border)",
                background: "transparent", color: "var(--red)", cursor: "pointer", fontSize: 12
              }}>✕</button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal form */}
      {showForm && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex",
          alignItems: "center", justifyContent: "center", zIndex: 100, padding: 24
        }} onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div style={{
            background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 20,
            padding: 32, width: "100%", maxWidth: 560, maxHeight: "90vh", overflowY: "auto"
          }}>
            <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: 22, fontWeight: 900, marginBottom: 24 }}>
              {editing ? t("Editar prospecto", "Edit lead") : t("Nuevo prospecto", "New lead")}
            </h2>

            <div style={{ display: "grid", gap: 14 }}>
              {[
                ["company_name", t("Nombre empresa *", "Company name *"), "text"],
                ["contact_name", t("Nombre contacto", "Contact name"), "text"],
                ["contact_role", t("Cargo", "Role"), "text"],
                ["contact_email", "Email", "email"],
                ["contact_linkedin", "LinkedIn URL", "url"],
                ["website", "Website", "url"],
              ].map(([key, label, type]) => (
                <div key={key}>
                  <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>{label}</label>
                  <input type={type} value={form[key] || ""} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} />
                </div>
              ))}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>{t("Industria", "Industry")}</label>
                  <select value={form.industry} onChange={e => setForm(f => ({ ...f, industry: e.target.value }))}>
                    <option value="">—</option>
                    {INDUSTRIES.map(i => <option key={i}>{i}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>{t("Tamaño", "Size")}</label>
                  <select value={form.company_size} onChange={e => setForm(f => ({ ...f, company_size: e.target.value }))}>
                    <option value="">—</option>
                    {SIZES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>{t("País", "Country")}</label>
                  <select value={form.country_id} onChange={e => setForm(f => ({ ...f, country_id: e.target.value }))}>
                    <option value="">—</option>
                    {countries.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>{t("Idioma outreach", "Outreach language")}</label>
                  <select value={form.language} onChange={e => setForm(f => ({ ...f, language: e.target.value }))}>
                    <option value="es">Español</option>
                    <option value="en">English</option>
                    <option value="fr">Français</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>
                  {t("Señales RSE / Cultura de equipo", "CSR / Team culture signals")}
                </label>
                <input value={form.csr_signals || ""} onChange={e => setForm(f => ({ ...f, csr_signals: e.target.value }))}
                  placeholder={t("Ej: publican sobre RSE, área de RRHH activa...", "E.g. publishes CSR content, active HR...")} />
              </div>

              <div>
                <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>{t("Notas", "Notes")}</label>
                <textarea value={form.notes || ""} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3} />
              </div>

              <div style={{ padding: "12px 16px", background: "var(--surface2)", borderRadius: 10, border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>{t("Puntuación estimada de fit:", "Estimated fit score:")}</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: scoreLeadAuto(form) >= 70 ? "var(--green)" : scoreLeadAuto(form) >= 40 ? "var(--yellow)" : "var(--red)" }}>
                  {scoreLeadAuto(form)}%
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
              <button onClick={save} disabled={loading || !form.company_name} style={{
                flex: 1, padding: "12px", borderRadius: 10, border: "none",
                background: "var(--green)", color: "#0f1210", fontWeight: 700,
                cursor: loading || !form.company_name ? "not-allowed" : "pointer",
                opacity: loading || !form.company_name ? 0.6 : 1
              }}>{loading ? "..." : t("Guardar", "Save")}</button>
              <button onClick={() => { setShowForm(false); setForm(EMPTY); setEditing(null); }} style={{
                padding: "12px 20px", borderRadius: 10, border: "1px solid var(--border)",
                background: "transparent", color: "var(--muted)", cursor: "pointer"
              }}>{t("Cancelar", "Cancel")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  function scoreLeadAuto(data) {
    let score = 0;
    if (data.csr_signals) score += 30;
    if (data.company_size === "201-500") score += 20;
    if (data.company_size === "500+") score += 25;
    if (data.industry === "Banca/Finanzas" || data.industry === "Tecnología") score += 15;
    if (data.contact_email) score += 10;
    if (data.website) score += 5;
    return Math.min(score, 100);
  }
}
