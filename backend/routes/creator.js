const express = require('express');
const CreatorProfile = require('../models/CreatorProfile');

const router = express.Router();

// Get creator profile
router.get('/', async (req, res) => {
  try {
    const profile = await CreatorProfile.findOne();
    
    if (!profile) {
      return res.status(404).json({ message: 'Creator profile not found' });
    }

    res.json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create/Update creator profile (for initial setup)
router.post('/', async (req, res) => {
  try {
    let profile = await CreatorProfile.findOne();

    if (profile) {
      Object.assign(profile, req.body);
      await profile.save();
    } else {
      profile = new CreatorProfile(req.body);
      await profile.save();
    }

    res.json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

