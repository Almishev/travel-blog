import { MongoClient } from "mongodb";

const options = {};

export function getAuthClient() {
  if (global._authMongoClientPromise) return global._authMongoClientPromise;
  const uri = process.env.AUTH_MONGODB_URI;
  if (!uri || typeof uri !== "string" || uri.trim() === "") {
    const rejected = Promise.reject(new Error("AUTH_MONGODB_URI is not set"));
    rejected.catch(() => {});
    global._authMongoClientPromise = rejected;
    return global._authMongoClientPromise;
  }
  global._authMongoClientPromise = new MongoClient(uri, options).connect();
  return global._authMongoClientPromise;
}

const clientPromise = {
  then(resolve, reject) {
    return getAuthClient().then(resolve, reject);
  },
  catch(reject) {
    return getAuthClient().catch(reject);
  },
};

export default clientPromise;
