import express from 'express';
import axios from 'axios';

const app = express();
const port = Number(process.env.PORT || 8787);
const apiBase = (process.env.NETEASE_API_BASE || 'http://127.0.0.1:3001').replace(/\/$/, '');
const api = axios.create({ baseURL: apiBase, timeout: 15000, withCredentials: true });

app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ ok: true, provider: 'NetEase Cloud Music', apiBaseConfigured: Boolean(process.env.NETEASE_API_BASE) }));

app.get('/api/login/qr/key', async (_req, res) => {
  try { const { data } = await api.get('/login/qr/key', { params: { timestamp: Date.now() } }); res.json(data); }
  catch (error) { res.status(502).json({ message: '无法连接网易云音乐 API 服务', detail: error.message }); }
});

app.get('/api/login/qr/create', async (req, res) => {
  try { const { data } = await api.get('/login/qr/create', { params: { key: req.query.key, qrimg: true, timestamp: Date.now() } }); res.json(data); }
  catch (error) { res.status(502).json({ message: '二维码生成失败', detail: error.message }); }
});

app.get('/api/login/qr/check', async (req, res) => {
  try {
    const response = await api.get('/login/qr/check', { params: { key: req.query.key, timestamp: Date.now() } });
    const cookies = response.headers['set-cookie'] || [];
    res.json({ ...response.data, cookie: cookies.map(v => v.split(';')[0]).join('; ') || response.data.cookie || '' });
  } catch (error) { res.status(502).json({ message: '登录状态检查失败', detail: error.message }); }
});

app.get('/api/login/status', async (req, res) => {
  try {
    const { data } = await api.get('/login/status', { params: { timestamp: Date.now() }, headers: { Cookie: req.get('x-netease-cookie') || '' } });
    res.json(data);
  } catch (error) { res.status(502).json({ message: '登录状态读取失败', detail: error.message }); }
});

app.get('/api/songs', async (_req, res) => {
  try {
    const { data } = await api.get('/personalized/newsong', { params: { limit: 18, timestamp: Date.now() } });
    res.json(data);
  } catch (error) { res.status(502).json({ message: '暂时无法获取网易云歌曲', detail: error.message }); }
});

app.get('/api/song/url', async (req, res) => {
  try {
    const { data } = await api.get('/song/url/v1', { params: { id: req.query.id, level: 'standard', timestamp: Date.now() }, headers: { Cookie: req.get('x-netease-cookie') || '' } });
    res.json(data);
  } catch (error) { res.status(502).json({ message: '歌曲播放地址获取失败', detail: error.message }); }
});

app.listen(port, () => console.log(`Music Player API listening on :${port}`));
