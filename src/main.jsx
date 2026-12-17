import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const api = async (path, options = {}) => {
  const headers = new Headers(options.headers || {});
  const sessionToken = localStorage.getItem('netease-session');
  if (sessionToken) headers.set('Authorization', `Bearer ${sessionToken}`);
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || '请求失败');
  return data;
};

function App() {
  const [songs, setSongs] = useState([]);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [qr, setQr] = useState('');
  const [qrKey, setQrKey] = useState('');
  const [loginState, setLoginState] = useState('idle');
  const [sessionToken, setSessionToken] = useState(() => localStorage.getItem('netease-session') || '');
  const [account, setAccount] = useState('');
  const [error, setError] = useState('');
  const audioRef = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    api('/api/songs').then(data => {
      const list = data.result || data.data || [];
      setSongs(list.map(item => item.song || item).filter(item => item.id && (item.al?.picUrl || item.album?.picUrl)));
    }).catch(err => setError(err.message));
    return () => clearInterval(pollRef.current);
  }, []);

  useEffect(() => {
    if (!sessionToken) return;
    api('/api/login/status')
      .then(data => { setAccount(data.data?.profile?.nickname || '已登录'); if (!data.loggedIn) { localStorage.removeItem('netease-session'); setSessionToken(''); } })
      .catch(() => {});
  }, [sessionToken]);

  const current = songs[active];
  const startSong = async (song, index) => {
    setActive(index);
    setError('');
    try {
      const data = await api(`/api/song/url?id=${song.id}`);
      const track = data.data?.[0];
      if (!track?.url) throw new Error('网易云暂未提供这首歌的播放地址');
      if (audioRef.current) {
        audioRef.current.src = track.url;
        await audioRef.current.play();
        setPlaying(true);
      }
    } catch (err) { setPlaying(false); setError(err.message); }
  };

  const openLogin = async () => {
    setLoginOpen(true); setLoginState('loading'); setError('');
    try {
      const keyData = await api('/api/login/qr/key');
      const key = keyData.data?.unikey || keyData.unikey;
      if (!key) throw new Error('网易云未返回二维码密钥');
      setQrKey(key);
      const qrData = await api(`/api/login/qr/create?key=${encodeURIComponent(key)}`);
      setQr(qrData.data?.qrimg || '');
      setLoginState('waiting');
      clearInterval(pollRef.current);
      pollRef.current = setInterval(async () => {
        try {
          const result = await api(`/api/login/qr/check?key=${encodeURIComponent(key)}`);
          if (result.code === 803) {
            clearInterval(pollRef.current);
            if (!result.sessionToken) throw new Error('登录成功但服务器未创建会话');
            localStorage.setItem('netease-session', result.sessionToken);
            setSessionToken(result.sessionToken);
            setLoginState('success');
            setAccount('网易云用户');
          } else if (result.code === 800) {
            clearInterval(pollRef.current); setLoginState('expired');
          }
        } catch {}
      }, 2000);
    } catch (err) { setLoginState('error'); setError(err.message); }
  };

  const closeLogin = () => { clearInterval(pollRef.current); setLoginOpen(false); };
  const logout = () => {
    api('/api/logout', { method: 'POST' }).catch(() => {}); localStorage.removeItem('netease-session'); setSessionToken(''); setAccount('');
    setLoginOpen(false); clearInterval(pollRef.current);
  };

  const move = (step) => {
    if (!songs.length) return;
    const next = (active + step + songs.length) % songs.length;
    startSong(songs[next], next);
  };

  return <main className="app-shell">
    <header className="topbar">
      <button className="info-button" aria-label="项目说明" title="网易云音乐播放器">i</button>
      <div className="account-area">
        {sessionToken ? <><span className="account-name">{account || '网易云已登录'}</span><button className="login-pill" onClick={logout}>退出登录</button></> :
          <button className="login-pill" onClick={openLogin}><span className="clock-icon">◷</span> 登录网易云</button>}
      </div>
    </header>

    <section className="stage" aria-label="歌曲封面">
      {songs.length ? <div className="cover-wall">
        {songs.map((song, index) => {
          const offset = index - active;
          if (Math.abs(offset) > 5) return null;
          const album = song.al || song.album || {};
          return <button key={song.id} className={`cover-card ${offset === 0 ? 'selected' : ''}`}
            style={{ transform: `translate(-50%,-50%) translateX(${offset * 22}vw) translateZ(${Math.abs(offset) * -115}px) rotateY(${offset * -30}deg) scale(${1 - Math.abs(offset) * .105})`, opacity: 1 - Math.abs(offset) * .13, zIndex: 10 - Math.abs(offset), filter: `brightness(${1 - Math.abs(offset) * .13})` }}
            onClick={() => startSong(song, index)} aria-label={`播放 ${song.name}`}>
            <img src={album.picUrl} alt="" />
            <span className="cover-caption"><b>{song.name}</b><small>{song.ar?.map(a => a.name).join(' / ') || song.artists?.map(a => a.name).join(' / ')}</small></span>
          </button>;
        })}
      </div> : <div className="empty-state">{error || '正在获取网易云音乐…'}</div>}
    </section>

    <footer className="player-dock">
      <div className="track-thumb">{current && <img src={(current.al || current.album)?.picUrl} alt="" />}</div>
      <div className="track-meta"><strong>{current?.name || '选择一张封面开始播放'}</strong><span>{current?.ar?.map(a => a.name).join(' / ') || current?.artists?.map(a => a.name).join(' / ') || '网易云音乐'}</span></div>
      <div className="controls">
        <button aria-label="上一首" onClick={() => move(-1)}>◀|</button>
        <button className="play-button" aria-label={playing ? '暂停' : '播放'} onClick={() => {
          if (!audioRef.current) return;
          if (playing) { audioRef.current.pause(); setPlaying(false); }
          else if (audioRef.current.src) audioRef.current.play().then(() => setPlaying(true)).catch(() => {});
          else if (current) startSong(current, active);
        }}>{playing ? 'Ⅱ' : '▶'}</button>
        <button aria-label="下一首" onClick={() => move(1)}>|▶</button>
      </div>
    </footer>
    {error && <div className="error-toast" role="status">{error}</div>}
    <audio ref={audioRef} onEnded={() => move(1)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} />

    {loginOpen && <div className="modal-backdrop" onClick={closeLogin}>
      <section className="login-modal" onClick={event => event.stopPropagation()}>
        <button className="modal-close" onClick={closeLogin} aria-label="关闭">×</button>
        <h2>登录网易云音乐</h2>
        <p>使用网易云音乐 App 扫描二维码登录</p>
        {qr && loginState === 'waiting' && <img className="qr-image" src={qr} alt="网易云音乐登录二维码" />}
        {loginState === 'loading' && <div className="qr-placeholder">正在生成二维码…</div>}
        {loginState === 'success' && <div className="login-message">登录成功</div>}
        {loginState === 'expired' && <div className="login-message">二维码已过期，请重新获取</div>}
        {loginState === 'error' && <div className="login-message">{error || '二维码加载失败'}</div>}
        {loginState === 'waiting' && <div className="scan-hint">等待扫码确认…</div>}
        {(loginState === 'expired' || loginState === 'error') && <button className="retry-button" onClick={openLogin}>重新获取二维码</button>}
        {loginState === 'success' && <button className="retry-button" onClick={closeLogin}>完成</button>}
      </section>
    </div>}
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
