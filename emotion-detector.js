/**
 * ChromaFlow - Emotion Detection Module
 * Uses face-api.js for facial expression recognition
 */

class EmotionDetector {
    constructor() {
        this.isLoaded = false;
        this.isRunning = false;
        this.video = null;
        this.previewCanvas = null;
        this.previewCtx = null;
        
        // Detection options
        this.detectionOptions = null;
        
        // Current emotion state
        this.emotions = {
            happy: 0,
            sad: 0,
            angry: 0,
            surprised: 0,
            fearful: 0,
            disgusted: 0,
            neutral: 0
        };
        
        this.dominantEmotion = 'neutral';
        this.dominantConfidence = 0;
        
        // Smoothing for more stable readings
        this.smoothingFactor = 0.3;
        this.previousEmotions = { ...this.emotions };
        
        // Face detection state
        this.faceDetected = false;
        this.lastDetection = null;
        
        // Callbacks
        this.onEmotionUpdate = null;
        this.onFaceDetected = null;
        this.onFaceLost = null;
        this.onLoadProgress = null;
        
        // UI Elements
        this.faceIndicator = document.getElementById('face-indicator');
    }
    
    /**
     * Load face-api.js models
     */
    async loadModels() {
        const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model/';
        
        try {
            // Update progress
            this.updateProgress(10, 'Loading face detection model...');
            await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
            
            this.updateProgress(40, 'Loading landmark model...');
            await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
            
            this.updateProgress(70, 'Loading expression model...');
            await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);
            
            this.updateProgress(100, 'Models loaded!');
            
            // Set detection options
            this.detectionOptions = new faceapi.TinyFaceDetectorOptions({
                inputSize: 224,
                scoreThreshold: 0.5
            });
            
            this.isLoaded = true;
            console.log('EmotionDetector: All models loaded successfully');
            
            return true;
        } catch (error) {
            console.error('EmotionDetector: Failed to load models', error);
            throw error;
        }
    }
    
    updateProgress(percent, message) {
        if (this.onLoadProgress) {
            this.onLoadProgress(percent, message);
        }
    }
    
    /**
     * Initialize webcam
     */
    async initWebcam() {
        this.video = document.getElementById('webcam');
        this.previewCanvas = document.getElementById('preview-canvas');
        this.previewCtx = this.previewCanvas.getContext('2d');
        
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    facingMode: 'user'
                },
                audio: false
            });
            
            this.video.srcObject = stream;
            
            return new Promise((resolve) => {
                this.video.onloadedmetadata = () => {
                    this.video.play();
                    
                    // Set preview canvas size
                    this.previewCanvas.width = 200;
                    this.previewCanvas.height = 150;
                    
                    console.log('EmotionDetector: Webcam initialized');
                    resolve(true);
                };
            });
        } catch (error) {
            console.error('EmotionDetector: Failed to access webcam', error);
            throw error;
        }
    }
    
    /**
     * Start emotion detection loop
     */
    start() {
        if (!this.isLoaded) {
            console.warn('EmotionDetector: Models not loaded yet');
            return;
        }
        
        this.isRunning = true;
        this.detectLoop();
        console.log('EmotionDetector: Detection started');
    }
    
    /**
     * Stop emotion detection
     */
    stop() {
        this.isRunning = false;
        console.log('EmotionDetector: Detection stopped');
    }
    
    /**
     * Main detection loop
     */
    async detectLoop() {
        if (!this.isRunning) return;
        
        try {
            // Detect faces with expressions
            const detections = await faceapi
                .detectSingleFace(this.video, this.detectionOptions)
                .withFaceLandmarks()
                .withFaceExpressions();
            
            if (detections) {
                this.processFaceDetection(detections);
                this.faceDetected = true;
                
                if (this.onFaceDetected && !this.lastDetection) {
                    this.onFaceDetected();
                }
                
                this.lastDetection = detections;
                this.updateFaceIndicator(true);
            } else {
                if (this.faceDetected && this.onFaceLost) {
                    this.onFaceLost();
                }
                this.faceDetected = false;
                this.lastDetection = null;
                this.updateFaceIndicator(false);
            }
            
            // Draw preview
            this.drawPreview(detections);
            
        } catch (error) {
            console.error('EmotionDetector: Detection error', error);
        }
        
        // Continue loop
        requestAnimationFrame(() => this.detectLoop());
    }
    
    /**
     * Process face detection results
     */
    processFaceDetection(detection) {
        const expressions = detection.expressions;
        
        // Map expressions to our emotion names
        const rawEmotions = {
            happy: expressions.happy || 0,
            sad: expressions.sad || 0,
            angry: expressions.angry || 0,
            surprised: expressions.surprised || 0,
            fearful: expressions.fearful || 0,
            disgusted: expressions.disgusted || 0,
            neutral: expressions.neutral || 0
        };
        
        // Apply smoothing
        Object.keys(rawEmotions).forEach(emotion => {
            this.emotions[emotion] = this.lerp(
                this.previousEmotions[emotion],
                rawEmotions[emotion],
                this.smoothingFactor
            );
        });
        
        // Store for next frame
        this.previousEmotions = { ...this.emotions };
        
        // Find dominant emotion
        let maxEmotion = 'neutral';
        let maxValue = 0;
        
        Object.entries(this.emotions).forEach(([emotion, value]) => {
            if (value > maxValue) {
                maxValue = value;
                maxEmotion = emotion;
            }
        });
        
        this.dominantEmotion = maxEmotion;
        this.dominantConfidence = maxValue;
        
        // Trigger callback
        if (this.onEmotionUpdate) {
            this.onEmotionUpdate(this.emotions, this.dominantEmotion, this.dominantConfidence);
        }
    }
    
    /**
     * Draw webcam preview with face overlay
     */
    drawPreview(detection) {
        if (!this.previewCtx) return;
        
        // Clear and draw video frame
        this.previewCtx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
        
        // Draw mirrored video
        this.previewCtx.save();
        this.previewCtx.scale(-1, 1);
        this.previewCtx.drawImage(
            this.video,
            -this.previewCanvas.width, 0,
            this.previewCanvas.width, this.previewCanvas.height
        );
        this.previewCtx.restore();
        
        // Draw face box if detected
        if (detection) {
            const box = detection.detection.box;
            const scaleX = this.previewCanvas.width / this.video.videoWidth;
            const scaleY = this.previewCanvas.height / this.video.videoHeight;
            
            // Mirror the x coordinate
            const mirroredX = this.previewCanvas.width - (box.x * scaleX) - (box.width * scaleX);
            
            this.previewCtx.strokeStyle = '#00ffaa';
            this.previewCtx.lineWidth = 2;
            this.previewCtx.strokeRect(
                mirroredX,
                box.y * scaleY,
                box.width * scaleX,
                box.height * scaleY
            );
            
            // Draw corner accents
            const cornerSize = 10;
            this.previewCtx.lineWidth = 3;
            
            // Top-left
            this.previewCtx.beginPath();
            this.previewCtx.moveTo(mirroredX, box.y * scaleY + cornerSize);
            this.previewCtx.lineTo(mirroredX, box.y * scaleY);
            this.previewCtx.lineTo(mirroredX + cornerSize, box.y * scaleY);
            this.previewCtx.stroke();
            
            // Top-right
            this.previewCtx.beginPath();
            this.previewCtx.moveTo(mirroredX + box.width * scaleX - cornerSize, box.y * scaleY);
            this.previewCtx.lineTo(mirroredX + box.width * scaleX, box.y * scaleY);
            this.previewCtx.lineTo(mirroredX + box.width * scaleX, box.y * scaleY + cornerSize);
            this.previewCtx.stroke();
            
            // Bottom-left
            this.previewCtx.beginPath();
            this.previewCtx.moveTo(mirroredX, (box.y + box.height) * scaleY - cornerSize);
            this.previewCtx.lineTo(mirroredX, (box.y + box.height) * scaleY);
            this.previewCtx.lineTo(mirroredX + cornerSize, (box.y + box.height) * scaleY);
            this.previewCtx.stroke();
            
            // Bottom-right
            this.previewCtx.beginPath();
            this.previewCtx.moveTo(mirroredX + box.width * scaleX - cornerSize, (box.y + box.height) * scaleY);
            this.previewCtx.lineTo(mirroredX + box.width * scaleX, (box.y + box.height) * scaleY);
            this.previewCtx.lineTo(mirroredX + box.width * scaleX, (box.y + box.height) * scaleY - cornerSize);
            this.previewCtx.stroke();
        }
    }
    
    /**
     * Update face indicator UI
     */
    updateFaceIndicator(detected) {
        if (this.faceIndicator) {
            if (detected) {
                this.faceIndicator.textContent = 'Face detected';
                this.faceIndicator.classList.add('detected');
            } else {
                this.faceIndicator.textContent = 'No face detected';
                this.faceIndicator.classList.remove('detected');
            }
        }
    }
    
    /**
     * Get current emotions
     */
    getEmotions() {
        return { ...this.emotions };
    }
    
    /**
     * Get dominant emotion
     */
    getDominantEmotion() {
        return {
            emotion: this.dominantEmotion,
            confidence: this.dominantConfidence
        };
    }
    
    /**
     * Check if face is currently detected
     */
    isFaceDetected() {
        return this.faceDetected;
    }
    
    /**
     * Linear interpolation helper
     */
    lerp(start, end, factor) {
        return start + (end - start) * factor;
    }
    
    /**
     * Cleanup
     */
    destroy() {
        this.stop();
        
        if (this.video && this.video.srcObject) {
            this.video.srcObject.getTracks().forEach(track => track.stop());
        }
    }
}

// Export for use in other modules
window.EmotionDetector = EmotionDetector;
