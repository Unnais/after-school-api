require('dotenv').config();
const { MongoClient } = require('mongodb');
const fs = require('fs');

async function run() {
  const client = await MongoClient.connect(process.env.MONGO_URI);
  const db = client.db('afterschool');
  fs.mkdirSync('docs', { recursive: true });
  for (const name of ['lessons', 'orders', 'teachers']) {
    const docs = await db.collection(name).find({}).toArray();
    fs.writeFileSync('docs/' + name + '.json', JSON.stringify(docs, null, 2));
    console.log(name + ': ' + docs.length + ' documents exported');
  }
  await client.close();
}

run().catch(err => console.error('Export failed:', err.message));