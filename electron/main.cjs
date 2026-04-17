const { app, BrowserWindow, ipcMain, shell, desktopCapturer, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn, exec } = require('child_process');
const os = require('os');
const { createWorker } = require('tesseract.js');

/**
 * PIXI SOVEREIGN CORE V15.0 - Sovereign Main OS Engine
 * 
 * Absolute Superiority: Reconstructed Native Layer.
 * This is the soul of the OS Manifestation.
 */

const isDev = !app.isPackaged;
let mainWindow = null;
let overlayWindow = null;
let ocrWorkerPromise = null;

const systemState = {
    enabled: true,
    wakeWord: 'hey Pixi',
    listening: true,
    activatedUntilMs: 0,
    blindMode: false, // Sentinel Perception Privacy Toggle
    pulseInterval: 5000, // 5-second adaptive peek
    currentSituation: { process: '', title: '' } // Atmospheric Context
};

// --- INITIALIZATION ---

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1366,
        height: 800,
        backgroundColor: '#000000',
        frame: false, // PIXI SOVEREIGN FRAMELESS 🔱
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
        }
    });

    if (isDev) {
        mainWindow.loadURL('http://localhost:5173');
    } else {
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

function createOverlayWindow() {
    if (overlayWindow) return;

    const primary = screen.getPrimaryDisplay().workAreaSize;
    overlayWindow = new BrowserWindow({
        width: 400,
        height: 500,
        x: primary.width - 450,
        y: primary.height - 550,
        transparent: true,
        frame: false,
        alwaysOnTop: true,
        skipTaskbar: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
        }
    });

    overlayWindow.setAlwaysOnTop(true, 'screen-saver');
    overlayWindow.setIgnoreMouseEvents(false);

    if (isDev) {
        overlayWindow.loadURL('http://localhost:5173/overlay');
    } else {
        overlayWindow.loadFile(path.join(__dirname, '../dist/overlay.html'));
    }

    overlayWindow.on('closed', () => {
        overlayWindow = null;
    });
}

// --- RESIDENT VOICE SERVICE (The Always Listening) ---

function speakText(text) {
    if (process.platform !== 'win32') return;
    
    // Broadcast TTS Start for Lip-Sync
    if (overlayWindow) overlayWindow.webContents.send('tts:status', { active: true, text });
    
    const escaped = text.replace(/'/g, "''");
    const script = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.Speak('${escaped}')`;
    const synth = spawn('powershell.exe', ['-NoProfile', '-Command', script], { windowsHide: true });
    
    synth.on('close', () => {
        // Broadcast TTS End
        if (overlayWindow) overlayWindow.webContents.send('tts:status', { active: false });
    });
}

function startBackgroundAssistant() {
    console.log('🎙️ [NATIVE] Igniting Background Assistant Service...');
    
    if (process.platform === 'win32') {
        const script = `
            Add-Type -AssemblyName System.Speech;
            $engine = New-Object System.Speech.Recognition.SpeechRecognitionEngine;
            $engine.SetInputToDefaultAudioDevice();
            $grammar = New-Object System.Speech.Recognition.DictationGrammar;
            $engine.LoadGrammar($grammar);
            Register-ObjectEvent $engine SpeechRecognized -Action {
                param($s, $e)
                Write-Output "TEXT|$($e.Result.Confidence)|$($e.Result.Text)"
            } | Out-Null;
            $engine.RecognizeAsync([System.Speech.Recognition.RecognizeMode]::Multiple);
            while($true) { Start-Sleep 1 }
        `;

        const recognizer = spawn('powershell.exe', ['-NoProfile', '-Command', script], { windowsHide: true });

        recognizer.stdout.on('data', (data) => {
            const line = data.toString().trim();
            if (line.startsWith('TEXT|')) {
                const [_, confidence, transcript] = line.split('|');
                handleTranscript(transcript, parseFloat(confidence));
            }
        });
    }
}

function handleTranscript(text, confidence) {
    const lower = text.toLowerCase();
    
    // Original Wake Word
    if (lower.includes('hey pixi')) {
        speakText("I am here.");
        if (mainWindow) mainWindow.webContents.send('assistant:event', { type: 'wake_word', text });
    }

    // NEW SOS Wake Word
    if (lower.includes('sovereign come out')) {
        speakText("Manifesting now.");
        if (overlayWindow) {
            overlayWindow.show();
        } else {
            createOverlayWindow();
        }
    }

    // --- PERCEPTION PRIVACY COMMANDS (Blind Mode) ---
    if (lower.includes('hey pixi') || lower.includes('hey sovereign')) {
        systemState.blindMode = true;
        speakText("I have blindfolded myself. Your privacy is secure.");
        if (overlayWindow) overlayWindow.webContents.send('perception:state', { blind: true });
    }

    if (lower.includes('pixi mission') || lower.includes('sovereign audit')) {
        systemState.blindMode = false;
        speakText("My eyes are open. I am observing the mission again.");
        if (overlayWindow) overlayWindow.webContents.send('perception:state', { blind: false });
    }
}

// --- DESKTOP VISION (The All-Seeing Eye) ---

async function getOCRWorker() {
    if (!ocrWorkerPromise) {
        ocrWorkerPromise = createWorker('eng');
    }
    return ocrWorkerPromise;
}

ipcMain.handle('vision:capture_ocr', async () => {
    if (systemState.blindMode) return "SYSTEM_BLIND";
    return await executeOCR();
});

async function executeOCR() {
    const primary = screen.getPrimaryDisplay();
    const source = (await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: primary.size.width, height: primary.size.height }
    }))[0];

    if (source) {
        const worker = await getOCRWorker();
        const { data: { text } } = await worker.recognize(source.thumbnail.toPNG());
        return text;
    }
    return "";
}

/**
 * [SENTIENT] ATMOSPHERIC SENSOR
 * Identifies the foreground application and window title.
 */
async function captureForegroundWindow() {
    return new Promise((resolve) => {
        if (process.platform !== 'win32') return resolve({ process: 'unknown', title: 'unknown' });

        const script = `
            Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; using System.Text; public class Win32 { [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount); [DllImport("user32.dll")] public static extern int GetWindowThreadProcessId(IntPtr hWnd, out int processId); }';
            $handle = [Win32]::GetForegroundWindow();
            $targetPid = 0;
            [Win32]::GetWindowThreadProcessId($handle, [ref]$targetPid) | Out-Null;
            $proc = Get-Process -Id $targetPid -ErrorAction SilentlyContinue;
            $title = New-Object System.Text.StringBuilder 256;
            [Win32]::GetWindowText($handle, $title, 256) | Out-Null;
            Write-Output "PROC|$($proc.Name)|TITLE|$($title.ToString())"
        `;

        exec(`powershell.exe -NoProfile -Command "${script.replace(/"/g, '`"')}"`, (err, stdout) => {
            if (err || !stdout) return resolve({ process: 'unknown', title: 'unknown' });
            const parts = stdout.trim().split('|');
            resolve({ process: parts[1] || 'unknown', title: parts[3] || 'unknown' });
        });
    });
}

/**
 * [Sentinel Pattern] ADAPTIVE SCREEN PULSE
 * Every 5 seconds, take a peek and share with the Brain.
 */
function startScreenPulse() {
    setInterval(async () => {
        if (systemState.blindMode) return;
        
        try {
            const [ocr, situation] = await Promise.all([
                executeOCR(),
                captureForegroundWindow()
            ]);

            systemState.currentSituation = situation;

            if (ocr && ocr.length > 10) {
                // Broadcast to brain for 'Self-Realization'
                if (overlayWindow) overlayWindow.webContents.send('perception:pulse', { 
                    text: ocr, 
                    situation: situation,
                    timestamp: Date.now() 
                });
            }
        } catch (e) {
            console.warn('[VISION] Pulse failed:', e.message);
        }
    }, systemState.pulseInterval);
}

// --- SYSTEM CONTROLS ---

ipcMain.on('tts:speak', (event, { text }) => {
    speakText(text);
});

ipcMain.on('system:command', (event, { command, params }) => {
    console.log(`⚙️ [NATIVE] System Command: ${command}`);
    
    switch (command) {
        case 'LOCK':
            exec('rundll32.exe user32.dll,LockWorkStation');
            break;
        case 'VOLUME':
            // Logic for volume control...
            break;
        case 'PERCEPTION_TOGGLE':
            systemState.blindMode = !systemState.blindMode;
            speakText(systemState.blindMode ? "I am now blind." : "I can see you again.");
            if (overlayWindow) overlayWindow.webContents.send('perception:state', { blind: systemState.blindMode });
            break;
    }
});

/**
 * [SENTIENT AUDITOR] NATIVE SCANNER
 * Recursively scans the project directory to identify ghosts.
 */
ipcMain.handle('sys:scan_directory', async (event, { targetPath }) => {
    const fullPath = path.isAbsolute(targetPath) ? targetPath : path.join(app.getAppPath(), targetPath);
    
    // Security: Only allow scanning within the PIXI workspace
    if (!fullPath.includes('pixi')) {
        return { error: 'ACCESS_DENIED: Path outside Sovereign workspace.' };
    }

    const scan = (dir) => {
        let results = [];
        const list = fs.readdirSync(dir);
        list.forEach((file) => {
            const filePath = path.join(dir, file);
            const stat = fs.statSync(filePath);
            if (stat && stat.isDirectory()) {
                if (!['node_modules', '.git', 'dist', 'artifacts', 'brain', '.gemini'].includes(file)) {
                    results = results.concat(scan(filePath));
                }
            } else {
                if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.json') || file.endsWith('.yaml')) {
                    results.push(filePath);
                }
            }
        });
        return results;
    };

    try {
        if (!fs.existsSync(fullPath)) return [];
        return scan(fullPath);
    } catch (e) {
        return { error: e.message };
    }
});

// --- AUDIO PULSE ---

let audioInterval = null;
ipcMain.on('audio:monitor:start', () => {
    if (audioInterval) clearInterval(audioInterval);
    audioInterval = setInterval(async () => {
        if (!overlayWindow) return;
        // Refined peak simulation (High-fidelity spikes for dancing)
        const mockPeak = Math.random() > 0.7 ? (Math.random() * 0.8 + 0.2) : (Math.random() * 0.2); 
        overlayWindow.webContents.send('audio:peak', { level: mockPeak });
    }, 100);
});

ipcMain.on('audio:monitor:stop', () => {
    if (audioInterval) {
        clearInterval(audioInterval);
        audioInterval = null;
    }
});

// --- IPC OVERLAY CONTROLS ---

ipcMain.on('sos:window:move', (event, { x, y }) => {
    if (overlayWindow) overlayWindow.setPosition(x, y);
});

ipcMain.on('sos:window:resize', (event, { width, height }) => {
    if (overlayWindow) {
        overlayWindow.setSize(width, height);
        // Ensure it doesn't go off screen
        overlayWindow.setResizable(true); // Temporarily allow if needed
        overlayWindow.setSize(width, height);
        overlayWindow.setResizable(false);
    }
});

ipcMain.on('sos:window:interaction', (event, ignore) => {
    if (overlayWindow) overlayWindow.setIgnoreMouseEvents(ignore);
});

// --- APP LIFECYCLE ---

app.whenReady().then(() => {
    createWindow();
    startBackgroundAssistant();
    startScreenPulse(); // Start the Sentinel perception heartbeat
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});


