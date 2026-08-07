import EventCard from './EventCard';

export default function EventGrid({ events, loading = false, emptyMessage = "No events found.", onBookmark, bookmarks = [] }) {
  
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-[400px] rounded-xl bg-white shadow-md animate-pulse overflow-hidden flex flex-col">
            <div className="h-48 bg-gray-200 w-full" />
            <div className="p-6 flex flex-col flex-grow gap-4">
              <div className="h-4 w-1/3 bg-gray-200 rounded" />
              <div className="h-6 w-full bg-gray-200 rounded" />
              <div className="h-4 w-3/4 bg-gray-200 rounded" />
              <div className="mt-auto flex flex-col gap-2">
                <div className="h-2 w-full bg-gray-200 rounded-full" />
                <div className="h-10 w-full bg-gray-200 rounded mt-2" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!events || events.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
        <div className="h-16 w-16 bg-white rounded-full flex items-center justify-center mb-4 shadow-sm">
          <span className="text-2xl opacity-50">🎫</span>
        </div>
        <h3 className="text-xl font-bold text-gray-800 mb-2">{emptyMessage}</h3>
        <p className="text-gray-500 text-sm max-w-md">Try adjusting your filters or check back later for new events.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {events.map((event) => (
        <EventCard 
          key={event._id} 
          event={event} 
          isBookmarked={bookmarks.includes(event._id)}
          onBookmark={onBookmark}
        />
      ))}
    </div>
  );
}
