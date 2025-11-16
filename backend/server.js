const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const listRoutes = require('./routes/lists');
const creatorRoutes = require('./routes/creator');
const { authenticateSocket } = require('./middleware/auth');
const socketIO = require('./socket');

const app = express();
const server = http.createServer(app);
const io = socketIO.init(server);

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/lists', listRoutes);
app.use('/api/creator', creatorRoutes);

// Socket.io connection handling
io.use(authenticateSocket);

io.on('connection', (socket) => {
  console.log('User connected:', socket.userId);

  // Join list room when user opens a list
  socket.on('join-list', (listId) => {
    socket.join(listId);
    console.log(`User ${socket.userId} joined list ${listId}`);
  });

  // Leave list room
  socket.on('leave-list', (listId) => {
    socket.leave(listId);
    console.log(`User ${socket.userId} left list ${listId}`);
  });

  // Handle item added
  socket.on('item-added', (data) => {
    socket.to(data.listId).emit('item-added', data);
  });

  // Handle item checked
  socket.on('item-checked', (data) => {
    socket.to(data.listId).emit('item-checked', data);
  });

  // Handle item deleted
  socket.on('item-deleted', (data) => {
    socket.to(data.listId).emit('item-deleted', data);
  });

  // Handle list updated
  socket.on('list-updated', (data) => {
    socket.to(data.listId).emit('list-updated', data);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.userId);
  });
});

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/listsync', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected'))
.catch(err => console.error('MongoDB connection error:', err));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});


