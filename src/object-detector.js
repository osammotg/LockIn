import * as cocoSsd from '@tensorflow-models/coco-ssd';
import '@tensorflow/tfjs';

export class ObjectDetector {
    constructor() {
        this.model = null;
        this.lastDetection = 0;
        this.detectionInterval = 500; // Run every 500ms to save performance
        this.isPhoneDetected = false;
    }

    async load() {
        this.model = await cocoSsd.load();
        console.log('COCO-SSD Model Loaded');
    }

    async detect(videoElement) {
        if (!this.model) return false;

        const now = Date.now();
        if (now - this.lastDetection < this.detectionInterval) {
            return this.isPhoneDetected;
        }
        this.lastDetection = now;

        const predictions = await this.model.detect(videoElement);

        // Check for 'cell phone'
        const phone = predictions.find(p => p.class === 'cell phone');
        this.isPhoneDetected = !!phone;

        return this.isPhoneDetected;
    }
}
