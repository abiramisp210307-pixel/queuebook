require('dotenv').config({ path: require('path').join(__dirname, '.env'), quiet: true });
const connectDB = require('./config/db');
const app = require('./app');

async function start() {
  for (const key of ['MONGO_URI', 'JWT_SECRET']) {
    if (!process.env[key]) throw new Error(`${key} is missing. Run "npm run setup" and check backend/.env`);
  }
  await connectDB(process.env.MONGO_URI);
  const port = process.env.PORT || 5050;
  // Express 5 reports "port already in use" to this callback
  app.listen(port, (error) => {
    if (error) {
      console.error(error.code === 'EADDRINUSE'
        ? `Could not start: port ${port} is already used by another program. Close it, or change PORT in backend/.env`
        : `Could not start: ${error.message}`);
      process.exit(1);
    }
    console.log(`QueueBook API running on http://localhost:${port}`);
  });
}

start().catch((err) => {
  console.error('Could not start:', err.message);
  if (/ECONNREFUSED|ENOTFOUND|Server selection|authentication failed/i.test(err.message)) {
    console.error('\nQueueBook could not connect to MongoDB. Do one of these, then start again:');
    console.error('  1. Install and start MongoDB Community Server on this computer, or');
    console.error('  2. Create a free MongoDB Atlas database and paste its connection string');
    console.error('     into MONGO_URI in backend/.env, then run "npm run seed".\n');
  }
  process.exit(1);
});
