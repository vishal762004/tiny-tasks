// Load local .env values when available; production environments can still provide real env vars.
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const todoRoutes = require('./routes/todoRoutes');

const app = express();

// Express middleware is configured before the API routes so every request gets the required setup.
const port = Number(process.env.PORT || 8080);

app.use(cors());
app.use(express.json());

// Simple health endpoint for checking that the API process is running.
app.get('/api', (req, res) => {
  res.json({ message: 'Tiny Tasks API is running.' });
});

// All task endpoints are grouped under /api/todos.
app.use('/api/todos', todoRoutes);

// Final error handler: keep stack traces in server logs, not in API responses.
app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

// Start the API server only after all middleware and routes have been registered.
app.listen(port, () => {
  console.log(`Tiny Tasks API running on http://localhost:${port}`);
});
