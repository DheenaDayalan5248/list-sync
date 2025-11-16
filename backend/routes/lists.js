const express = require('express');
const List = require('../models/List');
const ListItem = require('../models/ListItem');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const socketIO = require('../socket');

const router = express.Router();

// Get all lists for user
router.get('/', auth, async (req, res) => {
  try {
    const lists = await List.find({
      $or: [
        { createdBy: req.user._id },
        { sharedWith: req.user._id }
      ]
    })
    .populate('createdBy', 'username')
    .populate('sharedWith', 'username')
    .sort({ updatedAt: -1 });

    res.json(lists);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single list with items
router.get('/:id', auth, async (req, res) => {
  try {
    const list = await List.findById(req.params.id)
      .populate('createdBy', 'username')
      .populate('sharedWith', 'username');

    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    // Check if user has access
    const hasAccess = list.createdBy._id.toString() === req.user._id.toString() ||
                      list.sharedWith.some(user => user._id.toString() === req.user._id.toString());

    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const items = await ListItem.find({ listId: list._id })
      .populate('addedBy', 'username')
      .sort({ createdAt: -1 });

    res.json({ list, items });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create new list
router.post('/', auth, async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'List name is required' });
    }

    const list = new List({
      name,
      createdBy: req.user._id,
      sharedWith: []
    });

    list.generateInviteCode();
    await list.save();

    const populatedList = await List.findById(list._id)
      .populate('createdBy', 'username')
      .populate('sharedWith', 'username');

    res.status(201).json(populatedList);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update list
router.put('/:id', auth, async (req, res) => {
  try {
    const list = await List.findById(req.params.id);

    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    if (list.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the creator can update the list' });
    }

    if (req.body.name) {
      list.name = req.body.name;
    }

    await list.save();

    const populatedList = await List.findById(list._id)
      .populate('createdBy', 'username')
      .populate('sharedWith', 'username');

    socketIO.getIO().to(list._id.toString()).emit('list-updated', { list: populatedList });

    res.json(populatedList);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete list
router.delete('/:id', auth, async (req, res) => {
  try {
    const list = await List.findById(req.params.id);

    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    if (list.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the creator can delete the list' });
    }

    await ListItem.deleteMany({ listId: list._id });
    await list.deleteOne();

    res.json({ message: 'List deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Share list via email/username
router.post('/:id/share', auth, async (req, res) => {
  try {
    const { email, username } = req.body;
    const list = await List.findById(req.params.id);

    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    if (list.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the creator can share the list' });
    }

    let user;
    if (email) {
      user = await User.findOne({ email });
    } else if (username) {
      user = await User.findOne({ username });
    }

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (list.sharedWith.includes(user._id)) {
      return res.status(400).json({ message: 'User already has access' });
    }

    list.sharedWith.push(user._id);
    await list.save();

    const populatedList = await List.findById(list._id)
      .populate('createdBy', 'username')
      .populate('sharedWith', 'username');

    res.json(populatedList);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Join list via invite code
router.post('/join/:inviteCode', auth, async (req, res) => {
  try {
    const list = await List.findOne({ inviteCode: req.params.inviteCode });

    if (!list) {
      return res.status(404).json({ message: 'Invalid invite code' });
    }

    if (list.sharedWith.includes(req.user._id)) {
      return res.status(400).json({ message: 'You already have access to this list' });
    }

    list.sharedWith.push(req.user._id);
    await list.save();

    const populatedList = await List.findById(list._id)
      .populate('createdBy', 'username')
      .populate('sharedWith', 'username');

    res.json(populatedList);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get invite code
router.get('/:id/invite-code', auth, async (req, res) => {
  try {
    const list = await List.findById(req.params.id);

    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    const hasAccess = list.createdBy.toString() === req.user._id.toString() ||
                      list.sharedWith.includes(req.user._id);

    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!list.inviteCode) {
      list.generateInviteCode();
      await list.save();
    }

    res.json({ inviteCode: list.inviteCode });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add item to list
router.post('/:id/items', auth, async (req, res) => {
  try {
    const { name } = req.body;
    const list = await List.findById(req.params.id);

    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    const hasAccess = list.createdBy.toString() === req.user._id.toString() ||
                      list.sharedWith.some(id => id.toString() === req.user._id.toString());

    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!name) {
      return res.status(400).json({ message: 'Item name is required' });
    }

    const item = new ListItem({
      name,
      listId: list._id,
      addedBy: req.user._id
    });

    await item.save();

    const populatedItem = await ListItem.findById(item._id)
      .populate('addedBy', 'username');

    socketIO.getIO().to(list._id.toString()).emit('item-added', { item: populatedItem });

    res.status(201).json(populatedItem);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update item (check/uncheck)
router.put('/:id/items/:itemId', auth, async (req, res) => {
  try {
    const list = await List.findById(req.params.id);

    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    const hasAccess = list.createdBy.toString() === req.user._id.toString() ||
                      list.sharedWith.some(id => id.toString() === req.user._id.toString());

    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const item = await ListItem.findById(req.params.itemId);

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    if (req.body.isChecked !== undefined) {
      item.isChecked = req.body.isChecked;
    }

    if (req.body.name) {
      item.name = req.body.name;
    }

    await item.save();

    const populatedItem = await ListItem.findById(item._id)
      .populate('addedBy', 'username');

    socketIO.getIO().to(list._id.toString()).emit('item-checked', { item: populatedItem });

    res.json(populatedItem);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete item
router.delete('/:id/items/:itemId', auth, async (req, res) => {
  try {
    const list = await List.findById(req.params.id);

    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    const hasAccess = list.createdBy.toString() === req.user._id.toString() ||
                      list.sharedWith.some(id => id.toString() === req.user._id.toString());

    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const item = await ListItem.findById(req.params.itemId);

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    await item.deleteOne();

    socketIO.getIO().to(list._id.toString()).emit('item-deleted', { itemId: req.params.itemId });

    res.json({ message: 'Item deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

