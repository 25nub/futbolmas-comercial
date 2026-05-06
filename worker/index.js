// Fútbol Más — Commercial Pipeline Worker API
// Database ID: b9ca114c-43f8-4f7c-8af7-452c5c1f6fa4

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  });
}

function err(msg, status = 400) {
  return json({ error: msg }, status);
}

// Simple auth: check x-user-id and x-country-id headers (set by frontend after login)
async function getUser(request, db) {
  const userId = request.headers.get('x-user-id');
  if (!userId) return null;
  const { results } = await db.prepare('SELECT * FROM users WHERE id = ?').bind(userId).all();
  return results[0] || null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    const db = env.DB;

    if (method === 'OPTIONS') return new Response(null, { headers: CORS });

    // AUTH
    if (path === '/api/login' && method === 'POST') {
      const { email, password } = await request.json();
      const { results } = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).all();
      const user = results[0];
      if (!user) return err('Usuario no encontrado / User not found', 401);
      // Simple password check (in prod: use bcrypt via external service)
      if (user.password_hash !== btoa(password)) return err('Contraseña incorrecta / Wrong password', 401);
      const { results: countryRes } = await db.prepare('SELECT * FROM countries WHERE id = ?').bind(user.country_id).all();
      return json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, country_id: user.country_id, country: countryRes[0] } });
    }

    // COUNTRIES
    if (path === '/api/countries' && method === 'GET') {
      const { results } = await db.prepare('SELECT * FROM countries ORDER BY name').all();
      return json(results);
    }

    // USERS (admin only)
    if (path === '/api/users' && method === 'POST') {
      const { name, email, password, role, country_id } = await request.json();
      await db.prepare('INSERT INTO users (name, email, password_hash, role, country_id) VALUES (?, ?, ?, ?, ?)')
        .bind(name, email, btoa(password), role || 'team', country_id).run();
      return json({ ok: true });
    }

    if (path === '/api/users' && method === 'GET') {
      const user = await getUser(request, db);
      if (!user || user.role !== 'admin') return err('No autorizado', 403);
      const { results } = await db.prepare(`
        SELECT u.id, u.name, u.email, u.role, u.created_at, c.name as country_name, c.code as country_code
        FROM users u LEFT JOIN countries c ON u.country_id = c.id ORDER BY u.name
      `).all();
      return json(results);
    }

    // LEADS
    if (path === '/api/leads' && method === 'GET') {
      const user = await getUser(request, db);
      if (!user) return err('No autorizado', 403);
      const countryFilter = url.searchParams.get('country_id');
      let sql = `
        SELECT l.*, c.name as country_name, c.code as country_code, p.stage
        FROM leads l
        LEFT JOIN countries c ON l.country_id = c.id
        LEFT JOIN pipeline p ON p.lead_id = l.id
      `;
      let params = [];
      if (user.role !== 'admin') {
        sql += ' WHERE l.country_id = ?';
        params.push(user.country_id);
      } else if (countryFilter) {
        sql += ' WHERE l.country_id = ?';
        params.push(countryFilter);
      }
      sql += ' ORDER BY l.created_at DESC';
      const { results } = await db.prepare(sql).bind(...params).all();
      return json(results);
    }

    if (path === '/api/leads' && method === 'POST') {
      const user = await getUser(request, db);
      if (!user) return err('No autorizado', 403);
      const { company_name, industry, company_size, country_id, contact_name, contact_role,
              contact_email, contact_linkedin, website, csr_signals, fit_score, fit_notes, language, notes } = await request.json();
      const { meta } = await db.prepare(`
        INSERT INTO leads (company_name, industry, company_size, country_id, contact_name, contact_role,
          contact_email, contact_linkedin, website, csr_signals, fit_score, fit_notes, language, notes, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(company_name, industry, company_size, country_id || user.country_id, contact_name, contact_role,
              contact_email, contact_linkedin, website, csr_signals, fit_score || 0, fit_notes, language || 'es', notes, user.id).run();
      // Auto-create pipeline entry
      await db.prepare('INSERT INTO pipeline (lead_id, stage) VALUES (?, ?)').bind(meta.last_row_id, 'new').run();
      return json({ ok: true, id: meta.last_row_id });
    }

    if (path.startsWith('/api/leads/') && method === 'PUT') {
      const id = path.split('/')[3];
      const user = await getUser(request, db);
      if (!user) return err('No autorizado', 403);
      const body = await request.json();
      const fields = Object.keys(body).filter(k => k !== 'id');
      const sets = fields.map(f => `${f} = ?`).join(', ');
      const vals = fields.map(f => body[f]);
      await db.prepare(`UPDATE leads SET ${sets}, updated_at = datetime('now') WHERE id = ?`).bind(...vals, id).run();
      return json({ ok: true });
    }

    if (path.startsWith('/api/leads/') && method === 'DELETE') {
      const id = path.split('/')[3];
      await db.prepare('DELETE FROM pipeline WHERE lead_id = ?').bind(id).run();
      await db.prepare('DELETE FROM outreach WHERE lead_id = ?').bind(id).run();
      await db.prepare('DELETE FROM leads WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }

    // PIPELINE
    if (path === '/api/pipeline' && method === 'GET') {
      const user = await getUser(request, db);
      if (!user) return err('No autorizado', 403);
      let sql = `
        SELECT p.*, l.company_name, l.contact_name, l.contact_email, l.industry,
               l.fit_score, l.language, c.name as country_name, c.code as country_code
        FROM pipeline p
        JOIN leads l ON p.lead_id = l.id
        LEFT JOIN countries c ON l.country_id = c.id
      `;
      let params = [];
      if (user.role !== 'admin') {
        sql += ' WHERE l.country_id = ?';
        params.push(user.country_id);
      }
      sql += ' ORDER BY p.updated_at DESC';
      const { results } = await db.prepare(sql).bind(...params).all();
      return json(results);
    }

    if (path.startsWith('/api/pipeline/') && method === 'PUT') {
      const id = path.split('/')[3];
      const body = await request.json();
      const fields = Object.keys(body);
      const sets = fields.map(f => `${f} = ?`).join(', ');
      const vals = fields.map(f => body[f]);
      await db.prepare(`UPDATE pipeline SET ${sets}, updated_at = datetime('now') WHERE lead_id = ?`).bind(...vals, id).run();
      return json({ ok: true });
    }

    // OUTREACH
    if (path === '/api/outreach' && method === 'GET') {
      const leadId = url.searchParams.get('lead_id');
      const { results } = await db.prepare('SELECT * FROM outreach WHERE lead_id = ? ORDER BY generated_at DESC').bind(leadId).all();
      return json(results);
    }

    if (path === '/api/outreach' && method === 'POST') {
      const user = await getUser(request, db);
      if (!user) return err('No autorizado', 403);
      const { lead_id, type, subject, body, language } = await request.json();
      await db.prepare('INSERT INTO outreach (lead_id, type, subject, body, language, sent_by) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(lead_id, type, subject, body, language, user.id).run();
      return json({ ok: true });
    }

    if (path.startsWith('/api/outreach/') && path.endsWith('/sent') && method === 'PUT') {
      const id = path.split('/')[3];
      await db.prepare("UPDATE outreach SET sent_at = datetime('now') WHERE id = ?").bind(id).run();
      return json({ ok: true });
    }

    // STATS (dashboard)
    if (path === '/api/stats' && method === 'GET') {
      const user = await getUser(request, db);
      if (!user) return err('No autorizado', 403);
      const countryWhere = user.role !== 'admin' ? `WHERE l.country_id = ${user.country_id}` : '';
      const { results: stages } = await db.prepare(`
        SELECT p.stage, COUNT(*) as count FROM pipeline p
        JOIN leads l ON p.lead_id = l.id ${countryWhere}
        GROUP BY p.stage
      `).all();
      const { results: recent } = await db.prepare(`
        SELECT l.company_name, l.contact_name, p.stage, p.updated_at, c.code as country_code
        FROM pipeline p JOIN leads l ON p.lead_id = l.id
        LEFT JOIN countries c ON l.country_id = c.id
        ${countryWhere} ORDER BY p.updated_at DESC LIMIT 5
      `).all();
      return json({ stages, recent });
    }

    // SETUP: create admin user
    if (path === '/api/setup' && method === 'POST') {
      const { name, email, password, secret } = await request.json();
      if (secret !== env.SETUP_SECRET) return err('Forbidden', 403);
      await db.prepare('INSERT INTO users (name, email, password_hash, role, country_id) VALUES (?, ?, ?, ?, ?)')
        .bind(name, email, btoa(password), 'admin', 1).run();
      return json({ ok: true });
    }

    return err('Not found', 404);
  },
};
