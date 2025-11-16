# ListSync - Real-time Collaborative Shopping List & To-Do App

A full-stack MERN application for creating and sharing collaborative lists with real-time updates powered by Socket.io.

## Features

- ✅ Create multiple lists (Groceries, Chores, Party Supplies, etc.)
- ✅ Real-time collaboration with instant updates
- ✅ Share lists via invite links or email/username
- ✅ User authentication with JWT
- ✅ Beautiful, responsive UI with Tailwind CSS
- ✅ Made-By page showcasing creator profile

## Tech Stack

### Backend
- Node.js + Express
- MongoDB with Mongoose
- Socket.io for real-time updates
- JWT for authentication
- bcryptjs for password hashing

### Frontend
- React 18
- React Router DOM
- Tailwind CSS
- Socket.io Client
- Axios for API calls

## Project Structure

```
listsync/
├── backend/
│   ├── models/
│   │   ├── User.js
│   │   ├── List.js
│   │   ├── ListItem.js
│   │   └── CreatorProfile.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── lists.js
│   │   └── creator.js
│   ├── middleware/
│   │   └── auth.js
│   ├── socket.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── utils/
│   │   ├── App.js
│   │   └── index.js
│   ├── public/
│   └── package.json
└── package.json
```

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or MongoDB Atlas)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd "chore list"
   ```

2. **Install backend dependencies**
   ```bash
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd frontend
   npm install
   cd ..
   ```

   Or use the convenience script:
   ```bash
   npm run install-all
   ```

4. **Set up environment variables**

   Create a `.env` file in the root directory:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/listsync
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   CLIENT_URL=http://localhost:3000
   ```

5. **Start MongoDB**
   Make sure MongoDB is running on your system or use MongoDB Atlas connection string.

6. **Run the application**

   To run both backend and frontend concurrently:
   ```bash
   npm run dev
   ```

   Or run them separately:
   ```bash
   # Terminal 1 - Backend
   npm run server

   # Terminal 2 - Frontend
   npm run client
   ```

7. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)

### Lists
- `GET /api/lists` - Get all user's lists (protected)
- `GET /api/lists/:id` - Get single list with items (protected)
- `POST /api/lists` - Create new list (protected)
- `PUT /api/lists/:id` - Update list (protected)
- `DELETE /api/lists/:id` - Delete list (protected)
- `POST /api/lists/:id/share` - Share list via email/username (protected)
- `POST /api/lists/join/:inviteCode` - Join list via invite code (protected)
- `GET /api/lists/:id/invite-code` - Get invite code (protected)

### List Items
- `POST /api/lists/:id/items` - Add item to list (protected)
- `PUT /api/lists/:id/items/:itemId` - Update item (protected)
- `DELETE /api/lists/:id/items/:itemId` - Delete item (protected)

### Creator Profile
- `GET /api/creator` - Get creator profile
- `POST /api/creator` - Create/update creator profile

## Socket.io Events

### Client → Server
- `join-list` - Join a list room
- `leave-list` - Leave a list room

### Server → Client
- `item-added` - New item added to list
- `item-checked` - Item checked/unchecked
- `item-deleted` - Item deleted from list
- `list-updated` - List metadata updated

## Database Collections

### Users
- username, email, password (hashed)
- timestamps

### Lists
- name, createdBy, sharedWith[]
- inviteCode (unique)
- timestamps

### ListItems
- name, isChecked, addedBy, listId
- timestamps

### CreatorProfile
- name, bio, profileImage
- github, linkedin, instagram, portfolio

## Setting Up Creator Profile

To set up the creator profile, you can use the API endpoint or MongoDB directly:

```javascript
// Using API
POST /api/creator
{
  "name": "Your Name",
  "bio": "Your bio",
  "profileImage": "https://example.com/image.jpg",
  "github": "https://github.com/username",
  "linkedin": "https://linkedin.com/in/username",
  "instagram": "https://instagram.com/username",
  "portfolio": "https://yourportfolio.com"
}
```

## Features in Detail

### Real-time Updates
- When a user adds, checks, or deletes an item, all connected users see the update instantly
- Uses Socket.io rooms to broadcast updates only to users viewing the same list

### List Sharing
- Share via email or username (adds user to sharedWith array)
- Generate invite links with unique codes
- Users can join lists via invite code

### Authentication
- JWT tokens stored in localStorage
- Protected routes on both frontend and backend
- Socket.io authentication middleware

## Development

### Scripts
- `npm run dev` - Run both backend and frontend
- `npm run server` - Run backend only
- `npm run client` - Run frontend only
- `npm run install-all` - Install all dependencies

## Production Deployment

1. Set environment variables in production
2. Build frontend: `cd frontend && npm run build`
3. Serve frontend build with a static server or integrate with backend
4. Update CORS settings for production domain
5. Use a secure JWT secret
6. Use MongoDB Atlas or secure MongoDB instance

## License

ISC

## Contributing

Feel free to submit issues and enhancement requests!

