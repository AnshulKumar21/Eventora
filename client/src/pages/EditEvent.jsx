import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Sparkles, Calendar, MapPin, Image as ImageIcon, Tags, Users, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/axios';
import { AuthContext } from '../context/AuthContext';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { Card, CardContent } from '../components/ui/Card';
import AIKnowledgeBuilder from '../components/ai/AIKnowledgeBuilder';

export default function EditEvent() {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    date: '',
    time: '',
    endDate: '',
    endTime: '',
    registrationDeadlineDate: '',
    registrationDeadlineTime: '',
    eventType: 'offline',
    location: '',
    venue: {
      name: '',
      addressLine1: '',
      addressLine2: '',
      locality: '',
      city: '',
      state: '',
      zipCode: '',
      country: '',
      landmark: '',
    },
    onlinePlatformUrl: '',
    totalSeats: '',
    ticketPrice: '',
    image: '',
    imagePublicId: '',
    visibility: 'public',
    allowMessaging: true,
    autoReply: false,
    autoReplyMessage: '',
    aiRepliesEnabled: false,
    aiReplyMode: 'suggested',
    aiInstructions: '',
    knowledgeBuilder: {}
  });

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const { data } = await api.get(`/events/${id}`);
        const event = data;

        // Ensure user is the creator
        const creatorId = event.createdBy?._id || event.createdBy;
        if (user._id !== creatorId) {
          toast.error("You are not authorized to edit this event.");
          navigate('/');
          return;
        }

        // Format dates for inputs (YYYY-MM-DD)
        const formatYMD = (dateString) => dateString ? new Date(dateString).toISOString().split('T')[0] : '';
        // Format times for inputs (HH:MM)
        const formatHM = (dateString) => {
          if (!dateString) return '';
          const d = new Date(dateString);
          return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
        };

        setFormData({
          title: event.title || '',
          description: event.description || '',
          category: event.category || '',
          date: formatYMD(event.startDate || event.date),
          time: formatHM(event.startDate || event.date),
          endDate: formatYMD(event.endDate || event.date),
          endTime: formatHM(event.endDate || event.date),
          registrationDeadlineDate: formatYMD(event.registrationDeadline),
          registrationDeadlineTime: formatHM(event.registrationDeadline),
          eventType: event.eventType || 'offline',
          location: event.location || '',
          venue: {
            name: event.venue?.name || '',
            addressLine1: event.venue?.addressLine1 || '',
            addressLine2: event.venue?.addressLine2 || '',
            locality: event.venue?.locality || '',
            city: event.venue?.city || '',
            state: event.venue?.state || '',
            zipCode: event.venue?.zipCode || '',
            country: event.venue?.country || '',
            landmark: event.venue?.landmark || '',
          },
          onlinePlatformUrl: event.onlinePlatformUrl || '',
          totalSeats: event.totalSeats || '',
          ticketPrice: event.ticketPrice || '',
          image: event.image || '',
          imagePublicId: event.imagePublicId || '',
          visibility: event.visibility || 'public',
          allowMessaging: event.messagingSettings?.allowMessaging ?? true,
          autoReply: event.messagingSettings?.autoReply ?? false,
          autoReplyMessage: event.messagingSettings?.autoReplyMessage || '',
          aiRepliesEnabled: event.aiSettings?.aiRepliesEnabled ?? false,
          aiReplyMode: event.aiSettings?.replyMode || 'suggested',
          aiInstructions: event.aiSettings?.aiInstructions || '',
          knowledgeBuilder: event.aiSettings?.knowledgeBuilder || {}
        });
      } catch (err) {
        toast.error("Failed to load event details");
        navigate('/host/events');
      } finally {
        setInitialLoading(false);
      }
    };

    if (user) {
      fetchEvent();
    }
  }, [id, user, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.startsWith('venue.')) {
      const venueField = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        venue: { ...prev.venue, [venueField]: value }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formDataUpload = new FormData();
    formDataUpload.append('image', file);
    const toastId = toast.loading('Uploading image...');

    setLoading(true);
    try {
      const { data } = await api.post('/upload?folder=events', formDataUpload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (data.success) {
        setFormData(prev => ({ 
          ...prev, 
          image: data.imageUrl,
          imagePublicId: data.publicId 
        }));
        toast.success('Image uploaded successfully!', { id: toastId });
      }
    } catch (error) {
      toast.error('Failed to upload image', { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!formData.date || !formData.endDate || !formData.registrationDeadlineDate) {
        toast.error('Please fill in all date fields');
        setLoading(false);
        return;
      }

      const eventDateTime = new Date(`${formData.date}T${formData.time || '00:00'}`);
      const endDateTime = new Date(`${formData.endDate}T${formData.endTime || '00:00'}`);
      const regDeadlineDateTime = new Date(`${formData.registrationDeadlineDate}T${formData.registrationDeadlineTime || '00:00'}`);
      
      const payload = {
        ...formData,
        date: eventDateTime.toISOString(),
        startDate: eventDateTime.toISOString(),
        endDate: endDateTime.toISOString(),
        registrationDeadline: regDeadlineDateTime.toISOString(),
        location: formData.eventType === 'online' 
          ? 'Online' 
          : `${formData.venue.name}, ${formData.venue.locality}, ${formData.venue.city}`,
        messagingSettings: {
          allowMessaging: formData.allowMessaging,
          autoReply: formData.autoReply,
          autoReplyMessage: formData.autoReplyMessage
        },
        aiSettings: {
          aiRepliesEnabled: formData.aiRepliesEnabled,
          replyMode: formData.aiReplyMode,
          aiInstructions: formData.aiInstructions,
          knowledgeBuilder: formData.knowledgeBuilder
        }
      };

      await api.put(`/events/${id}`, payload);
      toast.success('Event updated successfully!');
      navigate(`/host/events/${id}`);
    } catch (error) {
      if (error.response?.data?.errors?.length > 0) {
        toast.error(error.response.data.errors[0].message);
      } else {
        toast.error(error.response?.data?.message || 'Failed to update event');
      }
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) return <div className="text-center py-20 font-semibold text-xl">Loading Event...</div>;

  return (
    <div className="max-w-4xl mx-auto pb-12 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-outfit text-gray-900 mb-2">Edit Event</h1>
        <p className="text-gray-500">Update the details of your event.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Info */}
        <Card>
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-brand-400" /> Basic Information
            </h2>
          </div>
          <CardContent className="p-6 space-y-6">
            <Input
              label="Event Title"
              name="title"
              placeholder="Enter event title"
              value={formData.title}
              onChange={handleChange}
              required
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Category</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                    <Tags className="h-4 w-4" />
                  </div>
                  <select 
                    name="category" 
                    value={formData.category}
                    onChange={handleChange}
                    required
                    className="flex h-12 w-full rounded-lg border border-gray-200 bg-white pl-10 pr-10 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500/50 appearance-none"
                  >
                    <option value="" disabled>Select a category</option>
                    <option value="Technology">Technology</option>
                    <option value="Business">Business</option>
                    <option value="Music">Music</option>
                    <option value="Art">Art</option>
                    <option value="Sports">Sports</option>
                    <option value="Education">Education</option>
                    <option value="Health">Health</option>
                    <option value="Food">Food</option>
                    <option value="Travel">Travel</option>
                    <option value="Gaming">Gaming</option>
                    <option value="Science">Science</option>
                    <option value="Community">Community</option>
                    <option value="Networking">Networking</option>
                    <option value="Workshop">Workshop</option>
                    <option value="Hackathon">Hackathon</option>
                    <option value="Conference">Conference</option>
                    <option value="Meetup">Meetup</option>
                    <option value="Webinar">Webinar</option>
                    <option value="Dance">Dance</option>
                    <option value="Party">Party</option>
                    <option value="Other">Other</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-500">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Visibility</label>
                <div className="relative">
                  <select 
                    name="visibility" 
                    value={formData.visibility}
                    onChange={handleChange}
                    className="flex h-12 w-full rounded-lg border border-gray-200 bg-white px-4 pr-10 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500/50 appearance-none"
                  >
                    <option value="public">Public (Anyone can see and join)</option>
                    <option value="private">Private (Only people with link)</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-500">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Description</label>
              <textarea
                name="description"
                placeholder="Enter event description"
                value={formData.description}
                onChange={handleChange}
                required
                className="flex min-h-[120px] w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50 transition-all resize-y"
              />
            </div>
          </CardContent>
        </Card>

        {/* Date & Location */}
        <Card>
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-brand-400" /> Date & Location
            </h2>
          </div>
          <CardContent className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Start Date"
                name="date"
                type="date"
                value={formData.date}
                onChange={handleChange}
                required
              />
              <Input
                label="Start Time"
                name="time"
                type="time"
                value={formData.time}
                onChange={handleChange}
                required
              />
              <Input
                label="End Date"
                name="endDate"
                type="date"
                value={formData.endDate}
                onChange={handleChange}
                required
              />
              <Input
                label="End Time"
                name="endTime"
                type="time"
                value={formData.endTime}
                onChange={handleChange}
                required
              />
              <Input
                label="Registration Deadline Date"
                name="registrationDeadlineDate"
                type="date"
                value={formData.registrationDeadlineDate}
                onChange={handleChange}
                required
              />
              <Input
                label="Registration Deadline Time"
                name="registrationDeadlineTime"
                type="time"
                value={formData.registrationDeadlineTime}
                onChange={handleChange}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Event Type</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="eventType" value="offline" checked={formData.eventType === 'offline'} onChange={handleChange} className="text-brand-500 focus:ring-brand-500 bg-white border-gray-300" />
                  <span className="text-gray-700">In-Person (Offline)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="eventType" value="online" checked={formData.eventType === 'online'} onChange={handleChange} className="text-brand-500 focus:ring-brand-500 bg-white border-gray-300" />
                  <span className="text-gray-700">Virtual (Online)</span>
                </label>
              </div>
            </div>

            {formData.eventType === 'offline' ? (
              <div className="space-y-6">
                <Input
                  label="Venue / Place Name"
                  name="venue.name"
                  placeholder="e.g. Grand Convention Hall"
                  value={formData.venue.name}
                  onChange={handleChange}
                  leftIcon={<MapPin className="h-4 w-4" />}
                  required
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input
                    label="Address Line 1"
                    name="venue.addressLine1"
                    placeholder="Enter street address"
                    value={formData.venue.addressLine1}
                    onChange={handleChange}
                    required
                  />
                  <Input
                    label="Address Line 2 (Optional)"
                    name="venue.addressLine2"
                    placeholder="Suite, Floor, etc."
                    value={formData.venue.addressLine2}
                    onChange={handleChange}
                  />
                  <Input
                    label="Area / Locality"
                    name="venue.locality"
                    placeholder="e.g. Sector 10"
                    value={formData.venue.locality}
                    onChange={handleChange}
                    required
                  />
                  <Input
                    label="Landmark (Optional)"
                    name="venue.landmark"
                    placeholder="e.g. Near City Mall"
                    value={formData.venue.landmark}
                    onChange={handleChange}
                  />
                  <Input
                    label="City"
                    name="venue.city"
                    placeholder="City"
                    value={formData.venue.city}
                    onChange={handleChange}
                    required
                  />
                  <Input
                    label="State"
                    name="venue.state"
                    placeholder="State"
                    value={formData.venue.state}
                    onChange={handleChange}
                    required
                  />
                  <Input
                    label="PIN / Postal Code"
                    name="venue.zipCode"
                    placeholder="ZIP Code"
                    value={formData.venue.zipCode}
                    onChange={handleChange}
                    required
                  />
                  <Input
                    label="Country"
                    name="venue.country"
                    placeholder="Country"
                    value={formData.venue.country}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            ) : (
              <Input
                label="Online Platform URL"
                name="onlinePlatformUrl"
                placeholder="e.g. https://zoom.us/j/123456789"
                value={formData.onlinePlatformUrl}
                onChange={handleChange}
                leftIcon={<MapPin className="h-4 w-4" />}
              />
            )}
          </CardContent>
        </Card>

        {/* Capacity & Pricing */}
        <Card>
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-brand-400" /> Capacity & Pricing
            </h2>
          </div>
          <CardContent className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Total Capacity (Seats)"
                name="totalSeats"
                type="number"
                min="1"
                placeholder="100"
                value={formData.totalSeats}
                onChange={handleChange}
                leftIcon={<Users className="h-4 w-4" />}
                required
              />
              <Input
                label="Ticket Price (₹) - Enter 0 for Free"
                name="ticketPrice"
                type="number"
                min="0"
                placeholder="0"
                value={formData.ticketPrice}
                onChange={handleChange}
                leftIcon={<DollarSign className="h-4 w-4" />}
                required
              />
            </div>
          </CardContent>
        </Card>

        {/* Media */}
        <Card>
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-brand-400" /> Media
            </h2>
          </div>
          <CardContent className="p-6">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Cover Image</label>
              <div className="relative">
                <input
                  type="file"
                  name="imageFile"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="flex h-12 w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500/50 file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-600 hover:file:bg-brand-100 transition-all cursor-pointer"
                />
              </div>
            </div>
            {formData.image && (
              <div className="mt-4 rounded-xl overflow-hidden h-48 border border-gray-200">
                <img src={formData.image} alt="Preview" className="w-full h-full object-cover" onError={(e) => e.target.src='https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=800'} />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Communication Settings */}
        <Card>
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-brand-400" /> Communication Settings
            </h2>
          </div>
          <CardContent className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <label className="font-semibold text-gray-700 block">Allow Messaging</label>
                <p className="text-sm text-gray-500">Allow users to message you about this event</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={formData.allowMessaging}
                  onChange={(e) => setFormData(prev => ({ ...prev, allowMessaging: e.target.checked }))}
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
              </label>
            </div>

            {formData.allowMessaging && (
              <div className="pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <label className="font-semibold text-gray-700 block">Automatic First Reply</label>
                    <p className="text-sm text-gray-500">Send an automated reply when a user sends their first message</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={formData.autoReply}
                      onChange={(e) => setFormData(prev => ({ ...prev, autoReply: e.target.checked }))}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                  </label>
                </div>

                {formData.autoReply && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Auto Reply Message</label>
                    <textarea
                      name="autoReplyMessage"
                      value={formData.autoReplyMessage}
                      onChange={handleChange}
                      placeholder="e.g. Thanks for reaching out! I'll get back to you shortly."
                      className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-500 min-h-[80px]"
                    />
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI Assistant Settings */}
        <Card>
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-500" />
            <h2 className="text-lg font-semibold text-gray-900">AI Assistant</h2>
          </div>
          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-gray-50 p-4 rounded-xl border border-gray-200">
                <div>
                  <span className="font-semibold text-gray-900 block">Enable AI Replies</span>
                  <span className="text-sm text-gray-500">Allow AI to help you answer attendee questions for this event</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    name="aiRepliesEnabled"
                    className="sr-only peer"
                    checked={formData.aiRepliesEnabled}
                    onChange={(e) => setFormData(prev => ({ ...prev, aiRepliesEnabled: e.target.checked }))}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                </label>
              </div>
              
              {formData.aiRepliesEnabled && (
                <div className="space-y-4 p-4 border border-brand-100 rounded-xl bg-brand-50/30">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Reply Mode</label>
                    <select 
                      name="aiReplyMode"
                      value={formData.aiReplyMode}
                      onChange={handleChange}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all bg-white"
                    >
                      <option value="suggested">Suggested Reply (Review before sending)</option>
                      <option value="auto">Auto Reply (AI replies automatically)</option>
                    </select>
                  </div>
                  
                  <AIKnowledgeBuilder 
                      knowledgeBuilder={formData.knowledgeBuilder}
                      setKnowledgeBuilder={(val) => setFormData(prev => ({ ...prev, knowledgeBuilder: typeof val === 'function' ? val(prev.knowledgeBuilder) : val }))}
                      aiInstructions={formData.aiInstructions}
                      setAiInstructions={(val) => setFormData(prev => ({ ...prev, aiInstructions: val }))}
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={loading} size="lg">
            Update Event
          </Button>
        </div>
      </form>
    </div>
  );
}
