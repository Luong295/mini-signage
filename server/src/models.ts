import { Schema, model } from 'mongoose';

const hhmm = [/^([01]\d|2[0-3]):[0-5]\d$/, 'must be HH:MM'] as [RegExp, string];

export const Media = model(
  'Media',
  new Schema(
    {
      name: { type: String, required: true },
      url: { type: String, required: true },
      file: { type: String, required: true },
      kind: { type: String, enum: ['image', 'video'], required: true },
    },
    { timestamps: true },
  ),
);

export const Playlist = model(
  'Playlist',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      items: [
        {
          _id: false,
          media: { type: Schema.Types.ObjectId, ref: 'Media', required: true },
          duration: { type: Number, default: 10, min: 1 }, // seconds; videos play to their end
        },
      ],
      start: { type: String, match: hhmm },
      end: { type: String, match: hhmm },
    },
    { timestamps: true },
  ),
);
