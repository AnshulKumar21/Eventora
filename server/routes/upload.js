const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadImage } = require('../controllers/uploadController');

// @route   POST /api/upload
// @desc    Upload an image to Cloudinary and return the URL
// @access  Private (User must be logged in to upload)
router.post('/', protect, upload.single('image'), uploadImage);

module.exports = router;
