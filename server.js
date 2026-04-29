require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_ID = process.env.ADMIN_ID || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const DATA_DIR = path.join(__dirname, 'data');
const AUTH_SECRET = crypto.createHash('sha256').update(`${ADMIN_ID}:${ADMIN_PASSWORD}:hamkke-auth-secret`).digest('hex');

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

function ensureFile(fileName, fallback = []) {
  const filePath = path.join(DATA_DIR, fileName);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), 'utf8');
  }
  return filePath;
}

function readJson(fileName, fallback = []) {
  const filePath = ensureFile(fileName, fallback);
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw || JSON.stringify(fallback));
}

function writeJson(fileName, data) {
  const filePath = ensureFile(fileName, []);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function createAdminToken() {
  return crypto.createHash('sha256').update(`${ADMIN_ID}:${ADMIN_PASSWORD}:${AUTH_SECRET}`).digest('hex');
}

function requireAdmin(req, res, next) {
  const adminToken = req.headers['x-admin-token'];
  if (!adminToken || adminToken !== createAdminToken()) {
    return res.status(401).json({ message: '관리자 로그인이 필요합니다.' });
  }
  next();
}

function normalizeAdInput(body = {}) {
  return {
    title: String(body.title || '').trim(),
    description: String(body.description || '').trim(),
    url: String(body.url || '').trim(),
    badge: String(body.badge || '').trim() || '광고',
    imageUrl: String(body.imageUrl || '').trim(),
    active: body.active === false || body.active === 'false' ? false : true
  };
}

async function sendContactMail(payload) {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM, CONTACT_TO } = process.env;

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !CONTACT_TO) {
    return { delivered: false, reason: 'SMTP 환경변수가 설정되지 않아 메일 전송은 생략되고 데이터만 저장되었습니다.' };
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: String(SMTP_SECURE).toLowerCase() === 'true',
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });

  const html = `
    <h2>함께가는연대 상담 접수</h2>
    <p><strong>성명:</strong> ${payload.name}</p>
    <p><strong>연락처:</strong> ${payload.phone}</p>
    <p><strong>이메일:</strong> ${payload.email || '-'}</p>
    <p><strong>상담 분야:</strong> ${payload.type}</p>
    <p><strong>상대 업체 / 기관명:</strong> ${payload.company || '-'}</p>
    <p><strong>피해 금액:</strong> ${payload.amount || '-'}</p>
    <p><strong>현재 진행상황:</strong> ${payload.status || '-'}</p>
    <p><strong>피해 내용 요약:</strong><br>${(payload.summary || '').replace(/\n/g, '<br>')}</p>
    <p><strong>원하는 도움:</strong><br>${(payload.request || '').replace(/\n/g, '<br>')}</p>
    <p><strong>접수 시각:</strong> ${payload.createdAt}</p>
  `;

  await transporter.sendMail({
    from: SMTP_FROM || SMTP_USER,
    to: CONTACT_TO,
    subject: `[함께가는연대 상담접수] ${payload.name} / ${payload.type}`,
    html
  });

  return { delivered: true };
}

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'hamkke-site', time: new Date().toISOString() });
});

app.get('/api/site-data', (req, res) => {
  const notices = readJson('notices.json').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const posts = readJson('posts.json').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const ads = readJson('ads.json', []).filter((item) => item.active !== false).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const content = readJson('content.json', {});
  res.json({ notices, posts, ads, content });
});

app.post('/api/contact', async (req, res) => {
  const payload = {
    id: crypto.randomUUID(),
    name: req.body.name?.trim(),
    phone: req.body.phone?.trim(),
    email: req.body.email?.trim(),
    type: req.body.type?.trim(),
    company: req.body.company?.trim(),
    amount: req.body.amount?.trim(),
    status: req.body.status?.trim(),
    summary: req.body.summary?.trim(),
    request: req.body.request?.trim(),
    createdAt: new Date().toISOString()
  };

  if (!payload.name || !payload.phone || !payload.type || !payload.summary) {
    return res.status(400).json({ message: '필수 항목이 비어 있습니다.' });
  }

  const list = readJson('submissions.json');
  list.unshift(payload);
  writeJson('submissions.json', list);

  try {
    const mailResult = await sendContactMail(payload);
    return res.json({
      message: mailResult.delivered
        ? '상담 접수가 완료되었고 메일 전송까지 처리되었습니다.'
        : '상담 접수는 저장되었고, 메일 전송은 아직 설정되지 않았습니다.',
      mail: mailResult
    });
  } catch (error) {
    return res.status(500).json({
      message: '상담 접수는 저장되었지만 메일 전송 중 오류가 발생했습니다.',
      error: error.message
    });
  }
});

app.post('/api/admin/login', (req, res) => {
  const adminId = req.body.adminId?.trim();
  const password = req.body.password?.trim();

  if (adminId === ADMIN_ID && password === ADMIN_PASSWORD) {
    return res.json({
      token: createAdminToken(),
      adminId: ADMIN_ID,
      message: '관리자 로그인에 성공했습니다.'
    });
  }

  return res.status(401).json({ message: '아이디 또는 비밀번호가 올바르지 않습니다.' });
});

app.get('/api/admin/session', requireAdmin, (req, res) => {
  res.json({ ok: true, adminId: ADMIN_ID });
});

app.get('/api/admin/content', requireAdmin, (req, res) => {
  res.json(readJson('content.json', {}));
});

app.put('/api/admin/content', requireAdmin, (req, res) => {
  const current = readJson('content.json', {});
  const next = {
    ...current,
    siteName: String(req.body.siteName || '').trim(),
    slogan: String(req.body.slogan || '').trim(),
    heroTitle: String(req.body.heroTitle || '').trim(),
    heroLead: String(req.body.heroLead || '').trim(),
    aboutText: String(req.body.aboutText || '').trim(),
    servicesText: String(req.body.servicesText || '').trim(),
    processText: String(req.body.processText || '').trim(),
    contactPhone: String(req.body.contactPhone || '').trim(),
    contactEmail: String(req.body.contactEmail || '').trim(),
    donationAccount: String(req.body.donationAccount || '').trim(),
    domainPrimary: String(req.body.domainPrimary || '').trim(),
    domainPrimaryLabel: String(req.body.domainPrimaryLabel || '').trim(),
    domainSecondary: String(req.body.domainSecondary || '').trim(),
    domainSecondaryLabel: String(req.body.domainSecondaryLabel || '').trim()
  };

  if (!next.siteName || !next.heroTitle || !next.contactPhone || !next.contactEmail) {
    return res.status(400).json({ message: '기본 사이트 정보의 필수 항목이 비어 있습니다.' });
  }

  writeJson('content.json', next);
  res.json(next);
});

app.get('/api/admin/notices', requireAdmin, (req, res) => {
  res.json(readJson('notices.json'));
});

app.post('/api/admin/notices', requireAdmin, (req, res) => {
  const notices = readJson('notices.json');
  const item = {
    id: crypto.randomUUID(),
    title: req.body.title?.trim(),
    category: req.body.category?.trim() || '공지',
    body: req.body.body?.trim(),
    createdAt: new Date().toISOString()
  };
  if (!item.title || !item.body) {
    return res.status(400).json({ message: '제목과 내용을 입력하세요.' });
  }
  notices.unshift(item);
  writeJson('notices.json', notices);
  res.json(item);
});

app.put('/api/admin/notices/:id', requireAdmin, (req, res) => {
  const notices = readJson('notices.json');
  const index = notices.findIndex((item) => item.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: '대상을 찾을 수 없습니다.' });
  notices[index] = {
    ...notices[index],
    title: req.body.title?.trim(),
    category: req.body.category?.trim() || '공지',
    body: req.body.body?.trim()
  };
  writeJson('notices.json', notices);
  res.json(notices[index]);
});

app.delete('/api/admin/notices/:id', requireAdmin, (req, res) => {
  const notices = readJson('notices.json');
  const next = notices.filter((item) => item.id !== req.params.id);
  writeJson('notices.json', next);
  res.json({ ok: true });
});

app.get('/api/admin/posts', requireAdmin, (req, res) => {
  res.json(readJson('posts.json'));
});

app.post('/api/admin/posts', requireAdmin, (req, res) => {
  const posts = readJson('posts.json');
  const item = {
    id: crypto.randomUUID(),
    title: req.body.title?.trim(),
    author: req.body.author?.trim() || '운영진',
    body: req.body.body?.trim(),
    createdAt: new Date().toISOString()
  };
  if (!item.title || !item.body) {
    return res.status(400).json({ message: '제목과 내용을 입력하세요.' });
  }
  posts.unshift(item);
  writeJson('posts.json', posts);
  res.json(item);
});

app.put('/api/admin/posts/:id', requireAdmin, (req, res) => {
  const posts = readJson('posts.json');
  const index = posts.findIndex((item) => item.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: '대상을 찾을 수 없습니다.' });
  posts[index] = {
    ...posts[index],
    title: req.body.title?.trim(),
    author: req.body.author?.trim() || '운영진',
    body: req.body.body?.trim()
  };
  writeJson('posts.json', posts);
  res.json(posts[index]);
});

app.delete('/api/admin/posts/:id', requireAdmin, (req, res) => {
  const posts = readJson('posts.json');
  const next = posts.filter((item) => item.id !== req.params.id);
  writeJson('posts.json', next);
  res.json({ ok: true });
});

app.get('/api/admin/ads', requireAdmin, (req, res) => {
  const ads = readJson('ads.json', []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(ads);
});

app.post('/api/admin/ads', requireAdmin, (req, res) => {
  const ads = readJson('ads.json', []);
  const input = normalizeAdInput(req.body);

  if (!input.title || !input.url) {
    return res.status(400).json({ message: '광고 제목과 링크 URL을 입력하세요.' });
  }

  const item = {
    id: crypto.randomUUID(),
    ...input,
    createdAt: new Date().toISOString()
  };

  ads.unshift(item);
  writeJson('ads.json', ads);
  res.json(item);
});

app.put('/api/admin/ads/:id', requireAdmin, (req, res) => {
  const ads = readJson('ads.json', []);
  const index = ads.findIndex((item) => item.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: '대상을 찾을 수 없습니다.' });

  const input = normalizeAdInput(req.body);
  if (!input.title || !input.url) {
    return res.status(400).json({ message: '광고 제목과 링크 URL을 입력하세요.' });
  }

  ads[index] = {
    ...ads[index],
    ...input
  };
  writeJson('ads.json', ads);
  res.json(ads[index]);
});

app.delete('/api/admin/ads/:id', requireAdmin, (req, res) => {
  const ads = readJson('ads.json', []);
  const next = ads.filter((item) => item.id !== req.params.id);
  writeJson('ads.json', next);
  res.json({ ok: true });
});

app.get('/api/admin/submissions', requireAdmin, (req, res) => {
  res.json(readJson('submissions.json'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`함께가는연대 사이트가 http://localhost:${PORT} 에서 실행 중입니다.`);
});
