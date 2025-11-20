export class SessionManager {
    constructor() {
        this.startTime = Date.now();

        // Time tracking (ms)
        this.stats = {
            focused: 0,
            distracted: 0,
            phone: 0,
            absent: 0
        };

        this.currentDistractionDuration = 0;
        this.distractionEvents = 0;
        this.lastState = 'Focused';
        this.lastUpdate = Date.now();
        this.history = []; // { timestamp, state }
        this.lastHistoryUpdate = 0;
    }

    update(state) { // state: 'Focused', 'Distracted', 'Phone', 'Absent'
        const now = Date.now();
        const delta = now - this.lastUpdate;
        this.lastUpdate = now;

        // Accumulate time
        if (this.stats[state.toLowerCase()] !== undefined) {
            this.stats[state.toLowerCase()] += delta;
        }

        // Distraction Logic
        if (state === 'Focused') {
            this.currentDistractionDuration = 0;
        } else {
            this.currentDistractionDuration += delta;
        }

        // Update History (every 1 second)
        if (now - this.lastHistoryUpdate > 1000) {
            this.history.push({ timestamp: now, state });
            // Store full history for timeline (no slicing)
            this.lastHistoryUpdate = now;
        }

        // Detect transition to non-focused
        if (state !== 'Focused' && this.lastState === 'Focused') {
            this.distractionEvents++;
        }

        this.lastState = state;
    }

    getHistory() {
        return this.history;
    }

    getDistractionDuration() {
        return this.currentDistractionDuration;
    }

    getStats() {
        const totalTime = Object.values(this.stats).reduce((a, b) => a + b, 0);
        const focusScore = totalTime > 0 ? Math.round((this.stats.focused / totalTime) * 100) : 100;

        return {
            focusTime: this.formatTime(this.stats.focused),
            phoneTime: this.formatTime(this.stats.phone),
            absentTime: this.formatTime(this.stats.absent),
            distractions: this.distractionEvents,
            score: focusScore
        };
    }

    formatTime(ms) {
        const seconds = Math.floor(ms / 1000);
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}m ${s}s`;
    }

    reset() {
        this.startTime = Date.now();
        this.focusTime = 0;
        this.distractedTime = 0;
        this.distractionEvents = 0;
        this.lastUpdate = Date.now();
    }
}
