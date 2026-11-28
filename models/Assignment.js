const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  title:   { type: String, required: true },
  course:  { type: String, required: true },
  dueDate: { type: Date, required: true },
  priority:{ type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  status:  { type: String, enum: ['Not Started', 'In Progress', 'Completed'], default: 'Not Started' },
  notes:   String
}, { timestamps: true });

module.exports = mongoose.model('Assignment', assignmentSchema);