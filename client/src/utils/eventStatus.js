export const isEventCompleted = (event) => {
    if (!event) return false;
    if (event.status === 'completed') return true;
    const rawDate = event.endDate || event.date;
    if (!rawDate) return false;
    const eventEnd = new Date(rawDate);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return eventEnd < startOfToday;
};
