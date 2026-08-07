const mongoose = require('mongoose');
const { EVENT_STATUS, EVENT_VISIBILITY, EVENT_TYPE, CO_HOST_ROLES } = require('../config/constants');

const eventSchema = new mongoose.Schema({
    // ===== Core Fields (existing, preserved) =====
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    location: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    totalSeats: { type: Number, required: true, min: 1 },
    availableSeats: { type: Number, required: true, min: 0 },
    image: { type: String, default: '' },
    imagePublicId: { type: String, default: '' },
    ticketPrice: { type: Number, required: true, default: 0, min: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // ===== Enhanced Date Fields =====
    // 'date' kept for backward compatibility with existing data
    date: { type: Date, required: true },
    startDate: { type: Date },
    endDate: { type: Date },
    registrationDeadline: { type: Date },

    // ===== New SaaS Fields =====
    banner: { type: String, default: '' },
    tags: [{ type: String, trim: true }],
    customCategory: { type: String, trim: true },

    // Event Type & Visibility
    eventType: {
        type: String,
        enum: Object.values(EVENT_TYPE),
        default: EVENT_TYPE.OFFLINE,
    },
    visibility: {
        type: String,
        enum: Object.values(EVENT_VISIBILITY),
        default: EVENT_VISIBILITY.PUBLIC,
    },
    status: {
        type: String,
        enum: Object.values(EVENT_STATUS),
        default: EVENT_STATUS.PUBLISHED,
    },

    // Venue Details
    venue: {
        name: { type: String, default: '' },
        addressLine1: { type: String, default: '' },
        addressLine2: { type: String, default: '' },
        locality: { type: String, default: '' },
        city: { type: String, default: '' },
        state: { type: String, default: '' },
        zipCode: { type: String, default: '' },
        country: { type: String, default: '' },
        landmark: { type: String, default: '' },
    },
    mapLocation: {
        lat: { type: Number },
        lng: { type: Number },
    },
    onlinePlatformUrl: { type: String, default: '' },

    // Financial
    platformFees: { type: Number, default: 0 },
    hostEarnings: { type: Number, default: 0 },

    // Restrictions & Details
    restrictions: {
        ageLimit: { type: Number, default: 0 },
        requirements: { type: String, default: '' },
        hasCertificates: { type: Boolean, default: false },
        hasFood: { type: Boolean, default: false },
        hasParking: { type: Boolean, default: false },
        dressCode: { type: String, default: '' },
    },

    // Structured Content
    agenda: [{
        time: { type: String },
        title: { type: String },
        description: { type: String },
        speaker: { type: String },
    }],
    faqs: [{
        question: { type: String },
        answer: { type: String },
    }],
    sponsors: [{
        name: { type: String },
        logo: { type: String },
        website: { type: String },
        tier: { type: String, enum: ['title', 'gold', 'silver', 'bronze', 'partner'], default: 'partner' },
    }],

    // Co-Host System
    coHosts: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        role: { type: String, enum: Object.values(CO_HOST_ROLES), default: CO_HOST_ROLES.CO_HOST },
        invitedAt: { type: Date, default: Date.now },
        acceptedAt: { type: Date },
        status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
    }],

    // Waitlist
    waitlist: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        joinedAt: { type: Date, default: Date.now },
    }],

    // Messaging Settings
    messagingSettings: {
        allowMessaging: { type: Boolean, default: true },
        autoReply: { type: Boolean, default: false },
        autoReplyMessage: { type: String, default: '' },
    },

    // AI Settings (Event-Specific Assistant)
    aiSettings: {
        aiRepliesEnabled: { type: Boolean, default: false },
        replyMode: { type: String, enum: ['suggested', 'auto'], default: 'suggested' },
        aiInstructions: { type: String, default: '', maxLength: 1000 },
        knowledgeBuilder: { type: Object, default: {} }
    },

    // Post-Event
    photos: [{ type: String }],
    certificates: [{ type: String }],
    winnerList: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        position: { type: String },
        prize: { type: String },
    }],
    summary: { type: String, default: '' },

    // Analytics
    viewCount: { type: Number, default: 0 },
    bookmarkCount: { type: Number, default: 0 },

    // Ratings
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});

// Virtual: is registration still open
eventSchema.virtual('isRegistrationOpen').get(function () {
    const now = new Date();
    if (this.status === EVENT_STATUS.CANCELLED || this.status === EVENT_STATUS.COMPLETED || this.status === EVENT_STATUS.ARCHIVED) {
        return false;
    }
    if (this.registrationDeadline && now > this.registrationDeadline) {
        return false;
    }
    return this.availableSeats > 0;
});

// Virtual: is sold out
eventSchema.virtual('isSoldOut').get(function () {
    return this.availableSeats <= 0;
});

// Indexes
eventSchema.index({ title: 'text', description: 'text', tags: 'text' });
eventSchema.index({ category: 1, status: 1 });
eventSchema.index({ createdBy: 1 });
eventSchema.index({ date: 1 });
eventSchema.index({ ticketPrice: 1 });
eventSchema.index({ 'venue.city': 1 });

module.exports = mongoose.model('Event', eventSchema);
