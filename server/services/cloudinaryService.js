const cloudinary = require('../config/cloudinary');

/**
 * Cloudinary Service for handling dynamic uploads and deletions
 */
class CloudinaryService {
  /**
   * Delete an asset from Cloudinary by its public ID.
   * Useful when a user updates their profile picture or an event is deleted.
   * @param {string} imageUrl The full Cloudinary URL
   */
  static async deleteFileByUrl(imageUrl) {
    try {
      if (!imageUrl || !imageUrl.includes('cloudinary.com')) return;

      // Extract public ID from the URL
      // Example URL: https://res.cloudinary.com/cloud_name/image/upload/v1234567890/eventora/events/banners/xyz123.jpg
      const urlParts = imageUrl.split('/');
      // Remove everything before the folder structure (usually starts after "upload/v[timestamp]/")
      const uploadIndex = urlParts.findIndex(part => part === 'upload');
      if (uploadIndex === -1) return;
      
      // Start capturing from the folder name onwards, skip the version number
      const publicIdWithExtension = urlParts.slice(uploadIndex + 2).join('/');
      // Remove file extension
      const publicId = publicIdWithExtension.substring(0, publicIdWithExtension.lastIndexOf('.'));

      await cloudinary.uploader.destroy(publicId);
      console.log(`Cloudinary asset deleted: ${publicId}`);
    } catch (error) {
      console.error('Error deleting Cloudinary asset:', error);
    }
  }
  /**
   * Delete an asset from Cloudinary directly using its public_id.
   * This is the preferred method for deleting assets.
   * @param {string} publicId The Cloudinary public_id of the asset
   */
  static async deleteByPublicId(publicId) {
    try {
      if (!publicId) return;
      await cloudinary.uploader.destroy(publicId);
      console.log(`Cloudinary asset deleted via publicId: ${publicId}`);
    } catch (error) {
      console.error('Error deleting Cloudinary asset by publicId:', error);
    }
  }
}

module.exports = CloudinaryService;
