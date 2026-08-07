/**
 * Profile Service — Business logic for user profile operations.
 */

const User = require('../models/User');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const CloudinaryService = require('./cloudinaryService');

/**
 * Get public profile by user ID or username.
 */
const getProfile = async (identifier) => {
    let user;

    // Try finding by ID first, then username
    if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
        user = await User.findById(identifier)
            .select('-password -resetPasswordToken -resetPasswordExpire');
    }

    if (!user) {
        user = await User.findOne({ username: identifier })
            .select('-password -resetPasswordToken -resetPasswordExpire');
    }

    if (!user) {
        throw { statusCode: 404, message: 'User not found' };
    }

    // Get hosted events count and recent hosted events
    const hostedEvents = await Event.find({ createdBy: user._id })
        .select('title image date category status')
        .sort({ createdAt: -1 })
        .limit(6);

    // Get joined events count
    const joinedEventsCount = await Booking.countDocuments({
        userId: user._id,
        status: 'confirmed',
    });

    return {
        user,
        hostedEvents,
        joinedEventsCount,
    };
};

/**
 * Update user profile.
 */
const updateProfile = async (userId, updateData) => {
    // Prevent updating sensitive fields
    const forbiddenFields = ['password', 'role', 'isVerified', 'resetPasswordToken', 'resetPasswordExpire', 'email'];
    forbiddenFields.forEach(field => delete updateData[field]);

    // Check username uniqueness if changing
    if (updateData.username) {
        const existing = await User.findOne({
            username: updateData.username,
            _id: { $ne: userId },
        });
        if (existing) {
            throw { statusCode: 400, message: 'Username is already taken' };
        }
    }

    const userBeforeUpdate = await User.findById(userId);
    if (!userBeforeUpdate) {
        throw { statusCode: 404, message: 'User not found' };
    }

    // Delete old avatar if a new one is provided and differs
    if (updateData.avatarPublicId && updateData.avatarPublicId !== userBeforeUpdate.avatarPublicId) {
        if (userBeforeUpdate.avatarPublicId) {
            await CloudinaryService.deleteByPublicId(userBeforeUpdate.avatarPublicId);
        } else if (userBeforeUpdate.avatar) {
            // Fallback for legacy users
            await CloudinaryService.deleteFileByUrl(userBeforeUpdate.avatar);
        }
    }

    const user = await User.findByIdAndUpdate(userId, updateData, {
        new: true,
        runValidators: true,
    }).select('-password -resetPasswordToken -resetPasswordExpire');

    if (!user) {
        throw { statusCode: 404, message: 'User not found' };
    }

    return user;
};

/**
 * Follow a user.
 */
const followUser = async (userId, targetUserId) => {
    if (userId === targetUserId) {
        throw { statusCode: 400, message: 'You cannot follow yourself' };
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
        throw { statusCode: 404, message: 'User not found' };
    }

    // Check if already following
    if (targetUser.followers.includes(userId)) {
        throw { statusCode: 400, message: 'You are already following this user' };
    }

    // Add to followers/following
    await User.findByIdAndUpdate(targetUserId, { $addToSet: { followers: userId } });
    await User.findByIdAndUpdate(userId, { $addToSet: { following: targetUserId } });

    return true;
};

/**
 * Unfollow a user.
 */
const unfollowUser = async (userId, targetUserId) => {
    await User.findByIdAndUpdate(targetUserId, { $pull: { followers: userId } });
    await User.findByIdAndUpdate(userId, { $pull: { following: targetUserId } });
    return true;
};

/**
 * Toggle bookmark on an event.
 */
const toggleBookmark = async (userId, eventId) => {
    const user = await User.findById(userId);
    if (!user) {
        throw { statusCode: 404, message: 'User not found' };
    }

    const isBookmarked = user.bookmarks.includes(eventId);

    if (isBookmarked) {
        await User.findByIdAndUpdate(userId, { $pull: { bookmarks: eventId } });
        await Event.findByIdAndUpdate(eventId, { $inc: { bookmarkCount: -1 } });
        return { bookmarked: false };
    } else {
        await User.findByIdAndUpdate(userId, { $addToSet: { bookmarks: eventId } });
        await Event.findByIdAndUpdate(eventId, { $inc: { bookmarkCount: 1 } });
        return { bookmarked: true };
    }
};

/**
 * Get user's bookmarked events.
 */
const getBookmarks = async (userId) => {
    const user = await User.findById(userId)
        .populate({
            path: 'bookmarks',
            populate: { path: 'createdBy', select: 'name avatar username' },
        });

    return user.bookmarks || [];
};

/**
 * Get user's followers.
 */
const getFollowers = async (userId) => {
    const user = await User.findById(userId)
        .populate('followers', 'name avatar username bio');
    return user?.followers || [];
};

/**
 * Get user's following.
 */
const getFollowing = async (userId) => {
    const user = await User.findById(userId)
        .populate('following', 'name avatar username bio');
    return user?.following || [];
};

module.exports = {
    getProfile,
    updateProfile,
    followUser,
    unfollowUser,
    toggleBookmark,
    getBookmarks,
    getFollowers,
    getFollowing,
};
