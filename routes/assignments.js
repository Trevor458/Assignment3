var express = require('express');
var router = express.Router();
var c = require('../controllers/assignmentController');

router.get('/', c.list);
router.get('/add', c.addForm);
router.post('/', c.create);
router.get('/:id/edit', c.editForm);
router.put('/:id', c.update);
router.delete('/:id', c.remove);

module.exports = router;