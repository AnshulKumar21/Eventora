import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Bookmark, Search } from 'lucide-react';
import api from '../utils/axios';
import EventGrid from '../components/events/EventGrid';
import { Card, CardContent } from '../components/ui/Card';
import Input from '../components/ui/Input';
import toast from 'react-hot-toast';

export default function Bookmarks() {
  const { user } = useContext(AuthContext);
  const [bookmarkedEvents, setBookmarkedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchBookmarks();
  }, []);

  const fetchBookmarks = async () => {
    try {
      const { data } = await api.get('/profile/bookmarks');
      setBookmarkedEvents(data.bookmarks || []);
    } catch (error) {
      toast.error('Failed to load bookmarks');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBookmark = async (eventId) => {
    try {
      await api.post(`/profile/bookmark/${eventId}`);
      // Remove from list instantly for snappy UX
      setBookmarkedEvents(prev => prev.filter(event => event._id !== eventId));
      toast.success('Removed from bookmarks');
    } catch (error) {
      toast.error('Failed to update bookmark');
    }
  };

  const filteredEvents = bookmarkedEvents.filter(event => 
    event.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    event.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const bookmarkedIds = bookmarkedEvents.map(e => e._id);

  return (
    <div className="space-y-8 pb-12 animate-fade-in">
      
      {/* Header */}
      <Card className="bg-gray-500 border-gray-200 backdrop-blur-sm">
        <CardContent className="p-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-brand-500/10 flex items-center justify-center border border-brand-500/20 shadow-lg shadow-brand-500/10">
              <Bookmark className="h-7 w-7 text-brand-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold font-outfit text-gray-900 mb-1">Saved Events</h1>
              <p className="text-gray-500 text-sm">Events you're keeping an eye on</p>
            </div>
          </div>
          
          <div className="w-full md:w-72">
            <Input 
              placeholder="Search saved events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
        </CardContent>
      </Card>

      {/* Grid */}
      <EventGrid 
        events={filteredEvents} 
        loading={loading} 
        emptyMessage={searchTerm ? "No saved events match your search." : "You haven't saved any events yet."}
        bookmarks={bookmarkedIds}
        onBookmark={handleToggleBookmark}
      />
    </div>
  );
}
