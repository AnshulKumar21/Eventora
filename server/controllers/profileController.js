/**
 * Profile Controller — User profile management endpoints.
 */

const profileService = require('../services/profileService');

/**
 * GET /api/profile/:identifier — Get public profile (by ID or username)
 */
exports.getProfile = async (req, res, next) => {
    try {
        const result = await profileService.getProfile(req.params.identifier);
        res.json({ success: true, ...result });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * GET /api/profile — Get own profile (authenticated)
 */
exports.getMyProfile = async (req, res, next) => {
    try {
        // We reuse the existing getProfile method in the service but pass the authenticated user's ID
        const result = await profileService.getProfile(req.user.id);
        res.json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/profile — Update own profile (authenticated)
 */
exports.updateProfile = async (req, res, next) => {
    try {
        const user = await profileService.updateProfile(req.user.id, req.body);
        res.json({ success: true, user });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * POST /api/profile/:id/follow — Follow a user
 */
exports.followUser = async (req, res, next) => {
    try {
        await profileService.followUser(req.user.id, req.params.id);
        res.json({ success: true, message: 'Successfully followed user' });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * POST /api/profile/:id/unfollow — Unfollow a user
 */
exports.unfollowUser = async (req, res, next) => {
    try {
        await profileService.unfollowUser(req.user.id, req.params.id);
        res.json({ success: true, message: 'Successfully unfollowed user' });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * POST /api/profile/bookmark/:eventId — Toggle bookmark
 */
exports.toggleBookmark = async (req, res, next) => {
    try {
        const result = await profileService.toggleBookmark(req.user.id, req.params.eventId);
        res.json({
            success: true,
            message: result.bookmarked ? 'Event bookmarked' : 'Bookmark removed',
            bookmarked: result.bookmarked,
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }
        next(error);
    }
};

/**
 * GET /api/profile/bookmarks — Get bookmarked events
 */
exports.getBookmarks = async (req, res, next) => {
    try {
        const bookmarks = await profileService.getBookmarks(req.user.id);
        res.json({ success: true, bookmarks });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/profile/:id/followers
 */
exports.getFollowers = async (req, res, next) => {
    try {
        const followers = await profileService.getFollowers(req.params.id);
        res.json({ success: true, followers });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/profile/:id/following
 */
exports.getFollowing = async (req, res, next) => {
    try {
        const following = await profileService.getFollowing(req.params.id);
        res.json({ success: true, following });
    } catch (error) {
        next(error);
    }
};
