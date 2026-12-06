require('dotenv').config(); // Load variables from the .env file into process.env
const express = require('express'); // Import Express, the web server framework
const cors = require('cors'); // Import CORS, which lets other websites (our Vue app) call this server
const { MongoClient, ObjectId } = require('mongodb'); // Import the MongoDB connection tool, plus ObjectId to match MongoDB's _id values
const path = require('path'); // Import Node's built-in path tool for building file paths

const app = express(); // Create the Express app (this is our server)
app.use(cors()); // Run CORS on every request so the browser doesn't block our front-end
app.use(express.json()); // Parse JSON request bodies into req.body (needed for POST and PUT)

// Logger middleware: prints every request to the console
app.use((req, res, next) => { // This function runs on every request; next passes control onward
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`); // Print time, method (GET/POST/PUT) and URL
  next(); // Hand the request to the next middleware or route (forgetting this makes requests hang)
}); // End of the logger middleware

// Static file middleware: serves lesson images from the images folder
app.use('/images', express.static(path.join(__dirname, 'images'))); // If /images/<file> matches a real file, send it

// Runs only if no image matched above, so the file doesn't exist
app.use('/images', (req, res) => { // Catches any /images request that express.static could not find
  res.status(404).json({ error: 'Image not found' }); // Reply with a 404 status and a clear error message
}); // End of the image error handler

let db; // Empty variable that will hold our database once connected, so routes can use it

MongoClient.connect(process.env.MONGO_URI) // Connect to Atlas using the connection string from .env (returns a promise)
  .then(client => { // Runs when the connection succeeds
    db = client.db('afterschool'); // Select the "afterschool" database and store it in db
    app.listen(process.env.PORT || 3000, () => console.log('Server running')); // Start listening on Render's port, or 3000 locally
  }) // End of the success handler
  .catch(err => console.error('DB connection failed:', err.message)); // Runs if connecting fails, and prints why

// GET /lessons: returns every lesson as JSON
app.get('/lessons', async (req, res) => { // Handle GET requests to /lessons (async so we can use await)
  const lessons = await db.collection('lessons').find({}).toArray(); // Wait for all lesson documents, as an array
  res.json(lessons); // Send the array back to the client as JSON
}); // End of the GET /lessons route

// POST /orders: saves a new order to the orders collection
app.post('/orders', async (req, res) => { // Handle POST requests to /orders
  const order = req.body; // The order the front-end sent (parsed by express.json)
  const result = await db.collection('orders').insertOne(order); // Save it as a new document
  res.status(201).json({ message: 'Order saved', id: result.insertedId }); // 201 means "created"; send back the new id
}); // End of the POST /orders route

// PUT /lessons/:id: updates any attribute(s) of one lesson
app.put('/lessons/:id', async (req, res) => { // :id is a placeholder for the lesson's _id in the URL
  const result = await db.collection('lessons').updateOne( // Update the first document that matches
    { _id: new ObjectId(req.params.id) }, // Filter: convert the id string from the URL into an ObjectId
    { $set: req.body } // Set whatever fields the client sent (e.g. { "space": 3 })
  ); // End of updateOne
  res.json({ matched: result.matchedCount, modified: result.modifiedCount }); // Report how many documents matched and changed
}); // End of the PUT route

// GET /enrolment/:lessonid: returns how many spaces have been purchased for one lesson
app.get('/enrolment/:lessonid', async (req, res) => { // :lessonid is the lesson's _id from the URL
  const lesson = await db.collection('lessons').findOne({ _id: new ObjectId(req.params.lessonid) }); // Find that one lesson
  if (!lesson) { // If no lesson has that id
    return res.status(404).json({ error: 'Lesson not found' }); // Reply with a clear 404 error
  }
  const startingSpaces = 5; // Every lesson starts with 5 spaces
  res.json({ lessonId: lesson._id, topic: lesson.topic, enrolment: startingSpaces - lesson.space }); // Purchased = starting spaces minus spaces left
}); // End of the enrolment route

// GET /search?q=text: returns lessons where the text appears in subject, location, price or spaces
app.get('/search', async (req, res) => { // Handle GET requests to /search; the text comes in the URL as ?q=...
  const q = (req.query.q || '').toString().trim().toLowerCase(); // Read the search text, make it lowercase
  const lessons = await db.collection('lessons').find({}).toArray(); // Get every lesson
  if (!q) { return res.json(lessons); } // No search text: return all lessons
  const results = lessons.filter(lesson => // Keep only lessons that match
    lesson.topic.toLowerCase().includes(q) || // Subject contains the text
    lesson.location.toLowerCase().includes(q) || // Location contains the text
    String(lesson.price).includes(q) || // Price (a number) turned into text, then checked
    String(lesson.space).includes(q) // Spaces (a number) turned into text, then checked
  ); // End of filter
  res.json(results); // Send the matching lessons back as JSON
}); // End of the search route

// GET /teachers: returns every teacher as JSON
app.get('/teachers', async (req, res) => { // Handle GET requests to /teachers
  const teachers = await db.collection('teachers').find({}).toArray(); // Get all teacher documents as an array
  res.json(teachers); // Send them back as JSON
}); // End of the GET /teachers route

// GET /teachers/:id/lessons: returns all lessons taught by one teacher
app.get('/teachers/:id/lessons', async (req, res) => { // :id is the teacher's _id from the URL
  const teacher = await db.collection('teachers').findOne({ _id: new ObjectId(req.params.id) }); // Find that one teacher
  if (!teacher) { // If no teacher has that id
    return res.status(404).json({ error: 'Teacher not found' }); // Reply with a clear 404 error
  }
  const ids = teacher.lessonIds.map(id => new ObjectId(id)); // Convert each stored text id into an ObjectId
  const lessons = await db.collection('lessons').find({ _id: { $in: ids } }).toArray(); // Find lessons whose _id is in that list
  res.json(lessons); // Send the teacher's lessons back as JSON
}); // End of the teacher lessons route