export interface Media {
  _id: string;
  name: string;
  url: string;
  kind: 'image' | 'video';
}

export interface PlaylistItem {
  media: Media;
  duration: number;
}

export interface Playlist {
  _id: string;
  name: string;
  items: PlaylistItem[];
  start?: string;
  end?: string;
}

export interface NewPlaylist {
  name: string;
  items: { media: string; duration: number }[];
  start?: string;
  end?: string;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? `${res.status} ${res.statusText}`);
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  media: () => request<Media[]>('/api/media'),
  upload: (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return request<Media>('/api/media', { method: 'POST', body });
  },
  deleteMedia: (id: string) => request<void>(`/api/media/${id}`, { method: 'DELETE' }),
  playlists: () => request<Playlist[]>('/api/playlists'),
  createPlaylist: (p: NewPlaylist) =>
    request<Playlist>('/api/playlists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
    }),
  deletePlaylist: (id: string) => request<void>(`/api/playlists/${id}`, { method: 'DELETE' }),
  current: () => request<Playlist | null>('/api/current'),
};
