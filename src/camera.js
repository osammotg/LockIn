export class Camera {
    constructor() {
        this.video = document.createElement('video');
        this.video.style.display = 'none'; // Hidden video element
        this.video.autoplay = true;
        this.video.playsInline = true; // Important for mobile
        document.body.appendChild(this.video);
    }

    async setup() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('Browser API navigator.mediaDevices.getUserMedia not available');
        }

        const stream = await navigator.mediaDevices.getUserMedia({
            'audio': false,
            'video': {
                facingMode: 'user',
                // Requesting a reasonable resolution for performance
                width: { ideal: 640 },
                height: { ideal: 480 }
            },
        });
        this.video.srcObject = stream;

        return new Promise((resolve) => {
            this.video.onloadedmetadata = () => {
                resolve(this.video);
            };
        });
    }
}
