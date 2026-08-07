const mongoose = require('mongoose');
const { USER_ROLES } = require('../config/constants');

const userSchema = new mongoose.Schema({
    // ===== Core Auth Fields (existing, preserved) =====
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(USER_ROLES), default: USER_ROLES.USER },
    isVerified: { type: Boolean, default: false },

    // ===== Profile Fields (new) =====
    username: {
        type: String,
        unique: true,
        sparse: true,
        trim: true,
        lowercase: true,
        minlength: 3,
        maxlength: 30,
        match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'],
    },
    avatar: { type: String, default: '' },
    avatarPublicId: { type: String, default: '' },
    bio: { type: String, default: '', maxlength: 500 },
    location: { type: String, default: '', trim: true },
    interests: [{ type: String, trim: true }],
    skills: [{ type: String, trim: true }],
    website: { type: String, default: '' },
    socialLinks: {
        twitter: { type: String, default: '' },
        linkedin: { type: String, default: '' },
        github: { type: String, default: '' },
        instagram: { type: String, default: '' },
    },

    // ===== Social =====
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // ===== Event References =====
    bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],

    // ===== Security =====
    resetPasswordToken: { type: String },
    resetPasswordExpire: { type: Date },

    // ===== Trust & Verification =====
    trustScore: { type: Number, default: 50, min: 0, max: 100 },
    badges: [{
        name: { type: String },
        icon: { type: String },
        earnedAt: { type: Date, default: Date.now },
    }],
    isOrganizerVerified: { type: Boolean, default: false },
    totalEventsHosted: { type: Number, default: 0 },
    totalEventsJoined: { type: Number, default: 0 },

    // ===== Activity =====
    lastActive: { type: Date, default: Date.now },
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});

// Virtual for follower/following counts
userSchema.virtual('followerCount').get(function () {
    return this.followers ? this.followers.length : 0;
});

userSchema.virtual('followingCount').get(function () {
    return this.following ? this.following.length : 0;
});

// Index for search
userSchema.index({ name: 'text', username: 'text', bio: 'text' });

module.exports = mongoose.model('User', userSchema);
