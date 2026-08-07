import React, { useState } from 'react';
import { Sparkles, Plus, X, Loader2, Check } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../utils/axios';

const DEFAULT_RESTRICTIONS = [
    'Smoking', 'Alcohol', 'Pets', 'Weapons', 'Firearms',
    'Outside Food', 'Photography', 'Videography', 'Drones',
    'Large Bags', 'Sharp Objects', 'Children Not Allowed', '18+'
];

const DEFAULT_RECOMMENDED_ITEMS = [
    'Laptop', 'Notebook', 'Pen', 'ID Card', 'Water Bottle',
    'Charged Phone', 'Headphones', 'Power Bank', 'Business Cards'
];

export default function AIKnowledgeBuilder({ knowledgeBuilder, setKnowledgeBuilder, aiInstructions, setAiInstructions }) {
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedDraft, setGeneratedDraft] = useState('');
    const [showPreview, setShowPreview] = useState(false);
    
    // Default values if undefined
    const kb = {
        tone: knowledgeBuilder?.tone || '',
        arrival: knowledgeBuilder?.arrival || '',
        arrivalCustom: knowledgeBuilder?.arrivalCustom || '',
        parking: knowledgeBuilder?.parking || '',
        parkingNotes: knowledgeBuilder?.parkingNotes || '',
        restrictions: knowledgeBuilder?.restrictions || [],
        recommendedItems: knowledgeBuilder?.recommendedItems || [],
        refund: knowledgeBuilder?.refund || '',
        refundCustom: knowledgeBuilder?.refundCustom || '',
        dressCode: knowledgeBuilder?.dressCode || '',
        dressCodeCustom: knowledgeBuilder?.dressCodeCustom || '',
        food: knowledgeBuilder?.food || '',
        foodCustom: knowledgeBuilder?.foodCustom || '',
        certificate: knowledgeBuilder?.certificate || '',
        certificateCustom: knowledgeBuilder?.certificateCustom || '',
        contactVisibility: knowledgeBuilder?.contactVisibility || '',
        faqs: knowledgeBuilder?.faqs || [],
        notes: knowledgeBuilder?.notes || ''
    };

    const handleChange = (field, value) => {
        setKnowledgeBuilder(prev => ({ ...prev, [field]: value }));
    };

    const handleTagToggle = (field, tag) => {
        const currentList = kb[field];
        if (currentList.includes(tag)) {
            handleChange(field, currentList.filter(t => t !== tag));
        } else {
            handleChange(field, [...currentList, tag]);
        }
    };

    const handleAddCustomTag = (field, e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const tag = e.target.value.trim();
            if (tag && !kb[field].includes(tag)) {
                handleChange(field, [...kb[field], tag]);
                e.target.value = '';
            }
        }
    };

    const addFaq = () => {
        handleChange('faqs', [...kb.faqs, { question: '', answer: '' }]);
    };

    const updateFaq = (index, field, value) => {
        const newFaqs = [...kb.faqs];
        newFaqs[index][field] = value;
        handleChange('faqs', newFaqs);
    };

    const removeFaq = (index) => {
        const newFaqs = kb.faqs.filter((_, i) => i !== index);
        handleChange('faqs', newFaqs);
    };

    const generateInstructions = async () => {
        setIsGenerating(true);
        try {
            // Clean up payload by resolving custom fields
            const payload = {
                tone: kb.tone,
                arrival: kb.arrival === 'Custom' ? kb.arrivalCustom : kb.arrival,
                parking: kb.parking,
                parkingNotes: kb.parkingNotes,
                restrictions: kb.restrictions,
                recommendedItems: kb.recommendedItems,
                refund: kb.refund === 'Custom' ? kb.refundCustom : kb.refund,
                dressCode: kb.dressCode === 'Custom' ? kb.dressCodeCustom : kb.dressCode,
                food: kb.food === 'Custom' ? kb.foodCustom : kb.food,
                certificate: kb.certificate === 'Custom' ? kb.certificateCustom : kb.certificate,
                contactVisibility: kb.contactVisibility,
                faqs: kb.faqs.filter(faq => faq.question.trim() && faq.answer.trim()),
                notes: kb.notes
            };

            const response = await api.post('/ai/generate-event-instructions', payload);
            setGeneratedDraft(response.data.instructions);
            setShowPreview(true);
        } catch (error) {
            console.error(error);
            toast.error('Unable to generate AI instructions.');
        } finally {
            setIsGenerating(false);
        }
    };

    const acceptDraft = () => {
        setAiInstructions(generatedDraft);
        setShowPreview(false);
        toast.success('AI instructions saved!');
    };

    const copyDraft = () => {
        navigator.clipboard.writeText(generatedDraft);
        toast.success('Copied to clipboard!');
    };

    return (
        <div className="space-y-6 mt-4 p-5 border border-brand-200 rounded-xl bg-white shadow-sm">
            <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-5 w-5 text-brand-500" />
                <h3 className="text-lg font-semibold text-gray-900">AI Knowledge Builder</h3>
            </div>
            <p className="text-sm text-gray-500 mb-6">
                Fill out these details so the AI Assistant knows exactly how to answer attendee questions. 
                You don't need to write long prompts manually anymore!
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Tone */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Communication Tone</label>
                    <select 
                        value={kb.tone} 
                        onChange={(e) => handleChange('tone', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                    >
                        <option value="">Select Tone...</option>
                        <option value="Professional">Professional</option>
                        <option value="Friendly">Friendly</option>
                        <option value="Formal">Formal</option>
                        <option value="Casual">Casual</option>
                        <option value="Enthusiastic">Enthusiastic</option>
                        <option value="Funny">Funny</option>
                    </select>
                </div>

                {/* Arrival */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Arrival Recommendation</label>
                    <select 
                        value={kb.arrival} 
                        onChange={(e) => handleChange('arrival', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none mb-2"
                    >
                        <option value="">Select Arrival...</option>
                        <option value="Arrive 15 minutes early">Arrive 15 minutes early</option>
                        <option value="Arrive 30 minutes early">Arrive 30 minutes early</option>
                        <option value="Arrive exactly on time">Arrive exactly on time</option>
                        <option value="Custom">Custom</option>
                    </select>
                    {kb.arrival === 'Custom' && (
                        <input
                            type="text"
                            placeholder="e.g. Gates close 5 mins prior"
                            value={kb.arrivalCustom}
                            onChange={(e) => handleChange('arrivalCustom', e.target.value)}
                            className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm"
                        />
                    )}
                </div>

                {/* Parking */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Parking</label>
                    <select 
                        value={kb.parking} 
                        onChange={(e) => handleChange('parking', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none mb-2"
                    >
                        <option value="">Select Parking...</option>
                        <option value="Available">Available</option>
                        <option value="Limited">Limited</option>
                        <option value="Paid Parking">Paid Parking</option>
                        <option value="Street Parking">Street Parking</option>
                        <option value="Not Available">Not Available</option>
                        <option value="Unknown">Unknown</option>
                    </select>
                    <input
                        type="text"
                        placeholder="Optional Notes (e.g. VIP parking only)"
                        value={kb.parkingNotes}
                        onChange={(e) => handleChange('parkingNotes', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm"
                    />
                </div>

                {/* Refund Policy */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Refund Policy</label>
                    <select 
                        value={kb.refund} 
                        onChange={(e) => handleChange('refund', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none mb-2"
                    >
                        <option value="">Select Policy...</option>
                        <option value="No Refund">No Refund</option>
                        <option value="Full Refund">Full Refund</option>
                        <option value="Partial Refund">Partial Refund</option>
                        <option value="Refund before 24 hours">Refund before 24 hours</option>
                        <option value="Refund before event starts">Refund before event starts</option>
                        <option value="Custom">Custom</option>
                    </select>
                    {kb.refund === 'Custom' && (
                        <input
                            type="text"
                            placeholder="e.g. 50% refund on cancellation"
                            value={kb.refundCustom}
                            onChange={(e) => handleChange('refundCustom', e.target.value)}
                            className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm"
                        />
                    )}
                </div>

                {/* Dress Code */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Dress Code</label>
                    <select 
                        value={kb.dressCode} 
                        onChange={(e) => handleChange('dressCode', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none mb-2"
                    >
                        <option value="">Select Dress Code...</option>
                        <option value="Casual">Casual</option>
                        <option value="Formal">Formal</option>
                        <option value="Business">Business</option>
                        <option value="Traditional">Traditional</option>
                        <option value="Sports">Sports</option>
                        <option value="Uniform">Uniform</option>
                        <option value="No Dress Code">No Dress Code</option>
                        <option value="Custom">Custom</option>
                    </select>
                    {kb.dressCode === 'Custom' && (
                        <input
                            type="text"
                            placeholder="e.g. Black Tie only"
                            value={kb.dressCodeCustom}
                            onChange={(e) => handleChange('dressCodeCustom', e.target.value)}
                            className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm"
                        />
                    )}
                </div>

                {/* Food */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Food & Beverage</label>
                    <select 
                        value={kb.food} 
                        onChange={(e) => handleChange('food', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none mb-2"
                    >
                        <option value="">Select Food option...</option>
                        <option value="Lunch Included">Lunch Included</option>
                        <option value="Snacks Included">Snacks Included</option>
                        <option value="Tea/Coffee">Tea/Coffee</option>
                        <option value="No Food">No Food</option>
                        <option value="Bring Your Own">Bring Your Own</option>
                        <option value="Custom">Custom</option>
                    </select>
                    {kb.food === 'Custom' && (
                        <input
                            type="text"
                            placeholder="e.g. Vegan buffet provided"
                            value={kb.foodCustom}
                            onChange={(e) => handleChange('foodCustom', e.target.value)}
                            className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm"
                        />
                    )}
                </div>

                {/* Certificate */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Certificate</label>
                    <select 
                        value={kb.certificate} 
                        onChange={(e) => handleChange('certificate', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none mb-2"
                    >
                        <option value="">Select Certificate...</option>
                        <option value="Participation">Participation</option>
                        <option value="Completion">Completion</option>
                        <option value="Merit">Merit</option>
                        <option value="No Certificate">No Certificate</option>
                        <option value="Custom">Custom</option>
                    </select>
                    {kb.certificate === 'Custom' && (
                        <input
                            type="text"
                            placeholder="e.g. Digital Badge"
                            value={kb.certificateCustom}
                            onChange={(e) => handleChange('certificateCustom', e.target.value)}
                            className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm"
                        />
                    )}
                </div>

                {/* Contact Visibility */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Contact Visibility</label>
                    <select 
                        value={kb.contactVisibility} 
                        onChange={(e) => handleChange('contactVisibility', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                    >
                        <option value="">Select Visibility...</option>
                        <option value="Visible">Visible</option>
                        <option value="Hidden">Hidden</option>
                        <option value="Visible After Booking">Visible After Booking</option>
                    </select>
                </div>
            </div>

            {/* Restrictions */}
            <div className="pt-4 border-t border-gray-100">
                <label className="block text-sm font-medium text-gray-700 mb-3">Restrictions</label>
                <div className="flex flex-wrap gap-2 mb-3">
                    {DEFAULT_RESTRICTIONS.map(tag => (
                        <button
                            type="button"
                            key={tag}
                            onClick={() => handleTagToggle('restrictions', tag)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                                kb.restrictions.includes(tag)
                                    ? 'bg-red-50 text-red-700 border-red-200'
                                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                            }`}
                        >
                            {tag} {kb.restrictions.includes(tag) && <X className="inline w-3 h-3 ml-1" />}
                        </button>
                    ))}
                    {kb.restrictions.filter(t => !DEFAULT_RESTRICTIONS.includes(t)).map(tag => (
                        <button
                            type="button"
                            key={tag}
                            onClick={() => handleTagToggle('restrictions', tag)}
                            className="px-3 py-1.5 rounded-full text-xs font-medium border bg-red-50 text-red-700 border-red-200 transition-colors"
                        >
                            {tag} <X className="inline w-3 h-3 ml-1" />
                        </button>
                    ))}
                </div>
                <input
                    type="text"
                    placeholder="Type a custom restriction and press Enter"
                    onKeyDown={(e) => handleAddCustomTag('restrictions', e)}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white transition-colors"
                />
            </div>

            {/* Recommended Items */}
            <div className="pt-4 border-t border-gray-100">
                <label className="block text-sm font-medium text-gray-700 mb-3">Recommended Items</label>
                <div className="flex flex-wrap gap-2 mb-3">
                    {DEFAULT_RECOMMENDED_ITEMS.map(tag => (
                        <button
                            type="button"
                            key={tag}
                            onClick={() => handleTagToggle('recommendedItems', tag)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                                kb.recommendedItems.includes(tag)
                                    ? 'bg-green-50 text-green-700 border-green-200'
                                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                            }`}
                        >
                            {tag} {kb.recommendedItems.includes(tag) && <X className="inline w-3 h-3 ml-1" />}
                        </button>
                    ))}
                    {kb.recommendedItems.filter(t => !DEFAULT_RECOMMENDED_ITEMS.includes(t)).map(tag => (
                        <button
                            type="button"
                            key={tag}
                            onClick={() => handleTagToggle('recommendedItems', tag)}
                            className="px-3 py-1.5 rounded-full text-xs font-medium border bg-green-50 text-green-700 border-green-200 transition-colors"
                        >
                            {tag} <X className="inline w-3 h-3 ml-1" />
                        </button>
                    ))}
                </div>
                <input
                    type="text"
                    placeholder="Type a custom item and press Enter"
                    onKeyDown={(e) => handleAddCustomTag('recommendedItems', e)}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white transition-colors"
                />
            </div>

            {/* FAQs */}
            <div className="pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between mb-3">
                    <label className="block text-sm font-medium text-gray-700">Frequently Asked Questions</label>
                    <button type="button" onClick={addFaq} className="text-xs text-brand-600 font-medium flex items-center hover:text-brand-700">
                        <Plus className="w-4 h-4 mr-1" /> Add FAQ
                    </button>
                </div>
                <div className="space-y-3">
                    {kb.faqs.map((faq, index) => (
                        <div key={index} className="flex gap-3 items-start bg-gray-50 p-3 rounded-lg border border-gray-100">
                            <div className="flex-1 space-y-2">
                                <input
                                    type="text"
                                    placeholder="Question"
                                    value={faq.question}
                                    onChange={(e) => updateFaq(index, 'question', e.target.value)}
                                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm"
                                />
                                <input
                                    type="text"
                                    placeholder="Answer"
                                    value={faq.answer}
                                    onChange={(e) => updateFaq(index, 'answer', e.target.value)}
                                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm"
                                />
                            </div>
                            <button type="button" onClick={() => removeFaq(index)} className="p-1.5 text-gray-400 hover:text-red-500 rounded">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    ))}
                    {kb.faqs.length === 0 && (
                        <p className="text-sm text-gray-400 italic">No FAQs added yet.</p>
                    )}
                </div>
            </div>

            {/* Additional Notes */}
            <div className="pt-4 border-t border-gray-100">
                <label className="block text-sm font-medium text-gray-700 mb-1">Additional Notes</label>
                <textarea
                    value={kb.notes}
                    onChange={(e) => handleChange('notes', e.target.value)}
                    placeholder="Any other details the AI should know..."
                    maxLength="500"
                    rows="3"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm resize-none"
                />
                <div className="text-right text-xs text-gray-400 mt-1">{kb.notes.length}/500</div>
            </div>

            {/* Generate Button */}
            <div className="pt-6 border-t border-gray-100 flex justify-center">
                <button
                    type="button"
                    onClick={generateInstructions}
                    disabled={isGenerating}
                    className="bg-brand-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-brand-700 transition flex items-center disabled:opacity-70"
                >
                    {isGenerating ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Sparkles className="w-5 h-5 mr-2" />}
                    Generate AI Instructions
                </button>
            </div>

            {/* Preview Panel */}
            {showPreview && (
                <div className="mt-6 p-5 bg-indigo-50 border border-indigo-100 rounded-xl">
                    <h4 className="text-sm font-semibold text-indigo-900 mb-3 flex items-center">
                        <Check className="w-4 h-4 mr-2 text-indigo-500" />
                        Generated AI Instructions
                    </h4>
                    
                    <textarea 
                        value={generatedDraft}
                        onChange={(e) => setGeneratedDraft(e.target.value)}
                        className="w-full p-4 text-sm text-indigo-900 bg-white border border-indigo-200 rounded-lg h-40 resize-none focus:ring-2 focus:ring-indigo-500 outline-none"
                    />

                    <div className="flex justify-end gap-3 mt-4">
                        <button
                            type="button"
                            onClick={generateInstructions}
                            className="px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 rounded-lg transition"
                        >
                            Regenerate
                        </button>
                        <button
                            type="button"
                            onClick={copyDraft}
                            className="px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 rounded-lg transition"
                        >
                            Copy
                        </button>
                        <button
                            type="button"
                            onClick={acceptDraft}
                            className="px-6 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition shadow-sm"
                        >
                            Accept
                        </button>
                    </div>
                </div>
            )}
            
            {/* Accepted Indicator */}
            {aiInstructions && !showPreview && (
                <div className="mt-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm flex items-center justify-between">
                    <span className="flex items-center">
                        <Check className="w-4 h-4 mr-2" />
                        AI Instructions generated and accepted!
                    </span>
                    <button 
                        type="button" 
                        onClick={() => {
                            setGeneratedDraft(aiInstructions);
                            setShowPreview(true);
                        }}
                        className="text-green-800 font-medium hover:underline"
                    >
                        View / Edit
                    </button>
                </div>
            )}
        </div>
    );
}
