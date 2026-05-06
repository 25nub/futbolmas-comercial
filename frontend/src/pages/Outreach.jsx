import { useState, useEffect } from "react";
import { useApp, API } from "../App";

const ANTHROPIC_API = "https://api.anthropic.com/v1/messages";

export default function Outreach() {
  const { user, t, selectedLead } = useApp();
  const [leads, setLeads] = useState([]);
  const [lead, setLead] = useState(selectedLead || null);
  const [type, setType] = useState("email");
  const [lang, setLang] = useState(selectedLead?.language || "es");
  const [generated, setGenerated] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [history, setHistory] = useState([]);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const headers = { "x-user-id": user.id, "Content-Type": "application/json" };

  useEffect(() => {
    fetch(`${API}/api/leads`, { headers }).then(r => r.json()).then(d => setLeads(Array.isArray(d) ? d : []));
  }, []);

  useEffect(() => {
    if (lead) {
      setLang(lead.language || "es");
      fetch(`${API}/api/outreach?lead_id=${lead.id}`).then(r => r.json()).then(d => setHistory(Array.isArray(d) ? d : []));
    }
  }, [lead]);

  const generate = async () => {
    if (!lead) return;
    setGenerating(true); setGenerated(null);

    const isEs = lang === "es";
    const isFr = lang === "fr";

    const systemPrompt = isEs
      ? `Eres el equipo comercial de Fútbol Más, una ONG que usa el fútbol como herramienta de transformación social en comunidades vulnerables de Latinoamérica, Europa y África. Tu objetivo es vender actividades de teambuilding a empresas. Los talleres combinan deporte, trabajo en equipo y propósito social. Responde SOLO con JSON: {"subject": "...", "body": "..."}. No agregues markdown, explicaciones ni texto extra.`
      : isFr
      ? `Tu es l'équipe commerciale de Fútbol Más, une ONG qui utilise le football comme outil de transformation sociale dans des communautés vulnérables. Tu vends des activités de teambuilding à des entreprises. Réponds UNIQUEMENT en JSON: {"subject": "...", "body": "..."}. Aucun markdown, aucune explication.`
      : `You are the commercial team of Fútbol Más, an NGO that uses football as a social transformation tool in vulnerable communities across Latin America, Europe and Africa. Your goal is to sell teambuilding activities to companies. The workshops combine sport, teamwork and social purpose. Respond ONLY with JSON: {"subject": "...", "body": "..."}. No markdown, no explanations.`;

    const userPrompt = isEs
      ? `Escribe un ${type === "email" ? "email" : "mensaje de LinkedIn"} de outreach en español para esta empresa:
- Empresa: ${lead.company_name}
- Industria: ${lead.industry || "no especificada"}
- Tamaño: ${lead.company_size || "no especificado"}
- Contacto: ${lead.contact_name || "Responsable de RRHH/RSE"}${lead.contact_role ? ` (${lead.contact_role})` : ""}
- Señales RSE: ${lead.csr_signals || "ninguna específica"}
- País: ${lead.country_name || "Perú"}

El mensaje debe ser: personalizado para esta empresa específica, breve y directo, mencionar cómo el teambuilding de Fútbol Más conecta con sus valores o su equipo, y terminar con un llamado a acción claro (ej: una llamada de 20 min). Tono: profesional pero cercano. ${type === "linkedin" ? "Para LinkedIn: máx 300 caracteres en el asunto (usar como primera línea del mensaje), máx 600 caracteres en el cuerpo." : "Para email: asunto corto y llamativo."}`
      : isFr
      ? `Écris un ${type === "email" ? "email" : "message LinkedIn"} de prospection en français pour cette entreprise:
- Entreprise: ${lead.company_name}
- Secteur: ${lead.industry || "non spécifié"}
- Contact: ${lead.contact_name || "Responsable RH/RSE"}${lead.contact_role ? ` (${lead.contact_role})` : ""}
- Signaux RSE: ${lead.csr_signals || "aucun spécifique"}
Le message doit être personnalisé, bref, mentionner comment le teambuilding de Fútbol Más correspond à leurs valeurs. Terminer par un appel à l'action clair.`
      : `Write a ${type === "email" ? "cold email" : "LinkedIn message"} in English for this company:
- Company: ${lead.company_name}
- Industry: ${lead.industry || "unspecified"}
- Size: ${lead.company_size || "unspecified"}
- Contact: ${lead.contact_name || "HR/CSR Manager"}${lead.contact_role ? ` (${lead.contact_role})` : ""}
- CSR signals: ${lead.csr_signals || "none specific"}
- Country: ${lead.country_name || "Peru"}

The message must be: personalized for this specific company, brief and direct, mention how Fútbol Más teambuilding connects with their values or team, and end with a clear CTA (e.g., 20-min call). Tone: professional but warm. ${type === "linkedin" ? "LinkedIn: max 300 chars for subject (use as opening line), max 600 chars for body." : "Email: short punchy subject line."}`;

    try {
      const res = await fetch(ANTHROPIC_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }]
        })
      });
      const data = await res.json();
      const text = data.content?.[0]?.text || "{}";
      const clean = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setGenerated(parsed);
      setSaved(false);
    } catch (e) {
      setGenerated({ subject: "Error", body: t("Error al generar. Intenta de nuevo.", "Generation error. Please retry.") });
    } finally {
      setGenerating(false);
    }
  };

  const copy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  const saveMessage = async () => {
    if (!generated || !lead) return;
    await fetch(`${API}/api/outreach`, {
      method: "POST", headers,
      body: JSON.stringify({ lead_id: lead.id, type, subject: generated.subject, body: generated.body, language: lang })
    });
    setSaved(true);
    const d = await fetch(`${API}/api/outreach?lead_id=${lead.id}`).then(r => r.json());
    setHistory(Array.isArray(d) ? d : []);
  };

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 900, letterSpacing: "-0.5px" }}>
          {t("Generador de Mensajes", "Outreach Generator")}
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>
          {t("IA personalizada por empresa y país", "AI-personalized per company and country")}
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        {/* Left: Config */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>
              {t("Configurar mensaje", "Configure message")}
            </h3>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 6 }}>
                {t("Empresa prospecto", "Lead company")}
              </label>
              <select value={lead?.id || ""} onChange={e => {
                const found = leads.find(l => l.id == e.target.value);
                setLead(found || null);
              }}>
                <option value="">{t("Seleccionar empresa...", "Select company...")}</option>
                {leads.map(l => <option key={l.id} value={l.id}>{l.company_name} ({l.country_code})</option>)}
              </select>
            </div>

            {lead && (
              <div style={{ padding: "10px 14px", background: "var(--surface2)", borderRadius: 10, marginBottom: 14, fontSize: 12 }}>
                <div style={{ color: "var(--muted)", marginBottom: 2 }}>{lead.industry} · {lead.company_size} · {lead.country_name}</div>
                {lead.contact_name && <div style={{ color: "var(--fg)" }}>{lead.contact_name}{lead.contact_role ? ` · ${lead.contact_role}` : ""}</div>}
                {lead.csr_signals && <div style={{ color: "var(--green)", marginTop: 4 }}>✓ {lead.csr_signals}</div>}
                <div style={{ marginTop: 4, color: lead.fit_score >= 70 ? "var(--green)" : "var(--yellow)" }}>
                  Fit: {lead.fit_score}%
                </div>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              <div>
                <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 6 }}>
                  {t("Tipo", "Type")}
                </label>
                <select value={type} onChange={e => setType(e.target.value)}>
                  <option value="email">Email</option>
                  <option value="linkedin">LinkedIn</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 6 }}>
                  {t("Idioma", "Language")}
                </label>
                <select value={lang} onChange={e => setLang(e.target.value)}>
                  <option value="es">Español</option>
                  <option value="en">English</option>
                  <option value="fr">Français</option>
                </select>
              </div>
            </div>

            <button onClick={generate} disabled={!lead || generating} style={{
              width: "100%", padding: "12px", borderRadius: 10, border: "none",
              background: !lead || generating ? "var(--border)" : "var(--green)",
              color: !lead || generating ? "var(--muted)" : "#0f1210",
              fontWeight: 700, cursor: !lead || generating ? "not-allowed" : "pointer", fontSize: 14
            }}>
              {generating ? t("Generando...", "Generating...") : `◆ ${t("Generar con IA", "Generate with AI")}`}
            </button>
          </div>

          {/* History */}
          {history.length > 0 && (
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
              <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>
                {t("Mensajes anteriores", "Previous messages")}
              </h3>
              {history.map(h => (
                <div key={h.id} style={{
                  padding: "10px 0", borderBottom: "1px solid var(--border)",
                  display: "flex", justifyContent: "space-between", alignItems: "center"
                }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 500 }}>{h.type} · {h.language}</div>
                    <div style={{ fontSize: 11, color: "var(--muted)" }}>{h.subject}</div>
                    <div style={{ fontSize: 11, color: "var(--muted)" }}>{h.generated_at?.slice(0, 10)}</div>
                  </div>
                  <button onClick={() => setGenerated({ subject: h.subject, body: h.body })} style={{
                    padding: "4px 10px", borderRadius: 6, border: "1px solid var(--border)",
                    background: "transparent", color: "var(--muted)", cursor: "pointer", fontSize: 11
                  }}>{t("Ver", "View")}</button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Generated message */}
        <div>
          {!generated && !generating && (
            <div style={{
              background: "var(--surface)", border: "1px dashed var(--border)", borderRadius: 14,
              padding: 40, textAlign: "center", color: "var(--muted)"
            }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>◆</div>
              <div style={{ fontSize: 14 }}>
                {t("Selecciona una empresa y genera tu mensaje personalizado.", "Select a company and generate your personalized message.")}
              </div>
            </div>
          )}

          {generating && (
            <div style={{
              background: "var(--surface)", border: "1px solid var(--green)", borderRadius: 14,
              padding: 40, textAlign: "center", color: "var(--green)"
            }}>
              <div style={{ fontSize: 14 }}>{t("Analizando empresa y redactando...", "Analyzing company and drafting...")}</div>
            </div>
          )}

          {generated && !generating && (
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <h3 style={{ fontSize: 14, fontWeight: 600 }}>
                  {type === "email" ? "Email" : "LinkedIn"} · {lang.toUpperCase()}
                </h3>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => copy(`${generated.subject}\n\n${generated.body}`)} style={{
                    padding: "6px 14px", borderRadius: 8, border: "1px solid var(--border)",
                    background: copied ? "var(--green-dim)" : "transparent",
                    color: copied ? "var(--green)" : "var(--muted)", cursor: "pointer", fontSize: 12
                  }}>{copied ? "✓ Copiado" : t("Copiar", "Copy")}</button>
                  <button onClick={saveMessage} style={{
                    padding: "6px 14px", borderRadius: 8, border: "none",
                    background: saved ? "var(--green-dim)" : "var(--green)",
                    color: saved ? "var(--green)" : "#0f1210",
                    cursor: "pointer", fontSize: 12, fontWeight: 600
                  }}>{saved ? "✓ " + t("Guardado", "Saved") : t("Guardar", "Save")}</button>
                </div>
              </div>

              {type === "email" && generated.subject && (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    {t("Asunto", "Subject")}
                  </label>
                  <div style={{ marginTop: 6, padding: "10px 14px", background: "var(--surface2)", borderRadius: 8, fontWeight: 600, fontSize: 14 }}>
                    {generated.subject}
                  </div>
                </div>
              )}

              <div>
                <label style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  {t("Mensaje", "Message")}
                </label>
                <div style={{
                  marginTop: 6, padding: "14px", background: "var(--surface2)", borderRadius: 8,
                  fontSize: 14, lineHeight: 1.7, whiteSpace: "pre-wrap", color: "var(--fg)"
                }}>
                  {generated.body}
                </div>
              </div>

              <button onClick={generate} style={{
                marginTop: 16, width: "100%", padding: "10px", borderRadius: 10,
                border: "1px dashed var(--border)", background: "transparent",
                color: "var(--muted)", cursor: "pointer", fontSize: 13
              }}>↺ {t("Regenerar", "Regenerate")}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
