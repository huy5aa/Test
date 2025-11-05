function messagesPerMinute(messages, lastNMinutes = 10) {
    const now = Date.now();
    const buckets = [];
    for (let i = lastNMinutes - 1; i >= 0; i--) {
        const start = now - i * 60_000;
        const end = start + 60_000;
        const count = messages.filter(m => {
            const t = new Date(m.timestamp).getTime();
            return t >= start && t < end;
        }).length;
        buckets.push({
            ts: new Date(start).toISOString(),
            count
        });
    }
    return buckets;
}

module.exports = {
    messagesPerMinute
};