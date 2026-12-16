require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
  next();
});

app.use('/images', express.static(path.join(__dirname, 'images')));

app.use('/images', (req, res) => {
  res.status(404).json({ error: 'Image not found' });
});

let db;

MongoClient.connect(process.env.MONGO_URI)
  .then(client => {
    db = client.db('afterschool');
    app.listen(process.env.PORT || 3000, () => console.log('Server running'));
  })
  .catch(err => console.error('DB connection failed:', err.message));

app.get('/lessons', async (req, res) => {
  const lessons = await db.collection('lessons').find({}).toArray();
  res.json(lessons);
});

app.post('/orders', async (req, res) => {
  const order = req.body;
  const result = await db.collection('orders').insertOne(order);
  res.status(201).json({ message: 'Order saved', id: result.insertedId });
});

app.put('/lessons/:id', async (req, res) => {
  const result = await db.collection('lessons').updateOne(
    { _id: new ObjectId(req.params.id) },
    { $set: req.body }
  );
  res.json({ matched: result.matchedCount, modified: result.modifiedCount });
});

app.get('/enrolment/:lessonid', async (req, res) => {
  const lesson = await db.collection('lessons').findOne({ _id: new ObjectId(req.params.lessonid) });
  if (!lesson) {
    return res.status(404).json({ error: 'Lesson not found' });
  }
  const startingSpaces = 5;
  res.json({ lessonId: lesson._id, topic: lesson.topic, enrolment: startingSpaces - lesson.space });
});

app.get('/search', async (req, res) => {
  const q = (req.query.q || '').toString().trim().toLowerCase();
  const lessons = await db.collection('lessons').find({}).toArray();
  if (!q) { return res.json(lessons); }
  const results = lessons.filter(lesson =>
    lesson.topic.toLowerCase().includes(q) ||
    lesson.location.toLowerCase().includes(q) ||
    String(lesson.price).includes(q) ||
    String(lesson.space).includes(q)
  );
  res.json(results);
});

app.get('/teachers', async (req, res) => {
  const teachers = await db.collection('teachers').find({}).toArray();
  res.json(teachers);
});

app.get('/teachers/:id/lessons', async (req, res) => {
  const teacher = await db.collection('teachers').findOne({ _id: new ObjectId(req.params.id) });
  if (!teacher) {
    return res.status(404).json({ error: 'Teacher not found' });
  }
  const ids = teacher.lessonIds.map(id => new ObjectId(id));
  const lessons = await db.collection('lessons').find({ _id: { $in: ids } }).toArray();
  res.json(lessons);
});