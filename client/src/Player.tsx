import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { api, type Playlist } from './api';

export default function Player() {
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [index, setIndex] = useState(0);
  const [online, setOnline] = useState(false);

  useEffect(() => {
    const load = () =>
      api
        .current()
        .then((p) => {
          setPlaylist(p);
          setIndex(0);
        })
        .catch(() => {}); // keep showing the last content if the server is briefly unreachable
    const socket = io();
    socket.on('connect', () => {
      setOnline(true);
      load(); // also covers reconnects after a network drop
    });
    socket.on('disconnect', () => setOnline(false));
    socket.on('content-updated', load);
    return () => {
      socket.disconnect();
    };
  }, []);

  const items = playlist?.items.filter((i) => i.media) ?? [];
  const item = items.length ? items[index % items.length] : undefined;
  const next = () => setIndex((i) => i + 1);

  useEffect(() => {
    if (!item || item.media.kind === 'video') return; // videos advance on end
    const t = setTimeout(next, item.duration * 1000);
    return () => clearTimeout(t);
  }, [item, index]);

  const fullscreen = () => document.documentElement.requestFullscreen?.().catch(() => {});

  return (
    <div className="player" onClick={fullscreen}>
      {!item ? (
        <p className="idle">Nothing scheduled right now</p>
      ) : item.media.kind === 'video' ? (
        // key forces a fresh element so the same video can play twice in a row
        <video key={index} src={item.media.url} autoPlay muted playsInline onEnded={next} onError={next} />
      ) : (
        <img key={index} src={item.media.url} alt="" />
      )}
      {!online && <span className="offline">offline</span>}
    </div>
  );
}
