export class FocusGraph {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        this.canvas.width = this.canvas.offsetWidth;
        this.canvas.height = this.canvas.offsetHeight;
    }

    draw(history) {
        const { width, height } = this.canvas;
        this.ctx.clearRect(0, 0, width, height);

        if (history.length === 0) return;

        // Draw timeline
        // We want the latest data at the top (or bottom). Let's do latest at the TOP.
        // Each sample is a block.

        const blockHeight = height / 60; // Show last 60 seconds prominently? 
        // Or just map the whole history to the height.
        // Let's map the last 60 samples (1 minute) to the full height for detail, 
        // or maybe just stack them.

        // Better: Fixed block size, scrolling down.
        const sampleHeight = 4; // pixels per second

        let y = 0;

        // Draw from newest (index = length-1) to oldest
        // Newest at y=0
        for (let i = history.length - 1; i >= 0; i--) {
            const sample = history[i];

            let color;
            switch (sample.state) {
                case 'Focused':
                    color = 'rgba(0, 255, 157, 0.6)'; // Green
                    break;
                case 'Distracted':
                    color = 'rgba(255, 59, 48, 0.6)'; // Red
                    break;
                case 'Phone':
                    color = 'rgba(255, 204, 0, 0.8)'; // Yellow
                    break;
                case 'Absent':
                    color = 'rgba(128, 128, 128, 0.5)'; // Grey
                    break;
                default:
                    color = 'rgba(255, 255, 255, 0.1)';
            }

            this.ctx.fillStyle = color;
            this.ctx.fillRect(0, y, width, sampleHeight);

            y += sampleHeight + 1; // +1 for gap

            if (y > height) break;
        }

        // Add a time indicator
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.font = '10px Inter';
        this.ctx.fillText('NOW', 2, 10);
    }
}
