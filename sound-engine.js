/**
 * ChromaFlow - Sound Engine Module
 * Uses Tone.js for procedural audio generation based on emotions
 */

class SoundEngine {
    constructor() {
        this.isInitialized = false;
        this.isPlaying = false;
        this.isMuted = false;
        this.volume = 0.7;
        
        // Synths
        this.synths = {};
        this.effects = {};
        
        // Current emotion state
        this.currentEmotion = 'neutral';
        this.emotionIntensity = 0;
        
        // Musical scales for different emotions (pentatonic-based)
        this.scales = {
            happy: ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5'],      // Major pentatonic
            sad: ['A3', 'C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5'],        // Minor pentatonic
            angry: ['E3', 'G3', 'A3', 'B3', 'D4', 'E4', 'G4', 'A4'],      // Minor with tension
            surprised: ['C4', 'E4', 'G4', 'B4', 'C5', 'E5', 'G5', 'B5'],  // Bright arpeggio
            fearful: ['D3', 'F3', 'Ab3', 'B3', 'D4', 'F4', 'Ab4', 'B4'], // Diminished
            neutral: ['C4', 'D4', 'F4', 'G4', 'A4', 'C5', 'D5', 'F5']    // Soft modal
        };
        
        // Chord progressions for emotions
        this.chords = {
            happy: [['C4', 'E4', 'G4'], ['G4', 'B4', 'D5'], ['A4', 'C5', 'E5'], ['F4', 'A4', 'C5']],
            sad: [['Am', 'C', 'E'], ['Dm', 'F', 'A'], ['Em', 'G', 'B'], ['Am', 'C', 'E']],
            angry: [['E3', 'G3', 'B3'], ['D3', 'F3', 'A3'], ['C3', 'E3', 'G3'], ['B2', 'D3', 'F3']],
            surprised: [['C4', 'E4', 'G4', 'B4'], ['F4', 'A4', 'C5', 'E5']],
            fearful: [['D3', 'F3', 'Ab3'], ['B3', 'D4', 'F4'], ['Ab3', 'B3', 'D4']],
            neutral: [['C4', 'F4', 'A4'], ['D4', 'G4', 'B4'], ['C4', 'E4', 'G4']]
        };
        
        // Tempo settings per emotion
        this.tempos = {
            happy: 120,
            sad: 60,
            angry: 140,
            surprised: 100,
            fearful: 80,
            neutral: 75
        };
        
        // Loop patterns
        this.patterns = {};
        this.activePatterns = [];
        
        // Scheduled events
        this.scheduledEvents = [];
    }
    
    /**
     * Initialize audio context and instruments
     */
    async init() {
        if (this.isInitialized) return;
        
        try {
            await Tone.start();
            console.log('SoundEngine: Audio context started');
            
            this.createEffects();
            this.createSynths();
            this.createPatterns();
            
            // Set master volume
            Tone.Destination.volume.value = this.volumeToDb(this.volume);
            
            this.isInitialized = true;
            console.log('SoundEngine: Initialized successfully');
            
        } catch (error) {
            console.error('SoundEngine: Initialization failed', error);
            throw error;
        }
    }
    
    /**
     * Create audio effects chain
     */
    createEffects() {
        // Reverb for spaciousness
        this.effects.reverb = new Tone.Reverb({
            decay: 4,
            wet: 0.5
        }).toDestination();
        
        // Delay for ethereal feel
        this.effects.delay = new Tone.FeedbackDelay({
            delayTime: '8n.',
            feedback: 0.3,
            wet: 0.3
        }).connect(this.effects.reverb);
        
        // Chorus for richness
        this.effects.chorus = new Tone.Chorus({
            frequency: 1.5,
            delayTime: 3.5,
            depth: 0.7,
            wet: 0.5
        }).connect(this.effects.delay);
        
        // Filter for emotion color
        this.effects.filter = new Tone.Filter({
            type: 'lowpass',
            frequency: 2000,
            Q: 1
        }).connect(this.effects.chorus);
        
        // Phaser for movement
        this.effects.phaser = new Tone.Phaser({
            frequency: 0.5,
            octaves: 3,
            baseFrequency: 350,
            wet: 0.3
        }).connect(this.effects.filter);
        
        // Tremolo for intensity
        this.effects.tremolo = new Tone.Tremolo({
            frequency: 4,
            depth: 0.5,
            wet: 0
        }).connect(this.effects.phaser);
        this.effects.tremolo.start();
    }
    
    /**
     * Create synthesizers
     */
    createSynths() {
        // Ambient pad synth
        this.synths.pad = new Tone.PolySynth(Tone.Synth, {
            oscillator: {
                type: 'sine'
            },
            envelope: {
                attack: 2,
                decay: 1,
                sustain: 0.8,
                release: 4
            },
            volume: -12
        }).connect(this.effects.tremolo);
        
        // Melodic synth
        this.synths.melody = new Tone.PolySynth(Tone.Synth, {
            oscillator: {
                type: 'triangle'
            },
            envelope: {
                attack: 0.1,
                decay: 0.3,
                sustain: 0.4,
                release: 1.5
            },
            volume: -15
        }).connect(this.effects.tremolo);
        
        // Bass synth
        this.synths.bass = new Tone.MonoSynth({
            oscillator: {
                type: 'sawtooth'
            },
            envelope: {
                attack: 0.5,
                decay: 0.5,
                sustain: 0.6,
                release: 2
            },
            filterEnvelope: {
                attack: 0.2,
                decay: 0.3,
                sustain: 0.5,
                release: 1,
                baseFrequency: 100,
                octaves: 2
            },
            volume: -20
        }).connect(this.effects.filter);
        
        // Pluck synth for accents
        this.synths.pluck = new Tone.PluckSynth({
            attackNoise: 1,
            dampening: 4000,
            resonance: 0.9,
            volume: -18
        }).connect(this.effects.delay);
        
        // Bell synth for highlights
        this.synths.bell = new Tone.MetalSynth({
            frequency: 200,
            envelope: {
                attack: 0.001,
                decay: 1.4,
                release: 0.2
            },
            harmonicity: 5.1,
            modulationIndex: 32,
            resonance: 4000,
            octaves: 1.5,
            volume: -25
        }).connect(this.effects.reverb);
        
        // Noise for texture
        this.synths.noise = new Tone.NoiseSynth({
            noise: {
                type: 'pink'
            },
            envelope: {
                attack: 2,
                decay: 1,
                sustain: 0.5,
                release: 3
            },
            volume: -35
        }).connect(this.effects.filter);
    }
    
    /**
     * Create musical patterns
     */
    createPatterns() {
        // These will be created dynamically based on emotion
    }
    
    /**
     * Start playing
     */
    start() {
        if (!this.isInitialized || this.isPlaying) return;
        
        Tone.Transport.start();
        this.isPlaying = true;
        
        // Start ambient drone
        this.startAmbient();
        
        console.log('SoundEngine: Started');
    }
    
    /**
     * Stop playing
     */
    stop() {
        if (!this.isPlaying) return;
        
        // Clear all scheduled events
        this.scheduledEvents.forEach(id => Tone.Transport.clear(id));
        this.scheduledEvents = [];
        
        // Release all synths
        Object.values(this.synths).forEach(synth => {
            if (synth.releaseAll) {
                synth.releaseAll();
            } else if (synth.triggerRelease) {
                synth.triggerRelease();
            }
        });
        
        Tone.Transport.stop();
        this.isPlaying = false;
        
        console.log('SoundEngine: Stopped');
    }
    
    /**
     * Start ambient soundscape
     */
    startAmbient() {
        // Play initial chord
        const chords = this.chords[this.currentEmotion];
        if (chords && chords.length > 0) {
            this.synths.pad.triggerAttack(chords[0], Tone.now(), 0.3);
        }
        
        // Start ambient evolution
        this.evolveAmbient();
    }
    
    /**
     * Evolve ambient sounds over time
     */
    evolveAmbient() {
        if (!this.isPlaying) return;
        
        const scale = this.scales[this.currentEmotion];
        const tempo = this.tempos[this.currentEmotion];
        
        // Update transport tempo
        Tone.Transport.bpm.rampTo(tempo, 2);
        
        // Schedule melodic phrases
        const phraseInterval = (60 / tempo) * 4 * 1000; // 4 beats in ms
        
        const melodyLoop = setInterval(() => {
            if (!this.isPlaying || this.isMuted) {
                clearInterval(melodyLoop);
                return;
            }
            
            this.playMelodicPhrase(scale);
        }, phraseInterval);
        
        // Schedule ambient chord changes
        const chordInterval = (60 / tempo) * 8 * 1000; // 8 beats
        
        const chordLoop = setInterval(() => {
            if (!this.isPlaying || this.isMuted) {
                clearInterval(chordLoop);
                return;
            }
            
            this.playChordChange();
        }, chordInterval);
        
        // Random accents
        const accentLoop = setInterval(() => {
            if (!this.isPlaying || this.isMuted) {
                clearInterval(accentLoop);
                return;
            }
            
            if (Math.random() < 0.3) {
                this.playAccent(scale);
            }
        }, 2000);
    }
    
    /**
     * Play a melodic phrase based on emotion
     */
    playMelodicPhrase(scale) {
        if (this.isMuted) return;
        
        const numNotes = 3 + Math.floor(Math.random() * 4);
        const now = Tone.now();
        const noteLength = 0.2 + Math.random() * 0.3;
        
        for (let i = 0; i < numNotes; i++) {
            const note = scale[Math.floor(Math.random() * scale.length)];
            const time = now + i * noteLength;
            const velocity = 0.2 + Math.random() * 0.3 * this.emotionIntensity;
            
            this.synths.melody.triggerAttackRelease(note, '8n', time, velocity);
        }
    }
    
    /**
     * Play chord progression change
     */
    playChordChange() {
        if (this.isMuted) return;
        
        const chords = this.chords[this.currentEmotion];
        if (!chords || chords.length === 0) return;
        
        // Release current chord
        this.synths.pad.releaseAll();
        
        // Pick next chord
        const chord = chords[Math.floor(Math.random() * chords.length)];
        const velocity = 0.2 + this.emotionIntensity * 0.2;
        
        // Play new chord
        setTimeout(() => {
            if (this.isPlaying && !this.isMuted) {
                this.synths.pad.triggerAttack(chord, Tone.now(), velocity);
            }
        }, 500);
    }
    
    /**
     * Play accent sound
     */
    playAccent(scale) {
        if (this.isMuted) return;
        
        const note = scale[Math.floor(Math.random() * scale.length)];
        
        if (Math.random() < 0.5) {
            this.synths.pluck.triggerAttackRelease(note, '4n', Tone.now(), 0.3);
        } else {
            this.synths.bell.triggerAttackRelease(note, '8n', Tone.now(), 0.2);
        }
    }
    
    /**
     * Update emotion state
     */
    setEmotion(emotion, intensity) {
        if (emotion === this.currentEmotion && Math.abs(intensity - this.emotionIntensity) < 0.1) {
            return;
        }
        
        const previousEmotion = this.currentEmotion;
        this.currentEmotion = emotion;
        this.emotionIntensity = intensity;
        
        // Update filter based on emotion
        this.updateFilterForEmotion(emotion, intensity);
        
        // Update effects
        this.updateEffectsForEmotion(emotion, intensity);
        
        // Transition chord if emotion changed significantly
        if (previousEmotion !== emotion && this.isPlaying) {
            this.playChordChange();
        }
        
        console.log(`SoundEngine: Emotion set to ${emotion} (${(intensity * 100).toFixed(0)}%)`);
    }
    
    /**
     * Update filter settings for emotion
     */
    updateFilterForEmotion(emotion, intensity) {
        const filterSettings = {
            happy: { frequency: 3000 + intensity * 2000, Q: 0.5 },
            sad: { frequency: 800 + intensity * 500, Q: 2 },
            angry: { frequency: 1500 + intensity * 3000, Q: 3 },
            surprised: { frequency: 4000 + intensity * 2000, Q: 1 },
            fearful: { frequency: 600 + intensity * 400, Q: 4 },
            neutral: { frequency: 2000, Q: 1 }
        };
        
        const settings = filterSettings[emotion] || filterSettings.neutral;
        
        this.effects.filter.frequency.rampTo(settings.frequency, 2);
        this.effects.filter.Q.rampTo(settings.Q, 2);
    }
    
    /**
     * Update effects based on emotion
     */
    updateEffectsForEmotion(emotion, intensity) {
        // Reverb
        const reverbWet = {
            happy: 0.3,
            sad: 0.7,
            angry: 0.2,
            surprised: 0.4,
            fearful: 0.8,
            neutral: 0.5
        };
        this.effects.reverb.wet.rampTo(reverbWet[emotion] || 0.5, 1);
        
        // Delay
        const delayWet = {
            happy: 0.2,
            sad: 0.4,
            angry: 0.1,
            surprised: 0.5,
            fearful: 0.6,
            neutral: 0.3
        };
        this.effects.delay.wet.rampTo(delayWet[emotion] || 0.3, 1);
        
        // Tremolo intensity for anger/fear
        if (emotion === 'angry' || emotion === 'fearful') {
            this.effects.tremolo.wet.rampTo(intensity * 0.5, 1);
            this.effects.tremolo.frequency.rampTo(4 + intensity * 6, 1);
        } else {
            this.effects.tremolo.wet.rampTo(0, 1);
        }
        
        // Phaser for surprised
        if (emotion === 'surprised') {
            this.effects.phaser.wet.rampTo(0.5 + intensity * 0.3, 1);
        } else {
            this.effects.phaser.wet.rampTo(0.2, 1);
        }
    }
    
    /**
     * Play emotion burst (triggered by high intensity)
     */
    playEmotionBurst(emotion) {
        if (this.isMuted || !this.isPlaying) return;
        
        const scale = this.scales[emotion];
        const now = Tone.now();
        
        // Quick ascending arpeggio
        scale.slice(0, 5).forEach((note, i) => {
            this.synths.pluck.triggerAttackRelease(note, '16n', now + i * 0.08, 0.5);
        });
        
        // Bell accent on top
        setTimeout(() => {
            const topNote = scale[scale.length - 1];
            this.synths.bell.triggerAttackRelease(topNote, '4n', Tone.now(), 0.3);
        }, 400);
    }
    
    /**
     * Set volume
     */
    setVolume(value) {
        this.volume = value;
        Tone.Destination.volume.value = this.volumeToDb(value);
    }
    
    /**
     * Toggle mute
     */
    toggleMute() {
        this.isMuted = !this.isMuted;
        
        if (this.isMuted) {
            Tone.Destination.volume.value = -Infinity;
        } else {
            Tone.Destination.volume.value = this.volumeToDb(this.volume);
        }
        
        return this.isMuted;
    }
    
    /**
     * Set mute state
     */
    setMute(muted) {
        this.isMuted = muted;
        
        if (this.isMuted) {
            Tone.Destination.volume.value = -Infinity;
        } else {
            Tone.Destination.volume.value = this.volumeToDb(this.volume);
        }
    }
    
    /**
     * Convert linear volume to dB
     */
    volumeToDb(value) {
        if (value <= 0) return -Infinity;
        return 20 * Math.log10(value) - 6; // -6 to avoid clipping
    }
    
    /**
     * Get frequency data for visualization
     */
    getFrequencyData() {
        // This would require an analyser node
        // For now, return simulated data based on emotion
        const intensity = this.emotionIntensity;
        const data = new Array(64).fill(0).map((_, i) => {
            const base = Math.sin(i * 0.1 + Date.now() * 0.001) * 0.5 + 0.5;
            return base * intensity * 255;
        });
        return data;
    }
    
    /**
     * Cleanup
     */
    destroy() {
        this.stop();
        
        // Dispose synths
        Object.values(this.synths).forEach(synth => {
            if (synth.dispose) synth.dispose();
        });
        
        // Dispose effects
        Object.values(this.effects).forEach(effect => {
            if (effect.dispose) effect.dispose();
        });
        
        console.log('SoundEngine: Destroyed');
    }
}

// Export for use in other modules
window.SoundEngine = SoundEngine;
