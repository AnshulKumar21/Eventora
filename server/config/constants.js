/**
 * Centralized constants for the Eventora platform.
 * Single source of truth for all enums, statuses, and configuration values.
 */

const USER_ROLES = {
    USER: 'user',
    ADMIN: 'admin',
};

const EVENT_STATUS = {
    DRAFT: 'draft',
    PUBLISHED: 'published',
    REGISTRATION_OPEN: 'registration_open',
    REGISTRATION_CLOSED: 'registration_closed',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    ARCHIVED: 'archived',
};

const EVENT_VISIBILITY = {
    PUBLIC: 'public',
    PRIVATE: 'private',
    INVITE_ONLY: 'invite_only',
};

const EVENT_TYPE = {
    ONLINE: 'online',
    OFFLINE: 'offline',
    HYBRID: 'hybrid',
};

const BOOKING_STATUS = {
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    PAYMENT_PENDING: 'payment_pending',
    CONFIRMED: 'confirmed',
    CANCELLED: 'cancelled',
    WAITLISTED: 'waitlisted',
};

const PAYMENT_STATUS = {
    NOT_REQUIRED: 'not_required',
    PENDING: 'pending',
    PAID: 'paid',
    REFUNDED: 'refunded',
    FAILED: 'failed',
};

const OTP_ACTIONS = {
    ACCOUNT_VERIFICATION: 'account_verification',
    EVENT_BOOKING: 'event_booking',
    PASSWORD_RESET: 'password_reset',
};

const EVENT_CATEGORIES = [
    'Technology',
    'Business',
    'Music',
    'Art',
    'Sports',
    'Education',
    'Health',
    'Food',
    'Travel',
    'Gaming',
    'Science',
    'Community',
    'Networking',
    'Workshop',
    'Hackathon',
    'Conference',
    'Meetup',
    'Webinar',
    'Dance',
    'Party',
    'Other',
];

const CO_HOST_ROLES = {
    OWNER: 'owner',
    CO_HOST: 'co_host',
    VOLUNTEER: 'volunteer',
    MODERATOR: 'moderator',
};

const NOTIFICATION_TYPES = {
    REGISTRATION: 'registration',
    REMINDER: 'reminder',
    PAYMENT_SUCCESS: 'payment_success',
    PAYMENT_FAILURE: 'payment_failure',
    CERTIFICATE_READY: 'certificate_ready',
    ANNOUNCEMENT: 'announcement',
    PASSWORD_RESET: 'password_reset',
    WAITLIST_PROMOTED: 'waitlist_promoted',
    BOOKING_CONFIRMED: 'booking_confirmed',
    BOOKING_CANCELLED: 'booking_cancelled',
    EVENT_UPDATED: 'event_updated',
    NEW_FOLLOWER: 'new_follower',
};

const PLATFORM_FEE_PERCENTAGE = 5; // 5% platform fee on paid events

module.exports = {
    USER_ROLES,
    EVENT_STATUS,
    EVENT_VISIBILITY,
    EVENT_TYPE,
    BOOKING_STATUS,
    PAYMENT_STATUS,
    OTP_ACTIONS,
    EVENT_CATEGORIES,
    CO_HOST_ROLES,
    NOTIFICATION_TYPES,
    PLATFORM_FEE_PERCENTAGE,
};
