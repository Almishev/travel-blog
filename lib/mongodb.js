import { MongoClient } from "mongodb";

const uri = process.env.AUTH_MONGODB_URI;

if (!uri || typeof uri !== "string" || uri.trim() === "") {
  throw new Error("AUTH_MONGODB_URI is not set");
}

const options = {};
let client;
let clientPromise;

if (process.env.NODE_ENV === "development") {
  if (!global._authMongoClientPromise) {
    client = new MongoClient(uri, options);
    global._authMongoClientPromise = client.connect();
  }
  clientPromise = global._authMongoClientPromise;
} else {
  client = new MongoClient(uri, options);
  clientPromise = client.connect();
}

export default clientPromise;
