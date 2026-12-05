const express = require('express');
const controller = require('../controllers/budgetController');

const router = express.Router();
router.route('/:month').get(controller.get).put(controller.save);

module.exports = router;
