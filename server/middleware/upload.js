const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    // Only allow 'events' or 'users' folders, default to 'events' if missing or invalid
    let targetFolder = req.query.folder;
    if (targetFolder !== 'events' && targetFolder !== 'users') {
      targetFolder = 'events';
    }
    
    // Prefix with eventora/ to strictly isolate from MedLink or other projects
    const finalFolder = `eventora/${targetFolder}`;

    return {
      folder: finalFolder,
      allowed_formats: ['jpg', 'png', 'jpeg', 'webp', 'gif'],
      // Standard image compression
      transformation: [{ width: 1200, height: 1200, crop: 'limit', quality: 'auto' }]
    };
  },
});

const upload = multer({ storage: storage });

module.exports = upload;
