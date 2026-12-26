const mongoose = require('mongoose');

// Small key/value store for the settings the shop edits in the admin panel (delivery rates today).
// Values are plain JSON so a setting can grow without a migration.
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true, maxlength: 60 },
    value: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);
