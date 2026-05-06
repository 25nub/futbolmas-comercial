import { useState, useEffect } from "react";
import { useApp, API } from "../App";

const STAGES = [
  { id: "new", es: "Nuevo", en: "New", color: "#6b7a6e" },
  { id: "contacted", es: "Contactado", en: "Contacted", color: "#60a5fa" },
  { id: "interested", es: "Interesado", en: "Interested", color: "#fbbf24" },
  { id: "proposal", es: "Propuesta enviada", en: "Proposal Sent", color: "#c084fc" },
  { id: "won", es: "Ganado ✓", en: "Won ✓", color: "#4ade80" },
  { id: "lost", es: "Perdido", en: "Lost", color: "#f87171" },
];

export default function Pipeline() {
  const { user, t, setPage, setSelectedLead } = useApp();
  const [pipeline, setPipeline] = useState([]);
  const [editingNote, setEditingNote] = useState(null);
  const [noteText, setNoteText] = useState("");

  const headers = { "x-user-id": user.id, "Content-Type": "application/json" };

  const load = async () => {
    const data = await fetch(`${API}/api/pipeline`, { headers }).then(r => r.json());
    setPipeline(Array.isArray(data) ? data : []);
  };

  useEffect(() => { load(); }, []);

  const moveStage = async (leadId, newStage) => {
    await fetch(`${API}/api/pipeline/${leadId}`, {
      method: "PUT", headers,
      body: JSON.stringify({ stage: newStage, last_contact_date: new Date().toISOString().slice(0, 10) })
    });
    await load();
  };

  const saveNote = async (leadId) => {
    await fetch(`${API}/api/pipeline/${leadId}`, {
      method: "PUT", headers,
      body: JSON.stringify({ notes: noteText })
    });
    setEditingNote(null);
    await load();
  };

  const setFollowUp = async (leadId, date) => {
    await fetch(`${API}/api/pipeline/${leadId}`, {
      method: "PUT", headers,
      body: JSON.stringify({ follow_up_date: date })
    });
    await load();
  };

  const scoreColor = s => s >= 70 ? "var(--green)" : s >= 40 ? "var(--yellow)" : "var(--red)";

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 900, letterSpacing: "-0.5px" }}>
          Pipeline
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>
          {pipeline.length} {t("prospectos activos", "active leads")}
        </p>
      </div>

      {/* Kanban board — scrollable horizontally */}
      <div style={{ display: "flex", gap: 16, overflowX: "auto", paddingBottom: 16, alignItems: "flex-start" }}>
        {STAGES.map(stage => {
          const cards = pipeline.filter(p => p.stage === stage.id);
          return (
            <div key={stage.id} style={{
              minWidth: 260, maxWidth: 260, flexShrink: 0,
              background: "var(--surface)", border: "1px solid var(--border)",
              borderRadius: 14, overflow: "hidden"
            }}>
              {/* Column header */}
              <div style={{
                padding: "14px 16px", borderBottom: "1px solid var(--border)",
                borderTop: `3px solid ${stage.color}`, display: "flex",
                justifyContent: "space-between", alignItems: "center"
              }}>
                <span style={{ fontWeight: 600, fontSize: 13, color: stage.color }}>
                  {t(stage.es, stage.en)}
                </span>
                <span style={{
                  background: `${stage.color}20`, color: stage.color,
                  borderRadius: 20, padding: "2px 8px", fontSize: 12, fontWeight: 700
                }}>{cards.length}</span>
              </div>

              {/* Cards */}
              <div style={{ padding: "10px 10px", display: "flex", flexDirection: "column", gap: 8, minHeight: 80 }}>
                {cards.length === 0 && (
                  <div style={{ textAlign: "center", padding: "20px 0", color: "var(--muted)", fontSize: 12 }}>
                    {t("Sin prospectos", "No leads")}
                  </div>
                )}
                {cards.map(card => (
                  <div key={card.lead_id} style={{
                    background: "var(--surface2)", border: "1px solid var(--border)",
                    borderRadius: 10, padding: "12px"
                  }}>
                    <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>{card.company_name}</div>
                    <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>
                      {card.contact_name} · {card.country_code}
                      <span style={{ marginLeft: 6, color: scoreColor(card.fit_score), fontWeight: 700 }}>
                        {card.fit_score}%
                      </span>
                    </div>

                    {/* Follow-up date */}
                    {card.follow_up_date && (
                      <div style={{ fontSize: 11, color: "var(--yellow)", marginBottom: 6 }}>
                        📅 {card.follow_up_date}
                      </div>
                    )}

                    {/* Note preview */}
                    {card.notes && editingNote !== card.lead_id && (
                      <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8, fontStyle: "italic" }}>
                        "{card.notes.slice(0, 60)}{card.notes.length > 60 ? "..." : ""}"
                      </div>
                    )}

                    {/* Note editor */}
                    {editingNote === card.lead_id && (
                      <div style={{ marginBottom: 8 }}>
                        <textarea value={noteText} onChange={e => setNoteText(e.target.value)}
                          rows={2} style={{ fontSize: 12, marginBottom: 4 }} />
                        <div style={{ display: "flex", gap: 6 }}>
                          <button onClick={() => saveNote(card.lead_id)} style={{
                            flex: 1, padding: "4px", borderRadius: 6, border: "none",
                            background: "var(--green)", color: "#0f1210", cursor: "pointer", fontSize: 11, fontWeight: 700
                          }}>{t("Guardar", "Save")}</button>
                          <button onClick={() => setEditingNote(null)} style={{
                            padding: "4px 8px", borderRadius: 6, border: "1px solid var(--border)",
                            background: "transparent", color: "var(--muted)", cursor: "pointer", fontSize: 11
                          }}>✕</button>
                        </div>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      <button onClick={() => { setEditingNote(card.lead_id); setNoteText(card.notes || ""); }} style={{
                        padding: "3px 8px", borderRadius: 6, border: "1px solid var(--border)",
                        background: "transparent", color: "var(--muted)", cursor: "pointer", fontSize: 11
                      }}>📝</button>
                      <button onClick={() => {
                        const date = prompt(t("Fecha seguimiento (YYYY-MM-DD):", "Follow-up date (YYYY-MM-DD):"));
                        if (date) setFollowUp(card.lead_id, date);
                      }} style={{
                        padding: "3px 8px", borderRadius: 6, border: "1px solid var(--border)",
                        background: "transparent", color: "var(--muted)", cursor: "pointer", fontSize: 11
                      }}>📅</button>
                      <button onClick={() => { setSelectedLead(card); setPage("outreach"); }} style={{
                        padding: "3px 8px", borderRadius: 6, border: "1px solid var(--border)",
                        background: "transparent", color: "var(--green)", cursor: "pointer", fontSize: 11, fontWeight: 600
                      }}>◆</button>
                    </div>

                    {/* Stage mover */}
                    <select value={stage.id} onChange={e => moveStage(card.lead_id, e.target.value)} style={{
                      marginTop: 8, fontSize: 11, padding: "4px 8px"
                    }}>
                      {STAGES.map(s => (
                        <option key={s.id} value={s.id}>{t(s.es, s.en)}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
