const mongoose = require('mongoose');

// Product photos live in the database so they survive a free host's ephemeral disk and need no
// third-party account. The binary is excluded from normal queries; only the media route reads it.
const mediaSchema = new mongoose.Schema(
  {
    contentType: { type: String, required: true, trim: true, maxlength: 60 },
    byteSize: { type: Number, required: true, min: 1 },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    data: { type: Buffer, required: true, select: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Media', mediaSchema);
