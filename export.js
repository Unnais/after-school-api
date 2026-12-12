require('dotenv').config(); // Load MONGO_URI from the .env file, the same as server.js does
const { MongoClient } = require('mongodb'); // Import the MongoDB connection tool
const fs = require('fs'); // Import Node's built-in file system tool, so we can write files

async function run() { // An async function, so we can use await to wait for the database
  const client = await MongoClient.connect(process.env.MONGO_URI); // Connect to Atlas
  const db = client.db('afterschool'); // Select the "afterschool" database
  fs.mkdirSync('docs', { recursive: true }); // Create a "docs" folder if it doesn't already exist
  for (const name of ['lessons', 'orders', 'teachers']) { // Repeat for each of our three collections
    const docs = await db.collection(name).find({}).toArray(); // Read every document in this collection as an array
    fs.writeFileSync('docs/' + name + '.json', JSON.stringify(docs, null, 2)); // Save it as a nicely indented JSON file
    console.log(name + ': ' + docs.length + ' documents exported'); // Print how many were saved
  }
  await client.close(); // Close the database connection, so the script can finish
}

run().catch(err => console.error('Export failed:', err.message)); // Run it, and print any error