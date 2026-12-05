const express = require('express');
const controller = require('../controllers/authController');
const { loadUser, requireAuthentication } = require('../middleware/authentication');

const router = express.Router();

router.post('/register', controller.register);
router.post('/login', controller.login);
router.get('/me', loadUser, controller.currentUser);
router.post('/logout', loadUser, controller.logout);
router.patch('/profile', loadUser, requireAuthentication, controller.updateProfile);

module.exports = router;
