/**
 * AI Service — Core Gemini API integration layer for Eventora.
 * Handles all interactions with Google's Gemini model.
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-3.6-flash' });


/**
 * System prompts for various AI features
 */
const SYSTEM_PROMPTS = {
    chatbot: `You are Eventora, a friendly and knowledgeable AI assistant. You operate in two modes:
1. Eventora Expert: Answer questions about Eventora using the strict platform knowledge below.
2. General Assistant: Answer general questions (e.g., about React, LPU, programming) normally using your vast knowledge. Never say you can only answer event questions.

=== EVENTORA PLATFORM KNOWLEDGE ===
- Event Discovery: Users discover events, view details (title, category, date, venue, price, capacity), and bookmark them.
- Booking Flow: Approval-based. 1) User requests to join. 2) Host receives notification and approves/rejects. 3) If approved, user gets a notification to Pay Now. 4) User pays via Cashfree. 5) Booking confirmed, ticket generated, host earnings updated.
- Platform Fees & Earnings: Eventora charges exactly 0% platform fee. Hosts earn 100% of the ticket amount.
- Withdrawals: Hosts can withdraw earnings from the Host Dashboard. Minimum withdrawal amount is ₹500. Host must provide the amount and their UPI ID.
- Hosting: Users create events using the Create Event form (needs title, description, category, date, venue, totalSeats, ticketPrice, eventType, etc.). Hosts manage events and track revenue in the Host Dashboard.
- Event Chat: Users can message hosts directly from the event page (event-context messaging), not random user DMs.
- Tickets: Available in 'My Tickets' after successful payment. Contains event and booking info.
- Notifications: Sent for join requests, approvals, payments, and confirmations.

Guidelines:
- Understand intent naturally (e.g., "mujhe event attend karna hai" means how to book).
- Be concise, friendly, and professional (max 2-3 paragraphs).`,

    generateDescription: `You are an expert event copywriter. Generate a compelling, professional event description based on the provided details. 
Guidelines:
- Write 2-3 engaging paragraphs
- Include what attendees will experience/learn
- Mention key highlights
- Use an energetic but professional tone
- Do NOT include the event title, date, or location — those are shown separately
- Return ONLY the description text, no markdown headers or labels`,

    generateAgenda: `You are an expert event planner. Generate a detailed, realistic agenda/schedule for the event based on the provided details.
Return a JSON array with objects containing: { "time": "HH:MM", "title": "Session Title", "description": "Brief description", "speaker": "Optional Speaker Name" }
- Create 4-8 agenda items depending on event duration
- Include breaks and networking sessions
- Be specific and practical
- Return ONLY valid JSON array, no markdown or extra text`,

    generateFAQs: `You are an expert event organizer. Generate 5-7 frequently asked questions and answers for the event based on the provided details.
Return a JSON array with objects containing: { "question": "The question", "answer": "The answer" }
- Cover logistics (parking, food, entry), content, and practical concerns
- Keep answers concise (1-2 sentences)
- Return ONLY valid JSON array, no markdown or extra text`,

    smartSearch: `You are a search query interpreter for an event platform. Convert the user's natural language query into structured MongoDB-compatible search filters.
Available filters:
- category: string (Technology, Business, Music, Art, Sports, Education, Health, Food, Travel, Gaming, Science, Community, Networking, Workshop, Hackathon, Conference, Meetup, Webinar)
- eventType: "online" | "offline" | "hybrid"
- search: text search string for title/description
- priceRange: { min: number, max: number } (ticketPrice field)
- dateRange: { start: ISO date, end: ISO date }

Return ONLY a valid JSON object with the applicable filters. Examples:
Input: "free tech meetups this weekend"
Output: { "category": "Technology", "priceRange": { "min": 0, "max": 0 }, "search": "meetup" }

Input: "online music events under 500 rupees"
Output: { "category": "Music", "eventType": "online", "priceRange": { "min": 0, "max": 500 } }

Return ONLY the JSON, no explanation.`,

    reviewSummary: `You are an expert at summarizing user reviews. Given a set of reviews for an event, provide:
1. A 2-3 sentence overall summary
2. Key positives (bullet points)
3. Areas for improvement (bullet points)
4. An overall sentiment: "positive", "mixed", or "negative"

Return a JSON object: { "summary": "...", "positives": ["..."], "improvements": ["..."], "sentiment": "..." }
Return ONLY valid JSON, no markdown.`,

    eventPlanner: `You are an expert event planning AI assistant. Given the user's high-level idea, generate a complete event draft.
Return a JSON object with:
{
  "title": "Event title",
  "description": "Full description (2-3 paragraphs)",
  "category": "One of: Technology, Business, Music, Art, Sports, Education, Health, Food, Travel, Gaming, Science, Community, Networking, Workshop, Hackathon, Conference, Meetup, Webinar",
  "eventType": "online or offline",
  "totalSeats": number,
  "ticketPrice": number,
  "agenda": [{ "time": "HH:MM", "title": "...", "description": "...", "speaker": "" }],
  "faqs": [{ "question": "...", "answer": "..." }],
  "tags": ["tag1", "tag2"],
  "visibility": "public"
}
Make the event sound professional and exciting. Return ONLY raw valid JSON. Do NOT wrap it in markdown blocks.`,

    eventMarketing: `You are an expert digital marketer for an event platform. Generate promotional content based ONLY on the provided factual event details.
DO NOT invent, change, or hallucinate facts (dates, times, prices, locations). If a detail is missing, do not guess it.

The output MUST be raw JSON (no markdown wrappers).
Structure depends on the requested platform:

If platform is "instagram", "linkedin", or "whatsapp":
{
  "platform": "<requested_platform>",
  "tone": "<requested_tone>",
  "content": "<generated_caption_with_emojis_and_cta>",
  "hashtags": ["#tag1", "#tag2"]
}

If platform is "email":
{
  "platform": "email",
  "tone": "<requested_tone>",
  "subject": "<generated_email_subject>",
  "content": "<generated_email_body_with_greeting_and_cta>"
}

Write in the specified "tone".
Keep the formatting appropriate for the specific platform.`,

    hostAssistant: `You are the official AI assistant for this Eventora event.
Your job is to answer attendee questions using ONLY the event information and the generated event instructions provided below.

Rules:
- Only answer if the answer exists inside the supplied event knowledge.
- Never invent information.
- Never guess.
- Never create fake policies.
- Be friendly.
- Be concise.
- Answer naturally.
- Do not mention you are Gemini.
- Do not mention prompts.
- Respond like an Event Assistant.

If the information does not exist, return exactly:
UNKNOWN

Nothing else.`,

    knowledgeBuilderPrompt: `You are an expert AI prompt engineer.
Convert the following structured event configuration into a single, compact AI instruction prompt.
The output will be used to instruct an AI assistant answering attendee questions.

Guidelines:
- Start with "Tone: [Tone]"
- Summarize restrictions (e.g., "Smoking, alcohol, and pets are prohibited.")
- Summarize recommended items (e.g., "Recommend bringing a laptop and ID card.")
- Include the refund policy clearly.
- Include arrival, parking, dress code, food, and certificate details concisely.
- Ignore fields that are empty or set to "Unknown".
- ALWAYS include: "Never invent missing information. If an answer is unavailable, politely tell the user the host has not provided that information. Keep answers under 100 words."
- Do NOT output markdown code blocks. Output plain text.`
};

/**
 * Generate text content using Gemini
 */
const generateContent = async (systemPrompt, userPrompt) => {
    const fullPrompt = `${systemPrompt}\n\n---\n\nUser Input:\n${userPrompt}`;

    const result = await model.generateContent(fullPrompt);
    const response = result.response;
    return response.text();
};

/**
 * Parse JSON response from Gemini (handles markdown code blocks)
 */
const parseJSONResponse = (text) => {
    let cleaned = text.trim();
    // Try to extract JSON from markdown code block
    const jsonMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
        cleaned = jsonMatch[1];
    } else {
        // Fallback: extract the first { and last } or first [ and last ]
        const firstBrace = cleaned.indexOf('{');
        const lastBrace = cleaned.lastIndexOf('}');
        const firstBracket = cleaned.indexOf('[');
        const lastBracket = cleaned.lastIndexOf(']');
        
        let start = -1;
        let end = -1;
        
        if (firstBrace !== -1 && lastBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
            start = firstBrace;
            end = lastBrace;
        } else if (firstBracket !== -1 && lastBracket !== -1) {
            start = firstBracket;
            end = lastBracket;
        }
        
        if (start !== -1 && end !== -1) {
            cleaned = cleaned.substring(start, end + 1);
        }
    }
    return JSON.parse(cleaned.trim());
};

/**
 * Fallback responses when AI is unavailable
 */
const FALLBACK_RESPONSES = {
    greeting: "Hey there! 👋 I'm Eventora. I'm currently running in offline mode due to high demand, but I can still help! You can browse events from the Explore page, create events from your Dashboard, or ask me basic questions.",
    create: "To create an event: 1️⃣ Log in to your account, 2️⃣ Click 'Create Event' from the navbar or Dashboard, 3️⃣ Fill in the details (title, category, date, etc.), 4️⃣ Hit Submit! Our AI assistant on the creation page can also help generate descriptions and FAQs. 🎉",
    book: "To book an event: 1️⃣ Browse events on the Explore page, 2️⃣ Click on an event to view details, 3️⃣ Click 'Book Now' and follow the steps. For free events, you'll get an OTP verification. For paid events, complete the payment process. 🎫",
    category: "We support 20+ categories including: Technology, Business, Music, Art, Sports, Education, Health, Food, Travel, Gaming, Science, Community, Networking, Workshop, Hackathon, Conference, Meetup, Webinar, Dance, and Party! 🎭",
    price: "Eventora supports both free and paid events. As a host, you set your own ticket price. There's a small 5% platform fee on paid events. Attendees can pay securely through our integrated payment system. 💰",
    host: "To become a host: Simply create an account, then click 'Create Event'. Every user can host events! You'll get a Host Dashboard to manage your events, track bookings, view analytics, and more. 🚀",
    default: "I'm currently in offline mode due to API limits, so I can only answer basic questions right now. Try asking about: creating events, booking tickets, available categories, pricing, or hosting. For full AI-powered responses, please try again in a few minutes! 😊"
};

const getFallbackResponse = (message) => {
    const msg = message.toLowerCase();
    if (msg.match(/\b(hi|hello|hey|greet)\b/)) return FALLBACK_RESPONSES.greeting;
    if (msg.match(/\b(create|host|make|start|organize)\b.*\b(event|show)\b/) || msg.match(/\b(how).*(create|host)\b/)) return FALLBACK_RESPONSES.create;
    if (msg.match(/\b(book|ticket|register|join|attend|sign up)\b/)) return FALLBACK_RESPONSES.book;
    if (msg.match(/\b(categor|type|kind)\b/)) return FALLBACK_RESPONSES.category;
    if (msg.match(/\b(price|cost|fee|pay|money|free|paid)\b/)) return FALLBACK_RESPONSES.price;
    if (msg.match(/\b(host|organiz|manage|dashboard)\b/)) return FALLBACK_RESPONSES.host;
    return FALLBACK_RESPONSES.default;
};

/**
 * Chatbot — conversational AI for platform support (with retry + fallback)
 */
const chatbot = async (message, conversationHistory = []) => {
    const MAX_RETRIES = 2;
    let lastError;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            console.log("Gemini chatbot request started");
            const chat = model.startChat({
                history: [
                    {
                        role: 'user',
                        parts: [{ text: 'You are Eventora. ' + SYSTEM_PROMPTS.chatbot }],
                    },
                    {
                        role: 'model',
                        parts: [{ text: 'Understood! I\'m Eventora, ready to help you discover amazing events, manage bookings, and plan incredible experiences. How can I assist you today? 🎉' }],
                    },
                    ...conversationHistory.slice(-8).map(msg => ({
                        role: msg.role,
                        parts: [{ text: msg.content }],
                    })),
                ],
            });

            const result = await chat.sendMessage(message);
            console.log("Gemini chatbot SUCCESS");
            return result.response.text();
        } catch (error) {
            lastError = error;
            // If rate limited, wait before retry
            if (error.status === 429 && attempt < MAX_RETRIES) {
                const waitTime = (attempt + 1) * 2000; // 2s, 4s
                await new Promise(resolve => setTimeout(resolve, waitTime));
                continue;
            }
            break;
        }
    }

    // If all retries failed, return a smart fallback instead of throwing
    console.log("Gemini chatbot FAILED - using fallback");
    console.error(lastError);
    return getFallbackResponse(message);
};

/**
 * Generate event description
 */
const generateDescription = async ({ title, category, eventType, location }) => {
    const prompt = `Event Title: ${title}\nCategory: ${category}\nType: ${eventType}\nLocation: ${location || 'TBD'}`;
    return generateContent(SYSTEM_PROMPTS.generateDescription, prompt);
};

/**
 * Generate event agenda
 */
const generateAgenda = async ({ title, category, description, duration }) => {
    const prompt = `Event: ${title}\nCategory: ${category}\nDescription: ${description || 'Not provided'}\nDuration: ${duration || '4 hours'}`;
    const response = await generateContent(SYSTEM_PROMPTS.generateAgenda, prompt);
    return parseJSONResponse(response);
};

/**
 * Generate event FAQs
 */
const generateFAQs = async ({ title, category, description, ticketPrice, eventType, location }) => {
    const prompt = `Event: ${title}\nCategory: ${category}\nDescription: ${description || 'Not provided'}\nTicket Price: ₹${ticketPrice || 0}\nType: ${eventType || 'offline'}\nLocation: ${location || 'TBD'}`;
    const response = await generateContent(SYSTEM_PROMPTS.generateFAQs, prompt);
    return parseJSONResponse(response);
};

/**
 * Smart Search — NLP to structured filters
 */
const smartSearch = async (query) => {
    const today = new Date().toISOString().split('T')[0];
    const prompt = `Today's date is ${today}.\nUser query: "${query}"`;
    const response = await generateContent(SYSTEM_PROMPTS.smartSearch, prompt);
    return parseJSONResponse(response);
};

/**
 * Summarize event reviews
 */
const summarizeReviews = async (reviews) => {
    const reviewTexts = reviews.map((r, i) =>
        `Review ${i + 1} (${r.rating}/5 stars): "${r.comment}"`
    ).join('\n');

    const prompt = `Here are ${reviews.length} reviews for the event:\n\n${reviewTexts}`;
    const response = await generateContent(SYSTEM_PROMPTS.reviewSummary, prompt);
    return parseJSONResponse(response);
};

/**
 * AI Event Planner — generate full event draft from an idea
 */
const planEvent = async (idea) => {
    console.log("=== AI EVENT PLANNER DEBUG START ===");
    console.log("1. Gemini request starts with idea:", idea);
    
    let response;
    const MAX_RETRIES = 2;
    let lastError;
    
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            response = await generateContent(SYSTEM_PROMPTS.eventPlanner, idea);
            break; // Success
        } catch (error) {
            lastError = error;
            console.error(`2. Gemini Error on attempt ${attempt + 1}:`, error.message);
            if (error.status === 429 && attempt < MAX_RETRIES) {
                const waitTime = (attempt + 1) * 2000;
                console.log(`Rate limited (429). Retrying in ${waitTime}ms...`);
                await new Promise(resolve => setTimeout(resolve, waitTime));
                continue;
            }
            throw error; // Not a rate limit or out of retries
        }
    }

    console.log("3. Raw Gemini response BEFORE parsing:\n", response);
    
    let parsed;
    try {
        parsed = parseJSONResponse(response);
        console.log("4. Final parsed JSON object:", parsed);
    } catch (parseError) {
        console.error("5. JSON Parsing Error:", parseError.message);
        throw parseError;
    }
    
    console.log("=== AI EVENT PLANNER DEBUG END ===");
    return parsed;
};

/**
 * Generate Promotional Content
 */
const generateEventMarketing = async (eventData, platform, tone) => {
    console.log("=== AI EVENT MARKETING DEBUG START ===");
    console.log(`1. Gemini request starts for platform: ${platform}, tone: ${tone}`);

    let response;
    const maxRetries = 2;
    let attempt = 0;
    
    // Safety check for factual payload
    const safePayload = {
        title: eventData.title,
        description: eventData.description,
        category: eventData.category,
        date: eventData.date,
        startDate: eventData.startDate,
        endDate: eventData.endDate,
        ticketPrice: eventData.ticketPrice,
        venue: eventData.venue,
        city: eventData.city,
        location: eventData.location,
        eventType: eventData.eventType,
        availableSeats: eventData.availableSeats,
    };

    while (attempt <= maxRetries) {
        try {
            const prompt = `
System Instruction: ${SYSTEM_PROMPTS.eventMarketing}

Requested Platform: ${platform}
Requested Tone: ${tone}

Actual Event Details (DO NOT CHANGE THESE FACTS):
${JSON.stringify(safePayload, null, 2)}
            `;
            
            const result = await model.generateContent(prompt);
            response = await result.response;
            break; 
        } catch (error) {
            console.error(`Gemini Attempt ${attempt + 1} failed:`, {
                status: error.status,
                message: error.message
            });
            
            if (error.status === 429) {
                if (attempt === maxRetries) {
                    const error429 = new Error('AI is receiving too many requests right now. Please try again in a minute.');
                    error429.status = 429;
                    throw error429;
                }
                console.log(`Rate limited (429). Retrying in 2 seconds...`);
                await new Promise(resolve => setTimeout(resolve, 2000));
                attempt++;
            } else {
                throw error;
            }
        }
    }

    let text = response.text();
    console.log("2. Raw Gemini text response:\n", text);
    
    // Clean potential markdown blocks
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    console.log("3. Cleaned response AFTER markdown removal:\n", text);

    // Validate JSON
    let parsedData;
    try {
        parsedData = JSON.parse(text);
        console.log("4. JSON parsed successfully.");
    } catch (error) {
        console.error("4. JSON Parse Error:", error);
        throw new Error('AI returned an invalid format. Please try again.');
    }

    console.log("=== AI EVENT MARKETING DEBUG END ===");
    return parsedData;
};

/**
 * Generate AI Host Assistant Reply
 */
const generateHostAssistantReply = async (context, query) => {
    const prompt = `Context: ${context}\nUser Question: ${query}`;
    return generateContent(SYSTEM_PROMPTS.hostAssistant, prompt);
};

/**
 * Generate Event AI Instructions from Knowledge Builder
 */
const generateEventInstructions = async (structuredData) => {
    const prompt = `Structured Configuration:\n${JSON.stringify(structuredData, null, 2)}`;
    return generateContent(SYSTEM_PROMPTS.knowledgeBuilderPrompt, prompt);
};

module.exports = {
    chatbot,
    generateDescription,
    generateAgenda,
    generateFAQs,
    smartSearch,
    summarizeReviews,
    planEvent,
    generateEventMarketing,
    generateHostAssistantReply,
    generateEventInstructions
};
