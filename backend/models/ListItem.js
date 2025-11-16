const mongoose = require('mongoose');

const listItemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  isChecked: {
    type: Boolean,
    default: false
  },
  addedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  listId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'List',
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('ListItem', listItemSchema);

