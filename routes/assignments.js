var express = require('express');
var router = express.Router();
var c = require('../controllers/assignmentController');

router.get('/', c.list);               // Read: list all
router.get('/add', c.addForm);         // Create: show form (must come before /:id routes)
router.post('/', c.create);            // Create: save
router.get('/:id/edit', c.editForm);   // Update: show pre-filled form
router.put('/:id', c.update);          // Update: save
router.delete('/:id', c.remove);       // Delete

module.exports = router;