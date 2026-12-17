import express from 'express';
import Meting from 'music-api';
import QRCode from 'qrcode';

const app = express();
const port = Number(process.env.PORT || 8787);
const qrSessions = new Map();
let neteaseCookie = '';

app.use(express.json());

const parse = value => typeof value === 'string' ? JSON.parse(value) : value;
const client = (cookie = neteaseCookie) => {
  const meting = new Meting('netease');
  if (cookie) meting.cookie(cookie);
  return meting;
};

app.get('/api/health', (_req, res) => res.json({ ok: true, provider: 'NetEase Cloud Music', bundled: true }));

app.get('/api/login/qr/key', async (_req, res) => {
  try {
    const meting = client('');
    const result = parse(await meting.loginQr());
    if (!result.state || !result.qrurl) throw new Error(result.message || '网易云未返回二维码信息');
    const qrimg = await QRCode.toDataURL(result.qrurl, { margin: 1, width: 240 });
    qrSessions.set(result.state, { meting, createdAt: Date.now(), qrimg });
    res.json({ code: 200, data: { unikey: result.state, qrimg } });
  } catch (error) {
    res.status(502).json({ message: '二维码生成失败', detail: error.message });
  }
});

app.get('/api/login/qr/create', (req, res) => {
  const session = qrSessions.get(String(req.query.key || ''));
  if (!session) return res.status(410).json({ message: '二维码已失效，请重新获取' });
  res.json({ code: 200, data: { qrimg: session.qrimg } });
});

app.get('/api/login/qr/check', async (req, res) => {
  const key = String(req.query.key || '');
  const session = qrSessions.get(key);
  if (!session) return res.status(410).json({ message: '二维码已失效，请重新获取' });
  if (Date.now() - session.createdAt > 5 * 60 * 1000) {
    qrSessions.delete(key);
    return res.json({ code: 800, message: '二维码已过期' });
  }
  try {
    const result = parse(await session.meting.loginQrCheck(key));
    if (result.code === 803) {
      if (!result.cookie) throw new Error('网易云登录成功，但没有返回 Cookie');
      neteaseCookie = result.cookie;
      qrSessions.delete(key);
      return res.json({ code: 803, message: '登录成功' });
    }
    res.json({ code: result.code, message: result.message || '' });
  } catch (error) {
    res.status(502).json({ message: '登录状态检查失败', detail: error.message });
  }
});

app.get('/api/login/status', async (_req, res) => {
  if (!neteaseCookie) return res.json({ data: { profile: null }, loggedIn: false });
  try {
    const result = parse(await client()._exec({
      method: 'POST',
      url: 'https://music.163.com/weapi/w/nuser/account/get',
      body: {},
      encode: 'netease_weapi'
    }));
    const profile = result?.profile || result?.account || null;
    res.json({ data: { profile }, loggedIn: true });
  } catch {
    res.json({ data: { profile: { nickname: '网易云用户' } }, loggedIn: true });
  }
});

app.post('/api/logout', (_req, res) => {
  neteaseCookie = '';
  qrSessions.clear();
  res.json({ ok: true });
});

app.get('/api/songs', async (_req, res) => {
  try {
    const result = parse(await client().search('华语流行', { limit: 30, page: 1 }));
    const songs = Array.isArray(result) ? result : (result?.result?.songs || result?.songs || []);
    res.json({ result: songs });
  } catch (error) {
    res.status(502).json({ message: '暂时无法获取网易云歌曲', detail: error.message });
  }
});

app.get('/api/song/url', async (req, res) => {
  try {
    if (!req.query.id) return res.status(400).json({ message: '缺少歌曲 ID' });
    const result = parse(await client().url(String(req.query.id), 320));
    res.json({ data: [{ url: result?.url || '', br: result?.br || 0, size: result?.size || 0 }] });
  } catch (error) {
    res.status(502).json({ message: '歌曲播放地址获取失败', detail: error.message });
  }
});

app.listen(port, () => console.log(`Music Player API listening on :${port}`));
