const http = require('http');
const https = require('https');
const tls = require('tls');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

// Load .env file if present (zero dependencies)
function loadEnvFile() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || 'nexacraft-admin';
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || 'sisoderahul643@gmail.com';
const NOTIFY_CC = process.env.NOTIFY_CC || 'harshinde239@gmail.com';
const WEB3FORMS_KEY = process.env.WEB3FORMS_KEY || '';
const GMAIL_USER = process.env.GMAIL_USER || '';
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD || '';
const USE_SUPABASE = Boolean(
  SUPABASE_URL &&
    SUPABASE_KEY &&
    !SUPABASE_URL.includes('your-project-id') &&
    !SUPABASE_KEY.includes('your-service-role')
);

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ico': 'image/x-icon'
};

// Local JSON fallback helpers
function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initialData = {
      inquiries: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
  }
}

function readDb() {
  ensureDb();
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeDb(data) {
  ensureDb();
  const tmpFile = DB_FILE + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2));
  fs.renameSync(tmpFile, DB_FILE);
}

// Supabase REST Helpers
function mapRowToInquiry(row) {
  return {
    id: row.id,
    type: row.type,
    name: row.name,
    phone: row.phone,
    email: row.email,
    selection: row.selection || '',
    domain: row.domain || '',
    notes: row.notes || '',
    referralCode: row.referral_code || '',
    referredBy: row.referred_by || '',
    dealAmount: Number(row.deal_amount) || 0,
    commissionAmount: Number(row.commission_amount) || 0,
    status: row.status || 'New',
    createdAt: row.created_at
  };
}

const SUPABASE_CA = (() => {
  const certs = [...tls.rootCertificates];
  if (fs.existsSync('/etc/ssl/cert.pem')) {
    certs.push(fs.readFileSync('/etc/ssl/cert.pem', 'utf8'));
  }
  return certs;
})();

function supabaseFetch(endpoint, options = {}) {
  const authHeaders = {
    apikey: SUPABASE_KEY,
    'Content-Type': 'application/json'
  };
  if (SUPABASE_KEY.startsWith('eyJ')) {
    authHeaders.Authorization = `Bearer ${SUPABASE_KEY}`;
  }
  const targetUrl = new URL(`${SUPABASE_URL}/rest/v1/${endpoint}`);
  const headers = {
    ...authHeaders,
    ...(options.headers || {})
  };

  return new Promise((resolve, reject) => {
    const req = https.request(
      targetUrl,
      {
        method: options.method || 'GET',
        headers,
        ca: SUPABASE_CA
      },
      (res) => {
        let text = '';
        res.on('data', (chunk) => (text += chunk));
        res.on('end', () => {
          let json = null;
          try {
            json = text ? JSON.parse(text) : null;
          } catch {
            json = null;
          }
          if (res.statusCode < 200 || res.statusCode >= 300) {
            const msg =
              (json && (json.message || json.error)) ||
              `Supabase error (${res.statusCode})`;
            return reject(new Error(msg));
          }
          resolve(json);
        });
      }
    );
    req.on('error', reject);
    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

// Storage Abstraction (Supabase or Local JSON)
const store = {
  async listInquiries() {
    if (USE_SUPABASE) {
      const rows = await supabaseFetch('inquiries?select=*&order=created_at.desc');
      return (rows || []).map(mapRowToInquiry);
    }
    return readDb().inquiries;
  },

  async createInquiry(record) {
    if (USE_SUPABASE) {
      const payload = {
        id: record.id,
        type: record.type,
        name: record.name,
        phone: record.phone,
        email: record.email,
        selection: record.selection,
        domain: record.domain,
        notes: record.notes,
        referral_code: record.referralCode,
        referred_by: record.referredBy,
        deal_amount: record.dealAmount,
        commission_amount: record.commissionAmount,
        status: record.status,
        created_at: record.createdAt
      };
      const rows = await supabaseFetch('inquiries', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(payload)
      });
      return mapRowToInquiry(rows[0]);
    }
    const db = readDb();
    db.inquiries.unshift(record);
    writeDb(db);
    return record;
  },

  async getPartnerStats(code) {
    if (USE_SUPABASE) {
      const partners = await supabaseFetch(
        `inquiries?type=eq.partner&referral_code=eq.${encodeURIComponent(code)}&select=*`
      );
      if (!partners || partners.length === 0) return null;
      const partner = mapRowToInquiry(partners[0]);
      const refRows = await supabaseFetch(
        `inquiries?referred_by=eq.${encodeURIComponent(code)}&select=*&order=created_at.desc`
      );
      const referrals = (refRows || []).map(mapRowToInquiry);
      return { partner, referrals };
    }
    const db = readDb();
    const partner = db.inquiries.find(
      (item) => item.type === 'partner' && item.referralCode === code
    );
    if (!partner) return null;
    const referrals = db.inquiries.filter((item) => item.referredBy === code);
    return { partner, referrals };
  },

  async updateInquiry(id, patch) {
    if (USE_SUPABASE) {
      const existing = await supabaseFetch(`inquiries?id=eq.${encodeURIComponent(id)}&select=*`);
      if (!existing || existing.length === 0) return null;
      const current = mapRowToInquiry(existing[0]);
      const updateBody = {};
      if (patch.status !== undefined) updateBody.status = String(patch.status);
      if (patch.dealAmount !== undefined) {
        const deal = Math.max(0, Number(patch.dealAmount) || 0);
        updateBody.deal_amount = deal;
        updateBody.commission_amount = current.referredBy ? Math.round(deal * 0.25) : 0;
      }
      const rows = await supabaseFetch(`inquiries?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(updateBody)
      });
      return mapRowToInquiry(rows[0]);
    }
    const db = readDb();
    const idx = db.inquiries.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    if (patch.status !== undefined) db.inquiries[idx].status = String(patch.status);
    if (patch.dealAmount !== undefined) {
      const deal = Math.max(0, Number(patch.dealAmount) || 0);
      db.inquiries[idx].dealAmount = deal;
      db.inquiries[idx].commissionAmount = db.inquiries[idx].referredBy
        ? Math.round(deal * 0.25)
        : 0;
    }
    writeDb(db);
    return db.inquiries[idx];
  },

  async deleteInquiry(id) {
    if (USE_SUPABASE) {
      const rows = await supabaseFetch(`inquiries?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Prefer: 'return=representation' }
      });
      return rows && rows.length > 0;
    }
    const db = readDb();
    const next = db.inquiries.filter((i) => i.id !== id);
    if (next.length === db.inquiries.length) return false;
    db.inquiries = next;
    writeDb(db);
    return true;
  }
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function generateId() {
  return 'NX-' + Math.floor(1000 + Math.random() * 9000);
}

function generateReferralCode(name) {
  const clean =
    (name || 'PARTNER')
      .replace(/[^a-zA-Z]/g, '')
      .toUpperCase()
      .slice(0, 6) || 'USER';
  const suffix = crypto.randomInt(10, 99);
  return `NX-${clean}${suffix}`;
}

function isAdminAuthorized(req, urlObj) {
  const headerKey = req.headers['x-admin-key'];
  const queryKey = urlObj.searchParams.get('key');
  return headerKey === ADMIN_KEY || queryKey === ADMIN_KEY;
}

function sendHttpsJson(targetUrl, payload, extraHeaders = {}) {
  const urlObj = new URL(targetUrl);
  const body = JSON.stringify(payload);
  return new Promise((resolve, reject) => {
    const req = https.request(
      urlObj,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'Content-Length': Buffer.byteLength(body),
          ...extraHeaders
        },
        ca: SUPABASE_CA
      },
      (res) => {
        let text = '';
        res.on('data', (chunk) => (text += chunk));
        res.on('end', () => resolve({ status: res.statusCode, body: text }));
      }
    );
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function sendGmailSmtp({ user, pass, to, cc, subject, text }) {
  return new Promise((resolve, reject) => {
    const socket = tls.connect(465, 'smtp.gmail.com', { ca: SUPABASE_CA }, () => {});
    let step = 0;
    let buf = '';

    function sendLine(line) {
      socket.write(line + '\r\n');
    }

    socket.on('data', (chunk) => {
      buf += chunk.toString();
      if (!buf.includes('\r\n')) return;
      const lines = buf.split('\r\n');
      buf = lines.pop();
      for (const line of lines) {
        if (!line || /^\d{3}-/.test(line)) continue;
        const code = parseInt(line.slice(0, 3), 10);
        if (code >= 400) {
          socket.destroy();
          return reject(new Error(`SMTP error: ${line}`));
        }
        if (step === 0 && code === 220) {
          step = 1;
          sendLine('EHLO canli.local');
        } else if (step === 1 && code === 250) {
          step = 2;
          sendLine('AUTH LOGIN');
        } else if (step === 2 && code === 334) {
          step = 3;
          sendLine(Buffer.from(user).toString('base64'));
        } else if (step === 3 && code === 334) {
          step = 4;
          sendLine(Buffer.from(pass.replace(/\s+/g, '')).toString('base64'));
        } else if (step === 4 && code === 235) {
          step = 5;
          sendLine(`MAIL FROM:<${user}>`);
        } else if (step === 5 && code === 250) {
          step = 6;
          sendLine(`RCPT TO:<${to}>`);
        } else if (step === 6 && code === 250) {
          if (cc) {
            step = 7;
            sendLine(`RCPT TO:<${cc}>`);
          } else {
            step = 8;
            sendLine('DATA');
          }
        } else if (step === 7 && code === 250) {
          step = 8;
          sendLine('DATA');
        } else if (step === 8 && code === 354) {
          step = 9;
          const headers = [
            `From: CANLI Website <${user}>`,
            `To: ${to}`,
            cc ? `Cc: ${cc}` : null,
            `Subject: ${subject}`,
            'Content-Type: text/plain; charset=UTF-8',
            '',
            text.replace(/\r?\n\./g, '\r\n..'),
            '.'
          ]
            .filter((l) => l !== null)
            .join('\r\n');
          sendLine(headers);
        } else if (step === 9 && code === 250) {
          step = 10;
          sendLine('QUIT');
          socket.end();
          resolve();
        }
      }
    });

    socket.on('error', reject);
  });
}

async function sendEmailNotification(record) {
  if (!NOTIFY_EMAIL) return;
  const subject = `[CANLI ${record.id}] New ${record.type.toUpperCase()}: ${record.name}`;
  const message = [
    `Reference ID: ${record.id}`,
    `Type: ${record.type}`,
    `Name: ${record.name}`,
    `WhatsApp / Phone: ${record.phone}`,
    `Email: ${record.email}`,
    `Selection: ${record.selection || '—'}`,
    record.domain ? `Domain: ${record.domain}` : '',
    record.referralCode ? `Generated Partner Code: ${record.referralCode}` : '',
    record.referredBy ? `Referred By: ${record.referredBy}` : '',
    record.notes ? `Notes: ${record.notes}` : ''
  ]
    .filter(Boolean)
    .join('\n');

  try {
    if (GMAIL_USER && GMAIL_APP_PASSWORD) {
      await sendGmailSmtp({
        user: GMAIL_USER,
        pass: GMAIL_APP_PASSWORD,
        to: NOTIFY_EMAIL,
        cc: NOTIFY_CC,
        subject,
        text: message
      });
      console.log(`Email sent via Gmail SMTP for ${record.id}`);
    } else if (WEB3FORMS_KEY) {
      const resp = await sendHttpsJson('https://api.web3forms.com/submit', {
        access_key: WEB3FORMS_KEY,
        subject,
        from_name: 'CANLI Website',
        name: record.name,
        email: record.email,
        message
      });
      console.log(`Email sent via Web3Forms for ${record.id}:`, resp.status);
    } else {
      console.log(
        `Email skipped for ${record.id}: set GMAIL_USER + GMAIL_APP_PASSWORD or WEB3FORMS_KEY in .env`
      );
    }
  } catch (err) {
    console.error('Email notification error:', err.message);
  }
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;
  const proto = req.headers['x-forwarded-proto'] || 'http';
  const baseUrl = `${proto}://${req.headers.host || 'localhost:' + PORT}`;

  // Dynamic SEO routes
  if (pathname === '/robots.txt' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end(
      `User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  }

  if (pathname === '/sitemap.xml' && req.method === 'GET') {
    const today = new Date().toISOString().split('T')[0];
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
    return res.end(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/internships.html</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
</urlset>`);
  }

  // API Routes
  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, {
      ok: true,
      service: 'NexaCraft API',
      storage: USE_SUPABASE ? 'supabase' : 'local-json'
    });
  }

  if (pathname === '/api/inquiries' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const email = String(body.email || '').trim();
      const type = ['service', 'internship', 'partner'].includes(body.type)
        ? body.type
        : 'service';
      const selection = String(body.selection || '').trim();
      const domain = String(body.domain || '').trim();
      const notes = String(body.notes || '').trim();
      const referredBy = String(body.referredBy || '').trim().toUpperCase();

      if (!name || !phone || !email) {
        return sendJson(res, 400, { error: 'Name, phone, and email are required.' });
      }

      const record = {
        id: generateId(),
        type,
        name,
        phone,
        email,
        selection,
        domain,
        notes,
        referralCode: type === 'partner' ? generateReferralCode(name) : '',
        referredBy,
        dealAmount: 0,
        commissionAmount: 0,
        status: type === 'partner' ? 'Active' : 'New',
        createdAt: new Date().toISOString()
      };

      const saved = await store.createInquiry(record);
      sendEmailNotification(saved);
      return sendJson(res, 201, { ok: true, inquiry: saved });
    } catch (err) {
      return sendJson(res, 500, { error: err.message || 'Server error' });
    }
  }

  if (pathname === '/api/partner-stats' && req.method === 'GET') {
    const code = (urlObj.searchParams.get('code') || '').trim().toUpperCase();
    if (!code) {
      return sendJson(res, 400, { error: 'Referral code is required.' });
    }
    try {
      const data = await store.getPartnerStats(code);
      if (!data) {
        return sendJson(res, 404, { error: 'Partner code not found.' });
      }
      const totalEarnings = data.referrals.reduce(
        (sum, r) => sum + (Number(r.commissionAmount) || 0),
        0
      );
      return sendJson(res, 200, {
        ok: true,
        partnerName: data.partner.name,
        referralCode: data.partner.referralCode,
        referralCount: data.referrals.length,
        totalEarnings,
        referrals: data.referrals.map((r) => ({
          id: r.id,
          name: r.name,
          type: r.type,
          selection: r.selection,
          status: r.status,
          dealAmount: r.dealAmount,
          commissionAmount: r.commissionAmount,
          createdAt: r.createdAt
        }))
      });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  if (pathname === '/api/inquiries' && req.method === 'GET') {
    if (!isAdminAuthorized(req, urlObj)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    try {
      const inquiries = await store.listInquiries();
      return sendJson(res, 200, { ok: true, inquiries });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  if (pathname.startsWith('/api/inquiries/') && req.method === 'PATCH') {
    if (!isAdminAuthorized(req, urlObj)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    const id = pathname.split('/').pop();
    try {
      const body = await parseBody(req);
      const updated = await store.updateInquiry(id, body);
      if (!updated) return sendJson(res, 404, { error: 'Record not found' });
      return sendJson(res, 200, { ok: true, inquiry: updated });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname.startsWith('/api/inquiries/') && req.method === 'DELETE') {
    if (!isAdminAuthorized(req, urlObj)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    const id = pathname.split('/').pop();
    try {
      const deleted = await store.deleteInquiry(id);
      if (!deleted) return sendJson(res, 404, { error: 'Record not found' });
      return sendJson(res, 200, { ok: true });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  // Static File Serving
  let safePath = pathname === '/' ? '/index.html' : pathname;
  safePath = path.normalize(safePath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(__dirname, safePath);

  if (
    !filePath.startsWith(__dirname) ||
    filePath.includes(`${path.sep}data${path.sep}`) ||
    path.basename(filePath).startsWith('.env')
  ) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.stat(filePath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      res.writeHead(404);
      return res.end('Not Found');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const headers = {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes'
    };

    if (pathname.startsWith('/assets/')) {
      headers['Cache-Control'] = 'public, max-age=604800';
    }

    // Handle HTTP Range requests (206 Partial Content) for MP4/WebM streaming on Safari/Chrome/Cloudflare
    const range = req.headers.range;
    if (range && (ext === '.mp4' || ext === '.webm')) {
      const total = stats.size;
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : total - 1;
      if (isNaN(start) || start >= total || end >= total || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        return res.end();
      }
      const chunkSize = end - start + 1;
      headers['Content-Range'] = `bytes ${start}-${end}/${total}`;
      headers['Content-Length'] = chunkSize;
      res.writeHead(206, headers);
      return fs.createReadStream(filePath, { start, end }).pipe(res);
    }

    if (ext === '.mp4' || ext === '.webm') {
      headers['Content-Length'] = stats.size;
      res.writeHead(200, headers);
      return fs.createReadStream(filePath).pipe(res);
    }

    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(500);
        return res.end('Server Error');
      }
      const compressible = ['.html', '.css', '.js', '.json', '.svg'].includes(ext);
      const acceptEnc = req.headers['accept-encoding'] || '';
      if (compressible && acceptEnc.includes('gzip')) {
        headers['Content-Encoding'] = 'gzip';
        res.writeHead(200, headers);
        return zlib.gzip(content, (zErr, compressed) => {
          res.end(zErr ? content : compressed);
        });
      }

      headers['Content-Length'] = content.length;
      res.writeHead(200, headers);
      res.end(content);
    });
  });
});

if (!USE_SUPABASE) {
  ensureDb();
}

server.listen(PORT, () => {
  console.log(
    `NexaCraft server running at http://localhost:${PORT} (storage: ${
      USE_SUPABASE ? 'Supabase' : 'Local JSON fallback'
    })`
  );
});
