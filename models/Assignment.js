var mongoose = require('mongoose');

var assignmentSchema = new mongoose.Schema({
  title:    { type: String, required: [true, 'Title is required'], trim: true, maxlength: [120, 'Title must be 120 characters or fewer'] },
  course:   { type: String, required: [true, 'Course is required'], trim: true, maxlength: [60, 'Course must be 60 characters or fewer'] },
  dueDate:  { type: Date, required: [true, 'Due date is required'] },
  priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  status:   { type: String, enum: ['Not Started', 'In Progress', 'Completed'], default: 'Not Started' },
  notes:    { type: String, trim: true, maxlength: [500, 'Notes must be 500 characters or fewer'] }
}, { timestamps: true }); // adds createdAt / updatedAt automatically

module.exports = mongoose.model('Assignment', assignmentSchema);
