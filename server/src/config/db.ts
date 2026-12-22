import { MongoClient } from 'mongodb';
import 'dotenv/config'
const fallbackUri = `mongodb://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@ac-qjeotlc-shard-00-00.uaam5id.mongodb.net:27017,ac-qjeotlc-shard-00-01.uaam5id.mongodb.net:27017,ac-qjeotlc-shard-00-02.uaam5id.mongodb.net:27017/Mednexa?ssl=true&replicaSet=atlas-3gdpj0-shard-0&authSource=admin`;
const client = new MongoClient(process.env.MONGODB_URI || fallbackUri);

// const client = new MongoClient(`mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@cluster0.uaam5id.mongodb.net/`);


export async function connectToMongoDB() {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
}

export function getDatabase() {
    return client.db();
}

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
    await client.close();
}
