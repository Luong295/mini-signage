import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import multer from 'multer';
import mongoose from 'mongoose';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { Server } from 'socket.io';
import { Media, Playlist } from './models.ts';
import { pickPlaylist } from './schedule.ts';

const PORT = Number(process.env.PORT ?? 4000);
const MONGO_URL = process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27017/signage';
const UPLOADS = path.resolve('uploads');
const CLIENT_DIST = path.resolve('../client/dist');
fs.mkdirSync(UPLOADS, { recursive: true });

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOADS));

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS,
    filename: (_req, f, cb) => cb(null, `${Date.now()}-${f.originalname.replace(/[^\w.-]/g, '_')}`),
  }),
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (_req, f, cb) => cb(null, /^(image|video)\//.test(f.mimetype)),
});

const currentPlaylist = async () =>
  pickPlaylist(await Playlist.find().sort('createdAt').populate('items.media'), new Date()) ?? null;

// Tell every screen to refetch. Screens only ever read /api/current.
const pushUpdate = () => io.emit('content-updated');

app.get('/api/media', async (_req, res) => {
  res.json(await Media.find().sort('-createdAt'));
});

app.post('/api/media', upload.single('file'), async (req, res) => {
  if (!req.file) return void res.status(400).json({ error: 'An image or video file is required' });
  const media = await Media.create({
    name: req.file.originalname,
    file: req.file.filename,
    url: `/uploads/${req.file.filename}`,
    kind: req.file.mimetype.startsWith('video/') ? 'video' : 'image',
  });
  res.status(201).json(media);
});

app.delete('/api/media/:id', async (req, res) => {
  const media = await Media.findByIdAndDelete(req.params.id);
  if (!media) return void res.sendStatus(404);
  await Playlist.updateMany({}, { $pull: { items: { media: media._id } } });
  fs.rm(path.join(UPLOADS, media.file), { force: true }, () => {});
  pushUpdate();
  res.sendStatus(204);
});

app.get('/api/playlists', async (_req, res) => {
  res.json(await Playlist.find().sort('createdAt').populate('items.media'));
});

const playlistBody = (b: any) => ({
  name: b.name,
  items: b.items,
  start: b.start || undefined,
  end: b.end || undefined,
});

app.post('/api/playlists', async (req, res) => {
  const p = playlistBody(req.body);
  if (Boolean(p.start) !== Boolean(p.end)) return void res.status(400).json({ error: 'Set both start and end, or neither' });
  const playlist = await Playlist.create(p);
  pushUpdate();
  res.status(201).json(playlist);
});

app.delete('/api/playlists/:id', async (req, res) => {
  if (!(await Playlist.findByIdAndDelete(req.params.id))) return void res.sendStatus(404);
  pushUpdate();
  res.sendStatus(204);
});

app.get('/api/current', async (_req, res) => {
  res.json(await currentPlaylist());
});

// Production: serve the built React app (portal at /, player at /player) from the same port.
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get(/^\/(?!api|uploads|socket\.io).*/, (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
}

const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    return void res.status(400).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
};
app.use(onError);

// Schedules change with the clock, not just with edits: push when the active playlist flips.
let lastActiveId: string | null = null;
setInterval(async () => {
  try {
    const id = (await currentPlaylist())?._id.toString() ?? null;
    if (id !== lastActiveId) {
      lastActiveId = id;
      pushUpdate();
    }
  } catch (err) {
    console.error('schedule tick failed', err);
  }
}, 15_000);

await mongoose.connect(MONGO_URL);
server.listen(PORT, () => console.log(`Signage API on http://localhost:${PORT}`));
