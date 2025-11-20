import * as faceLandmarksDetection from '@tensorflow-models/face-landmarks-detection';
import * as tf from '@tensorflow/tfjs';
import '@mediapipe/face_mesh';

export class FaceDetector {
  constructor() {
    this.model = null;
    this.detector = null;
    this.history = [];
    this.noseHistory = [];
    this.blinkHistory = [];
    this.HISTORY_SIZE = 10;
    this.NOSE_HISTORY_SIZE = 20;
  }

  async load() {
    const model = faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh;
    const detectorConfig = {
      runtime: 'mediapipe',
      solutionPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh',
      maxFaces: 1,
      refineLandmarks: true
    };
    this.detector = await faceLandmarksDetection.createDetector(model, detectorConfig);
    console.log('Face Mesh Model Loaded');
  }

  async detect(videoElement) {
    if (!this.detector) return null;
    const faces = await this.detector.estimateFaces(videoElement);
    if (faces.length === 0) return null;
    return faces[0];
  }

  analyzeState(face) {
    if (!face) return { state: 'Distracted', confidence: 0, isFocused: false };

    const keypoints = face.keypoints;

    // --- Head Pose Estimation (Heuristic) ---
    // Yaw: Symmetry of nose relative to cheeks
    const nose = keypoints[1];
    const leftCheek = keypoints[234];
    const rightCheek = keypoints[454];
    const faceWidth = Math.hypot(rightCheek.x - leftCheek.x, rightCheek.y - leftCheek.y);

    // 0.5 = center. < 0.5 looking left, > 0.5 looking right
    const yawRatio = (nose.x - leftCheek.x) / (rightCheek.x - leftCheek.x);

    // Pitch: Nose position relative to eyes and mouth
    const midEyes = {
      x: (keypoints[168].x + keypoints[6].x) / 2, // Between eyes
      y: (keypoints[168].y + keypoints[6].y) / 2
    };
    const mouthTop = keypoints[13];
    const faceHeight = Math.hypot(midEyes.x - mouthTop.x, midEyes.y - mouthTop.y);

    // Ratio changes as head tilts up/down
    const pitchRatio = (nose.y - midEyes.y) / faceHeight;

    // --- Focus Logic ---
    // Thresholds (tuned for "looking at screen")
    const isLookingCenter = yawRatio > 0.4 && yawRatio < 0.6;
    const isLookingForward = pitchRatio > 0.3 && pitchRatio < 0.8; // Adjust based on camera angle

    const isFocused = isLookingCenter && isLookingForward;

    // --- Blink Detection (Keep for "Alive" check) ---
    const leftEye = [33, 160, 158, 133, 153, 144];
    const rightEye = [362, 385, 387, 263, 373, 380];
    const leftEAR = this.calculateEAR(keypoints, leftEye);
    const rightEAR = this.calculateEAR(keypoints, rightEye);
    const avgEAR = (leftEAR + rightEAR) / 2;
    const isBlinking = avgEAR < 0.2;

    let state = isFocused ? 'Focused' : 'Distracted';
    if (isBlinking) state = 'Blinking';

    return {
      state,
      isFocused: isFocused && !isBlinking, // Blinking counts as focused generally, but for state we track gaze
      confidence: isFocused ? 1.0 : 0.0,
      debug: { yawRatio, pitchRatio, avgEAR }
    };
  }

  calculateEAR(keypoints, indices) {
    // EAR = (|p2-p6| + |p3-p5|) / (2 * |p1-p4|)
    const p1 = keypoints[indices[0]];
    const p2 = keypoints[indices[1]];
    const p3 = keypoints[indices[2]];
    const p4 = keypoints[indices[3]];
    const p5 = keypoints[indices[4]];
    const p6 = keypoints[indices[5]];

    const v1 = Math.hypot(p2.x - p6.x, p2.y - p6.y);
    const v2 = Math.hypot(p3.x - p5.x, p3.y - p5.y);
    const h = Math.hypot(p1.x - p4.x, p1.y - p4.y);

    return (v1 + v2) / (2.0 * h);
  }

  updateNoseHistory(nose) {
    this.noseHistory.push({ x: nose.x, y: nose.y, t: Date.now() });
    if (this.noseHistory.length > this.NOSE_HISTORY_SIZE) this.noseHistory.shift();
  }

  detectGesture() {
    if (this.noseHistory.length < this.NOSE_HISTORY_SIZE) return null;

    // Calculate movement range
    const xs = this.noseHistory.map(p => p.x);
    const ys = this.noseHistory.map(p => p.y);

    const xRange = Math.max(...xs) - Math.min(...xs);
    const yRange = Math.max(...ys) - Math.min(...ys);

    // Thresholds for movement (relative to pixels, might need normalization)
    // Better to normalize by face width, but let's use raw pixels for now assuming standard distance
    const MOVE_THRESHOLD = 10;

    if (yRange > MOVE_THRESHOLD && yRange > xRange * 2) {
      return 'Nodding';
    }
    if (xRange > MOVE_THRESHOLD && xRange > yRange * 2) {
      return 'Shaking Head';
    }
    return null;
  }

  calculateVariance(array) {
    if (array.length === 0) return 0;
    const mean = array.reduce((a, b) => a + b) / array.length;
    return array.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / array.length;
  }
}
