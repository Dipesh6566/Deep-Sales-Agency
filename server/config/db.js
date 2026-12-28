import mongoose from "mongoose";

/**
 * Connects our Express server to MongoDB using Mongoose.
 * Called once in server.js BEFORE the server starts accepting requests.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    // Exit with code 1 so we don't run a broken server without a database
    process.exit(1);
  }
};

export default connectDB;
