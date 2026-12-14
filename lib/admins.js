import mongoose from "mongoose";

const AdminSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
}, { timestamps: true });

export async function listAdminEmails() {
  const uri = process.env.AUTH_MONGODB_URI;
  if (!uri) throw new Error("AUTH_MONGODB_URI is not set");
  if (!global._authMongoose) {
    global._authMongoose = mongoose.createConnection(uri);
  }
  const connection = await global._authMongoose.asPromise();
  const Admin = connection.models.Admin || connection.model("Admin", AdminSchema);
  const rows = await Admin.find().select("email").lean();
  return rows.map((row) => row.email);
}
