import { useEffect, useState, type FormEvent } from 'react';
import { api, type Media, type Playlist } from './api';

export default function Admin() {
  const [media, setMedia] = useState<Media[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // playlist form
  const [name, setName] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [picked, setPicked] = useState<Record<string, number>>({}); // mediaId -> seconds

  const refresh = () =>
    Promise.all([api.media(), api.playlists()])
      .then(([m, p]) => {
        setMedia(m);
        setPlaylists(p);
      })
      .catch((e) => setError(e.message));

  useEffect(() => {
    refresh();
  }, []);

  const run = async (fn: () => Promise<unknown>) => {
    setError('');
    setBusy(true);
    try {
      await fn();
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const onUpload = (files: FileList | null) =>
    files && run(() => Promise.all([...files].map((f) => api.upload(f))));

  const togglePick = (id: string) =>
    setPicked(({ [id]: had, ...rest }) => (had === undefined ? { ...rest, [id]: 10 } : rest));

  const onCreate = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api.createPlaylist({
        name,
        start: start || undefined,
        end: end || undefined,
        items: Object.entries(picked).map(([mediaId, duration]) => ({ media: mediaId, duration })),
      });
      setName('');
      setStart('');
      setEnd('');
      setPicked({});
    });
  };

  return (
    <main className="admin">
      <header>
        <h1>Mini Signage</h1>
        <a href="/player" target="_blank" rel="noreferrer">
          Open player ↗
        </a>
      </header>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      <section>
        <h2>Media library</h2>
        <label className="upload">
          Upload images or videos
          <input type="file" accept="image/*,video/*" multiple disabled={busy} onChange={(e) => onUpload(e.target.files)} />
        </label>
        {media.length === 0 && <p className="muted">No media yet.</p>}
        <ul className="grid">
          {media.map((m) => (
            <li key={m._id} className={m._id in picked ? 'card picked' : 'card'}>
              <button type="button" className="thumb" onClick={() => togglePick(m._id)} aria-pressed={m._id in picked}>
                {m.kind === 'video' ? <video src={m.url} muted /> : <img src={m.url} alt={m.name} />}
              </button>
              <span title={m.name}>{m.name}</span>
              {m._id in picked && m.kind === 'image' && (
                <label>
                  Seconds{' '}
                  <input
                    type="number"
                    min={1}
                    value={picked[m._id]}
                    onChange={(e) => setPicked({ ...picked, [m._id]: Math.max(1, Number(e.target.value)) })}
                  />
                </label>
              )}
              <button type="button" className="link danger" disabled={busy} onClick={() => run(() => api.deleteMedia(m._id))}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>New playlist</h2>
        <p className="muted">Click media above to add it, in click order. Leave times empty for an always-on fallback playlist.</p>
        <form onSubmit={onCreate} className="row">
          <label>
            Name <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Lunch menu" />
          </label>
          <label>
            From <input type="time" value={start} required={!!end} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label>
            To <input type="time" value={end} required={!!start} onChange={(e) => setEnd(e.target.value)} />
          </label>
          <button disabled={busy || Object.keys(picked).length === 0}>Create ({Object.keys(picked).length} items)</button>
        </form>
      </section>

      <section>
        <h2>Playlists</h2>
        {playlists.length === 0 && <p className="muted">No playlists yet.</p>}
        <ul className="list">
          {playlists.map((p) => (
            <li key={p._id}>
              <strong>{p.name}</strong>
              <span className="muted">{p.start && p.end ? `${p.start}–${p.end}` : 'always on (fallback)'}</span>
              <span className="muted">{p.items.map((i) => i.media?.name).join(', ')}</span>
              <button type="button" className="link danger" disabled={busy} onClick={() => run(() => api.deletePlaylist(p._id))}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
