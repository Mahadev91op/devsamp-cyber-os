import mongoose from 'mongoose';
import dns from 'dns';

// Fix for Node.js 18+ Windows IPv6 DNS resolution issues with MongoDB Atlas SRV records
if (dns && dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cyber_os';

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    console.log('Connecting to MongoDB Atlas:', MONGODB_URI.split('@')[1] || MONGODB_URI);

    cached.promise = mongoose.connect(MONGODB_URI, opts)
      .then((mongooseInstance) => {
        console.log('MongoDB Atlas connected successfully');
        return mongooseInstance;
      })
      .catch(async (err) => {
        console.warn('MongoDB Atlas connection failed. Attempting offline Local DB fallback...', err.message);
        
        // Offline resilience fallback
        const LOCAL_URI = 'mongodb://127.0.0.1:27017/cyber_os';
        try {
          const localInstance = await mongoose.connect(LOCAL_URI, opts);
          console.log('Local offline MongoDB fallback connected successfully');
          return localInstance;
        } catch (localErr) {
          console.error('Local MongoDB fallback also failed:', localErr.message);
          throw err; // Throw original Atlas error if fallback also fails
        }
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    console.error('Final database connection stage failed:', e.message);
    throw e;
  }

  return cached.conn;
}
