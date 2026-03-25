// 音频系统
class AudioSystem {
    constructor() {
        this.audioContext = null;
        this.backgroundMusic = null;
        this.isMuted = false;
        this.initialized = false;
    }

    // 初始化音频系统
    async init() {
        if (this.initialized) return;

        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

            // 创建背景音乐
            this.backgroundMusic = await this.createBackgroundMusic();
            this.backgroundMusic.loop = true;
            this.backgroundMusic.volume = 0.3;

            this.initialized = true;
        } catch (error) {
            console.log('音频系统初始化失败:', error);
        }
    }

    // 创建背景音乐（合成赛博朋克风格的电子音乐）
    async createBackgroundMusic() {
        const bufferSize = 2 * this.audioContext.sampleRate;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);

        // 创建赛博朋克风格的电子音乐序列
        const patterns = [
            [440, 523, 659, 523], // 主旋律
            [659, 784, 988, 784],
            [523, 659, 784, 659],
            [440, 554, 659, 554],
            [330, 440, 554, 440],
            [262, 330, 440, 330],
        ];

        const sampleRate = this.audioContext.sampleRate;
        const beatsPerSecond = 2;
        const samplesPerBeat = sampleRate / beatsPerSecond;

        for (let i = 0; i < bufferSize; i++) {
            const patternIndex = Math.floor(i / (samplesPerBeat * 4)) % patterns.length;
            const beatIndex = Math.floor((i % (samplesPerBeat * 4)) / samplesPerBeat);

            const freq = patterns[patternIndex][beatIndex];
            const t = i / sampleRate;

            // 混合多个波形创造丰富的电子音效
            let sample = 0;
            sample += 0.4 * Math.sin(2 * Math.PI * freq * t);
            sample += 0.2 * Math.sin(2 * Math.PI * freq * 2 * t);
            sample += 0.1 * Math.sin(2 * Math.PI * freq * 4 * t);
            sample += 0.3 * Math.sin(2 * Math.PI * freq * 0.5 * t);

            // 添加滤波器效果
            sample *= (1 + 0.5 * Math.sin(2 * Math.PI * 0.5 * t));

            // 包络线
            const beatPhase = (i % samplesPerBeat) / samplesPerBeat;
            const envelope = Math.sin(Math.PI * beatPhase) * Math.pow(1 - beatPhase, 0.3);

            data[i] = sample * envelope * 0.3;
        }

        return buffer;
    }

    // 播放背景音乐
    playBackgroundMusic() {
        if (!this.initialized || this.isMuted) return;

        // 停止之前的背景音乐
        this.stopBackgroundMusic();

        const source = this.audioContext.createBufferSource();
        source.buffer = this.backgroundMusic;
        source.connect(this.audioContext.destination);
        source.start(0);

        this.backgroundMusicSource = source;
        console.log('背景音乐已播放');
    }

    // 停止背景音乐
    stopBackgroundMusic() {
        if (this.backgroundMusicSource) {
            try {
                this.backgroundMusicSource.stop();
            } catch (e) {}
            this.backgroundMusicSource = null;
        }
    }

    // 创建音效
    createTone(frequency, duration, type = 'sine', volume = 0.3) {
        if (!this.initialized || this.isMuted) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);

        gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + duration);
    }

    // 按键音效
    playKeyPress() {
        this.createTone(220, 0.15, 'sine', 0.15);
        setTimeout(() => {
            this.createTone(165, 0.1, 'triangle', 0.1);
        }, 30);
    }

    // 消除音效
    playLineClear(lines) {
        const frequencies = [523, 659, 784, 988]; // C E G C
        for (let i = 0; i < lines; i++) {
            setTimeout(() => {
                this.createTone(frequencies[i % 4], 0.2, 'sine', 0.3);
                this.createTone(frequencies[i % 4] * 1.5, 0.15, 'triangle', 0.15);
            }, i * 80);
        }
    }

    // 游戏结束音效
    playGameOver() {
        const gameOverSequence = [440, 392, 349, 330, 294, 262];
        gameOverSequence.forEach((freq, index) => {
            setTimeout(() => {
                this.createTone(freq, 0.3, 'sawtooth', 0.25);
            }, index * 150);
        });
    }

    // 暂停音效
    playPause() {
        this.createTone(440, 0.3, 'sine', 0.2);
        setTimeout(() => {
            this.createTone(440, 0.3, 'sine', 0.2);
        }, 300);
    }

    // 升级音效
    playLevelUp() {
        const levelUpSequence = [523, 659, 784, 1047];
        levelUpSequence.forEach((freq, index) => {
            setTimeout(() => {
                this.createTone(freq, 0.15, 'sine', 0.25);
                this.createTone(freq * 2, 0.1, 'triangle', 0.15);
            }, index * 100);
        });
    }

    // 四连消特别音效
    playTetris() {
        const tetrisSequence = [523, 659, 784, 1047, 1319];
        tetrisSequence.forEach((freq, index) => {
            setTimeout(() => {
                this.createTone(freq, 0.2, 'sine', 0.3);
                this.createTone(freq * 0.5, 0.25, 'sawtooth', 0.2);
            }, index * 80);
        });

        // 添加额外的和弦
        setTimeout(() => {
            this.createTone(1047, 0.5, 'sine', 0.25);
            this.createTone(1319, 0.4, 'triangle', 0.2);
        }, 400);
    }

    // 方块掉落音效
    playDrop() {
        this.createTone(200, 0.1, 'square', 0.15);
        setTimeout(() => {
            this.createTone(150, 0.15, 'sine', 0.1);
        }, 50);
    }

    // 特殊方块生成音效
    playSpecialPiece() {
        // 魔幻的三音和弦
        this.createTone(523, 0.3, 'sine', 0.2); // C5
        setTimeout(() => {
            this.createTone(659, 0.25, 'triangle', 0.18); // E5
        }, 50);
        setTimeout(() => {
            this.createTone(784, 0.2, 'sine', 0.15); // G5
        }, 100);
    }

    // 切换静音
    toggleMute() {
        this.isMuted = !this.isMuted;
        if (this.isMuted) {
            this.stopBackgroundMusic();
        } else {
            this.playBackgroundMusic();
        }
        return this.isMuted;
    }
}

// 创建全局音频系统实例
const audioSystem = new AudioSystem();
