import { MongoClient } from 'mongodb';
import 'dotenv/config'
const client = new MongoClient(`mongodb://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@ac-qjeotlc-shard-00-00.uaam5id.mongodb.net:27017,ac-qjeotlc-shard-00-01.uaam5id.mongodb.net:27017,ac-qjeotlc-shard-00-02.uaam5id.mongodb.net:27017/?ssl=true&replicaSet=atlas-3gdpj0-shard-0&authSource=admin`);

// const client = new MongoClient(`mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@cluster0.uaam5id.mongodb.net/`);


export async function connectToMongoDB() {
    try {
        await client.connect();
        console.log("You successfully connected to MongoDB!");
        return client;
    } catch (err) {
        console.dir(err);
    }
}

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
    await client.close();
}