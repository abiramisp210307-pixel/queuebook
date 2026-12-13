const mongoose = require('mongoose');

// Opens the MongoDB connection once, when the server starts.
async function connectDB(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log('MongoDB connected');
}

module.exports = connectDB;
