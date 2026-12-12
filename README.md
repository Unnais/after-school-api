# After School Classes - Back-end API

Express.js + MongoDB (Atlas) REST API for the After School Classes coursework (CST3144).

## Links

- Front-end repo (Vue.js): https://github.com/Unnais/after-school-app
- Front-end live site (GitHub Pages): https://unnais.github.io/after-school-app/
- Back-end repo (this one): https://github.com/Unnais/after-school-api
- Back-end live API (Render): https://m01102301-after-school.onrender.com/lessons

Note: the API is hosted on Render's free tier, so the first request after a period of inactivity can take a while while the server wakes up.

## Routes

| Method | Route | What it does |
| ------ | ----- | ------------ |
| GET | /lessons | Returns all lessons |
| POST | /orders | Saves a new order (name, phone, lessonIDs, spaces) |
| PUT | /lessons/:id | Updates any fields of a lesson (e.g. space) |
| GET | /enrolment/:lessonid | Returns how many spaces are booked for a lesson |
| GET | /search?q= | Full-text style search over subject and location |
| GET | /teachers | Returns all teachers |
| GET | /teachers/:id/lessons | Returns the lessons taught by one teacher |
| GET | /images/... | Serves lesson images (404 if the image is missing) |

A logger middleware prints every request to the console.

## Running locally

1. Run `npm install`.
2. Create a `.env` file containing `MONGO_URI=<your Atlas connection string>`.
3. Run `node server.js` (the server starts on port 3000 unless PORT is set).

## Other files

- `export.js` exports the lessons, orders and teachers collections from Atlas into the `docs` folder.
- `docs/` holds the exported JSON files of the three collections.