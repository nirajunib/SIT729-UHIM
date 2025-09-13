// aws-ingestion/storage/index.js
'use strict';

const { MongoClient } = require('mongodb');

const MONGODB_URI = "mongodb+srv://s224311193:geSCQhIe5J2e3epZ@uhim-data.hgvzdfo.mongodb.net/?retryWrites=true&w=majority";
const MONGODB_DB = "uhi_sensors";
const MONGODB_COLLECTION = "readings";

let mongoClient;
let mongoCollection;

async function getMongoCollection() {
  if (mongoCollection) return mongoCollection;

  if (!mongoClient) {
    mongoClient = new MongoClient(MONGODB_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000
    });
    await mongoClient.connect();
  }

  const db = mongoClient.db(MONGODB_DB);
  mongoCollection = db.collection(MONGODB_COLLECTION);

  try {
    await mongoCollection.createIndex({ sensorId: 1, timestamp: -1 });
    await mongoCollection.createIndex({ city: 1, timestamp: -1 });
  } catch (e) {
    console.warn('Index creation warning:', e.message);
  }

  return mongoCollection;
}

exports.handler = async (event) => {
  const collection = await getMongoCollection();
  const inserts = [];

  for (const record of event.Records || []) {
    try {
      const payload = JSON.parse(record.Sns.Message);
      payload.receivedAt = payload.receivedAt || new Date().toISOString();

      const transformed = {
        ...payload,
        temperature: maybeNumber(payload.temperature),
        humidity: maybeNumber(payload.humidity),
        surfaceTemp: maybeNumber(payload.surfaceTemp),
        solarRadiation: maybeNumber(payload.solarRadiation),
        windSpeed: maybeNumber(payload.windSpeed),
        isAnomaly: !!payload.isAnomaly
      };

      inserts.push(transformed);
    } catch (err) {
      console.error('Failed parsing SNS record', err, record);
    }
  }

  if (inserts.length === 0) return { status: 'no_records' };

  try {
    if (inserts.length === 1) {
      const r = await collection.insertOne(inserts[0]);
      return { insertedCount: 1, insertedId: r.insertedId.toString() };
    } else {
      const r = await collection.insertMany(inserts, { ordered: false });
      return { insertedCount: r.insertedCount };
    }
  } catch (err) {
    console.error('MongoDB insert error:', err);
    throw err;
  }
};

function maybeNumber(v) {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : v;
}
