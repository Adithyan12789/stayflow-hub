import "dotenv/config";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is required for read-only MongoDB inspection.");
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000, readPreference: "secondaryPreferred" });
try {
  await client.connect();
  const database = client.db(process.env.MONGODB_DB_NAME || "stayflow");
  const collections = await database.listCollections({}, { nameOnly: true }).toArray();
  const output = [];
  for (const { name } of collections) {
    const collection = database.collection(name);
    const [count, samples, indexes] = await Promise.all([
      collection.countDocuments(), collection.find({}).limit(1000).toArray(), collection.indexes(),
    ]);
    const fields = [...new Set(samples.flatMap((doc) => Object.keys(doc)))].sort();
    const duplicates: Record<string, number> = {};
    for (const key of ["openId", "email", "id", "providerOrderId", "providerPaymentId"]) {
      if (!fields.includes(key)) continue;
      const grouped = await collection.aggregate([{ $match: { [key]: { $exists: true, $ne: null } }, $group: { _id: `$${key}`, count: { $sum: 1 } } }, { $match: { count: { $gt: 1 } } }, { $count: "count" }]).toArray();
      duplicates[key] = Number(grouped[0]?.count ?? 0);
    }
    output.push({ collection: name, count, sampledDocuments: samples.length, fields, indexes: indexes.map(({ name: indexName, key, unique, sparse }) => ({ name: indexName, key, unique: Boolean(unique), sparse: Boolean(sparse) })), duplicateValueGroups: duplicates });
  }
  console.info(JSON.stringify({ database: process.env.MONGODB_DB_NAME || "stayflow", inspectedAt: new Date().toISOString(), collections: output }, null, 2));
} finally { await client.close(); }
