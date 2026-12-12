const env = require('./config/env');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const app = require('./app');

connectDB()
  .then(() => {
    const server = app.listen(env.port, () => {
      console.log(`Eternal API on http://localhost:${env.port}${env.isProd ? ` (production, public URL ${env.publicUrl})` : ''}`);
    });
    // Hosts stop a process with SIGTERM: finish in-flight requests, then close the database.
    const shutdown = (signal) => {
      console.log(`${signal} received, shutting down`);
      server.close(() => mongoose.disconnect().finally(() => process.exit(0)));
      setTimeout(() => process.exit(1), 10000).unref();
    };
    ['SIGTERM', 'SIGINT'].forEach((signal) => process.on(signal, () => shutdown(signal)));
  })
  .catch((e) => {
    console.error('Failed to start:', e.message);
    process.exit(1);
  });
