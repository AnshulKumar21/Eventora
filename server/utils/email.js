/**
 * Email utility for Eventora platform.
 * All email templates and sending logic centralized here.
 */

const nodemailer = require('nodemailer');
const dotenv = require('dotenv');

dotenv.config();

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: (process.env.EMAIL_PASS || '').replace(/\s+/g, ''),
    },
});

// ======================== BRAND STYLES ========================
const brandStyles = `
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    max-width: 600px;
    margin: 0 auto;
    background-color: #ffffff;
    border-radius: 12px;
    overflow: hidden;
`;

const headerStyle = `
    background: linear-gradient(135deg, #0f0f0f 0%, #1a1a2e 100%);
    padding: 30px;
    text-align: center;
`;

const logoStyle = `
    color: #ffffff;
    font-size: 28px;
    font-weight: 800;
    letter-spacing: -0.5px;
    margin: 0;
`;

const bodyStyle = `
    padding: 40px 30px;
    color: #333333;
    line-height: 1.6;
`;

const otpBoxStyle = `
    background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
    border: 2px solid #dee2e6;
    border-radius: 12px;
    padding: 20px;
    text-align: center;
    margin: 25px 0;
`;

const otpStyle = `
    font-size: 36px;
    font-weight: 800;
    letter-spacing: 8px;
    color: #0f0f0f;
    margin: 0;
`;

const footerStyle = `
    background: #f8f9fa;
    padding: 20px 30px;
    text-align: center;
    color: #999;
    font-size: 12px;
`;

const btnStyle = `
    display: inline-block;
    background: #0f0f0f;
    color: #ffffff;
    text-decoration: none;
    padding: 14px 32px;
    border-radius: 8px;
    font-weight: 700;
    font-size: 14px;
    margin-top: 10px;
`;

// ======================== EMAIL TEMPLATES ========================

/**
 * Send booking confirmation email (existing, enhanced).
 */
const sendBookingEmail = async (userEmail, userName, eventTitle) => {
    try {
        const mailOptions = {
            from: `"Eventora" <${process.env.EMAIL_USER}>`,
            to: userEmail,
            subject: `✅ Booking Confirmed: ${eventTitle}`,
            html: `
                <div style="${brandStyles}">
                    <div style="${headerStyle}">
                        <h1 style="${logoStyle}">⚡ Eventora</h1>
                    </div>
                    <div style="${bodyStyle}">
                        <h2 style="color: #0f0f0f; margin-top: 0;">Booking Confirmed! 🎉</h2>
                        <p>Hi <strong>${userName}</strong>,</p>
                        <p>Great news! Your booking for <strong>${eventTitle}</strong> has been successfully confirmed.</p>
                        <div style="${otpBoxStyle}">
                            <p style="margin: 0; color: #28a745; font-weight: 700; font-size: 18px;">✅ CONFIRMED</p>
                            <p style="margin: 5px 0 0 0; color: #666; font-size: 14px;">${eventTitle}</p>
                        </div>
                        <p>You can view your booking details anytime from your dashboard.</p>
                        <p style="color: #999; font-size: 13px;">If you didn't make this booking, please contact our support team.</p>
                    </div>
                    <div style="${footerStyle}">
                        <p>© ${new Date().getFullYear()} Eventora. All rights reserved.</p>
                    </div>
                </div>
            `,
        };
        await transporter.sendMail(mailOptions);
        console.log('📧 Booking email sent to', userEmail);
    } catch (error) {
        console.error('❌ Error sending booking email:', error.message);
    }
};

/**
 * Send OTP email (existing, enhanced).
 */
const sendOTPEmail = async (userEmail, otp, type) => {
    try {
        const title = type === 'account_verification'
            ? 'Verify Your Eventora Account'
            : type === 'password_reset'
                ? 'Reset Your Password'
                : 'Eventora Booking Verification';

        const msg = type === 'account_verification'
            ? 'Use the code below to verify your email and activate your account.'
            : type === 'password_reset'
                ? 'Use the code below to reset your password. This code expires in 4 minutes.'
                : 'Use the code below to verify and confirm your event booking.';

        const emoji = type === 'account_verification' ? '📧' : type === 'password_reset' ? '🔐' : '🎫';

        const mailOptions = {
            from: `"Eventora" <${process.env.EMAIL_USER}>`,
            to: userEmail,
            subject: `${emoji} ${title}`,
            html: `
                <div style="${brandStyles}">
                    <div style="${headerStyle}">
                        <h1 style="${logoStyle}">⚡ Eventora</h1>
                    </div>
                    <div style="${bodyStyle}">
                        <h2 style="color: #0f0f0f; margin-top: 0;">${title}</h2>
                        <p>${msg}</p>
                        <div style="${otpBoxStyle}">
                            <p style="margin: 0 0 8px 0; color: #666; font-size: 13px; text-transform: uppercase; letter-spacing: 2px;">Your verification code</p>
                            <p style="${otpStyle}">${otp}</p>
                        </div>
                        <p style="color: #dc3545; font-size: 13px; font-weight: 600;">⏱ This code expires in 4 minutes.</p>
                        <p style="color: #999; font-size: 13px;">If you didn't request this, please ignore this email. Your account is safe.</p>
                    </div>
                    <div style="${footerStyle}">
                        <p>© ${new Date().getFullYear()} Eventora. All rights reserved.</p>
                        <p>This is an automated email. Please do not reply.</p>
                    </div>
                </div>
            `,
        };
        await transporter.sendMail(mailOptions);
        console.log(`📧 OTP sent to ${userEmail} for ${type}`);
        return true;
    } catch (error) {
        console.error('❌ Error sending OTP email:', error.message);
        return false;
    }
};

/**
 * Send password reset email (new).
 */
const sendPasswordResetEmail = async (userEmail, otp) => {
    return sendOTPEmail(userEmail, otp, 'password_reset');
};

/**
 * Send welcome email (new).
 */
const sendWelcomeEmail = async (userEmail, userName) => {
    try {
        const mailOptions = {
            from: `"Eventora" <${process.env.EMAIL_USER}>`,
            to: userEmail,
            subject: `🎉 Welcome to Eventora, ${userName}!`,
            html: `
                <div style="${brandStyles}">
                    <div style="${headerStyle}">
                        <h1 style="${logoStyle}">⚡ Eventora</h1>
                    </div>
                    <div style="${bodyStyle}">
                        <h2 style="color: #0f0f0f; margin-top: 0;">Welcome to Eventora! 🚀</h2>
                        <p>Hi <strong>${userName}</strong>,</p>
                        <p>Your account has been verified successfully. You're now part of the Eventora community!</p>
                        <p>Here's what you can do:</p>
                        <ul style="padding-left: 20px; color: #555;">
                            <li>🔍 Discover trending events in your area</li>
                            <li>🎫 Book tickets with AI-powered recommendations</li>
                            <li>🎤 Host your own events and reach thousands</li>
                            <li>🤖 Use our AI tools to plan perfect events</li>
                        </ul>
                        <p style="color: #999; font-size: 13px; margin-top: 20px;">Need help? Our AI chatbot is available 24/7.</p>
                    </div>
                    <div style="${footerStyle}">
                        <p>© ${new Date().getFullYear()} Eventora. All rights reserved.</p>
                    </div>
                </div>
            `,
        };
        await transporter.sendMail(mailOptions);
        console.log(`📧 Welcome email sent to ${userEmail}`);
    } catch (error) {
        console.error('❌ Error sending welcome email:', error.message);
    }
};

/**
 * Send event reminder email (new).
 */
const sendReminderEmail = async (userEmail, userName, eventTitle, eventDate) => {
    try {
        const mailOptions = {
            from: `"Eventora" <${process.env.EMAIL_USER}>`,
            to: userEmail,
            subject: `⏰ Reminder: ${eventTitle} is coming up!`,
            html: `
                <div style="${brandStyles}">
                    <div style="${headerStyle}">
                        <h1 style="${logoStyle}">⚡ Eventora</h1>
                    </div>
                    <div style="${bodyStyle}">
                        <h2 style="color: #0f0f0f; margin-top: 0;">Event Reminder ⏰</h2>
                        <p>Hi <strong>${userName}</strong>,</p>
                        <p>Just a friendly reminder that <strong>${eventTitle}</strong> is happening soon!</p>
                        <div style="${otpBoxStyle}">
                            <p style="margin: 0; color: #0f0f0f; font-weight: 700; font-size: 16px;">📅 ${new Date(eventDate).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                        </div>
                        <p>Make sure you're all set and ready to attend!</p>
                    </div>
                    <div style="${footerStyle}">
                        <p>© ${new Date().getFullYear()} Eventora. All rights reserved.</p>
                    </div>
                </div>
            `,
        };
        await transporter.sendMail(mailOptions);
        console.log(`📧 Reminder email sent to ${userEmail}`);
    } catch (error) {
        console.error('❌ Error sending reminder email:', error.message);
    }
};

module.exports = {
    sendBookingEmail,
    sendOTPEmail,
    sendPasswordResetEmail,
    sendWelcomeEmail,
    sendReminderEmail,
};
