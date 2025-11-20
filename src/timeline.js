export class TimelineGraph {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.duration = 2 * 60 * 60 * 1000; // Default 2 hours

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    setDuration(ms) {
        this.duration = ms;
    }

    resize() {
        this.canvas.width = this.canvas.offsetWidth;
        this.canvas.height = this.canvas.offsetHeight;
    }

    draw(history) {
        const { width, height } = this.canvas;
        this.ctx.clearRect(0, 0, width, height);

        if (history.length === 0) return;

        const now = Date.now();
        // View window duration
        const startTime = now - this.duration;

        // Draw background
        // We can optimize by finding the first index that is >= startTime
        // But for < 100k items, simple iteration is fine for now.

        const pixelPerMs = width / this.duration;

        for (const sample of history) {
            if (sample.timestamp < startTime) continue;

            const x = (sample.timestamp - startTime) * pixelPerMs;
            // Each sample represents ~1000ms (1s)
            const w = Math.max(1, 1000 * pixelPerMs);

            let color;
            switch (sample.state) {
                case 'Focused':
                    color = 'rgba(0, 255, 157, 0.8)'; // Green
                    break;
                case 'Distracted':
                    color = 'rgba(255, 59, 48, 0.8)'; // Red
                    break;
                case 'Phone':
                    color = 'rgba(255, 204, 0, 0.9)'; // Yellow
                    break;
                case 'Absent':
                    color = 'rgba(128, 128, 128, 0.6)'; // Grey
                    break;
                default:
                    color = 'rgba(255, 255, 255, 0.1)';
            }

            this.ctx.fillStyle = color;
            this.ctx.fillRect(x, 0, w, height);
        }

        // Draw Time Labels
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.font = '10px Inter';
        this.ctx.textAlign = 'left';

        const hours = this.duration / (60 * 60 * 1000);
        const label = `Last ${hours} Hour${hours > 1 ? 's' : ''}`;
        this.ctx.fillText(label, 10, height - 5);

        this.ctx.textAlign = 'right';
        this.ctx.fillText('NOW', width - 5, height - 5);
    }
}
