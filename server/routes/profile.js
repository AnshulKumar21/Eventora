const express = require('express');
const router = express.Router();
const {
    getProfile, getMyProfile, updateProfile,
    followUser, unfollowUser,
    toggleBookmark, getBookmarks,
    getFollowers, getFollowing
} = require('../controllers/profileController');
const { protect } = require('../middleware/auth');
const { validateProfileUpdate } = require('../middleware/validate');

// Protected routes
router.get('/', protect, getMyProfile);
router.put('/', protect, validateProfileUpdate, updateProfile);
router.get('/bookmarks', protect, getBookmarks);
router.post('/bookmark/:eventId', protect, toggleBookmark);
router.post('/:id/follow', protect, followUser);
router.post('/:id/unfollow', protect, unfollowUser);

// Public routes (order matters — put specific paths before :identifier)
router.get('/:id/followers', getFollowers);
router.get('/:id/following', getFollowing);
router.get('/:identifier', getProfile);

module.exports = router;
