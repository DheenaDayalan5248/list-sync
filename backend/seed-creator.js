// Seed script to create a creator profile
// Run with: node backend/seed-creator.js

const mongoose = require('mongoose');
const CreatorProfile = require('./models/CreatorProfile');
require('dotenv').config();

const creatorData = {
  name: 'Your Name',
  bio: 'Full-stack developer passionate about building amazing web applications.',
  profileImage: 'https://via.placeholder.com/200',
  github: 'https://github.com/yourusername',
  linkedin: 'https://linkedin.com/in/yourusername',
  instagram: 'https://instagram.com/yourusername',
  portfolio: 'https://yourportfolio.com'
};

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/listsync', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(async () => {
  console.log('MongoDB connected');
  
  let profile = await CreatorProfile.findOne();
  
  if (profile) {
    Object.assign(profile, creatorData);
    await profile.save();
    console.log('Creator profile updated:', profile);
  } else {
    profile = new CreatorProfile(creatorData);
    await profile.save();
    console.log('Creator profile created:', profile);
  }
  
  mongoose.connection.close();
})
.catch(err => {
  console.error('Error:', err);
  mongoose.connection.close();
});

