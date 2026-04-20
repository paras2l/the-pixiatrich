const { app, BrowserWindow, ipcMain, shell, desktopCapturer, screen, Tray, Menu } = require('electron');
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
    blindMode: false,
    pulseInterval: 500,
    currentSituation: { process: '', title: '' }
};

// ─────────────────────────────────────────────────────────────────
// TRUE 24/7: Register PIXI to start on Windows boot (run once)
// ─────────────────────────────────────────────────────────────────
function registerBootStartup() {
    try {
        app.setLoginItemSettings({
            openAtLogin: true,
            openAsHidden: true, // No window on boot
            name: 'PIXI Sovereign AGI',
            args: ['--hidden', '--daemon']
        });
        console.log('[STARTUP] ✅ PIXI registered for boot startup (hidden).');

        // Write alive heartbeat every 5s (voice_daemon watches this)
        const alivePath = require('path').join(require('os').tmpdir(), 'pixi_main_alive.json');
        setInterval(() => {
            try { fs.writeFileSync(alivePath, JSON.stringify({ lastPing: Date.now() }), 'utf-8'); } catch (e) {}
        }, 5000);

        // Watch IPC file from voice_daemon (reads wake word commands)
        const ipcPath = require('path').join(require('os').tmpdir(), 'pixi_ipc.json');
        setInterval(() => {
            try {
                if (!fs.existsSync(ipcPath)) return;
                const data = JSON.parse(fs.readFileSync(ipcPath, 'utf-8'));
                const age = Date.now() - (data.timestamp || 0);
                if (age < 5000 && data.type === 'WAKE_WORD_TRIGGERED') {
                    console.log('[IPC] Wake word received from daemon:', data.text);
                    fs.unlinkSync(ipcPath); // consume
                    // Ensure overlay is visible for voice output
                    if (!overlayWindow) createOverlayWindow();
                    else if (overlayWindow) overlayWindow.show();
                    // Route to brain
                    const cleanText = data.text.replace(/hey pixi|pixi/gi, '').trim();
                    if (cleanText.length > 2 && mainWindow) {
                        mainWindow.webContents.send('voice:wake_word:detected', { text: cleanText });
                    }
                }
            } catch (e) {}
        }, 1000);
    } catch (e) {
        console.warn('[STARTUP] Boot registration failed:', e.message);
    }
}


// --- INITIALIZATION ---

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1366,
        height: 800,
        backgroundColor: '#000000',
        frame: false, // PIXI SOVEREIGN FRAMELESS
        icon: path.join(__dirname, 'icon.png'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
        }
    });

    // FIXED: Robust Electron Loading v15.1
    const distPath = path.join(__dirname, '../dist/index.html');
    console.log(`🔍 [ELECTRON] Loading from: ${distPath} | Dev: ${isDev}`);
    
    const loadApp = () => {
        if (isDev) {
            mainWindow.loadURL('http://localhost:5173').catch(() => {
                console.warn('⚠️ [ELECTRON] Dev server not found. Falling back to dist...');
                mainWindow.loadFile(distPath);
            });
        } else {
            mainWindow.loadFile(distPath);
        }
    };

    loadApp();

    // Universal error handling & fallback
    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDesc, validatedURL) => {
        if (errorCode === -6) return; // Ignore 'aborted'
        
        console.error(`❌ [ELECTRON] Load FAILED: ${errorDesc} (Code: ${errorCode}) | URL: ${validatedURL}`);
        
        if (validatedURL.startsWith('http')) {
             console.log('🔄 [ELECTRON] Attempting local artifact fallback...');
             mainWindow.loadFile(distPath);
        }
    });
    
    mainWindow.webContents.on('did-finish-load', () => {
        console.log('✅ [ELECTRON] Interface Loaded.');
        if (isDev) mainWindow.webContents.openDevTools({ mode: 'detach' });
    });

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

function speakText(text, persona = 'female') {
    if (process.platform !== 'win32') return;

    // [PIXI NATIVE DELEGATION]
    // The native layer is now silent. We delegate all TTS directly to the High-End React Lexicon Modules.
    if (mainWindow) {
        mainWindow.webContents.send('tts:status', { active: true, text });
        // Instead of running robotic powershell, we emit back into the UI for API rendering.
        mainWindow.webContents.send('system:speak:delegate', { text, persona });
    }
}


/**
 * [PIXI:NATIVE] UNIVERSAL APP FALLBACK
 * Simulates human-like keyboard interaction to launch ANY app via Windows Search.
 * Activated whenever direct shell execution fails.
 */
function manualAppSearch(appName) {
    console.log(`🔍 [OS:FALLBACK] Initiating Visual Manifestation for: ${appName}`);
    
    // 💡 SOVEREIGN FALLBACK: 
    // This script simulates a user moving the mouse to the Search area, 
    // typing the app name, and hitting enter. It meets the "see and click" requirement.
    const script = `
        $wshell = New-Object -ComObject WScript.Shell;
        Add-Type -AssemblyName System.Windows.Forms;
        
        # 🟢 STEP 1: Simulate Mouse Move to Start (Bottom-Left approximately)
        [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point(20, 1050);
        Start-Sleep -Milliseconds 200;
        
        # 🟢 STEP 2: Open Start / Search
        $wshell.SendKeys('^{ESC}'); 
        Start-Sleep -Milliseconds 800;
        
        # 🟢 STEP 3: Human-like typing
        $appName = "${appName}";
        foreach($char in $appName.ToCharArray()) {
            $wshell.SendKeys($char);
            Start-Sleep -Milliseconds 50;
        }
        
        # 🟢 STEP 4: Finalize
        Start-Sleep -Milliseconds 1200;
        $wshell.SendKeys('{ENTER}');
    `;
    exec(`powershell.exe -NoProfile -Command "${script.replace(/"/g, '`"')}"`);
}

function startBackgroundAssistant() {
    console.log('🎙️ [NATIVE] Igniting Background Assistant Service...');
    
    if (process.platform === 'win32') {
        const script = `
            try {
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
                Write-Output "STATUS|READY";
                while($true) { Start-Sleep 1 }
            } catch {
                Write-Output "ERROR|$($_.Exception.Message)";
            }
        `;

        const recognizer = spawn('powershell.exe', ['-NoProfile', '-Command', script], { windowsHide: true });

        recognizer.stdout.on('data', (data) => {
            const line = data.toString().trim();
            if (line.startsWith('TEXT|')) {
                const [_, confidence, transcript] = line.split('|');
                handleTranscript(transcript, parseFloat(confidence));
            } else if (line.startsWith('ERROR|')) {
                console.error('❌ [NATIVE:VOICE] Recognition Error:', line.substring(6));
            } else if (line.startsWith('STATUS|')) {
                console.log('✅ [NATIVE:VOICE] Speech Engine Ready.');
            }
        });

        recognizer.stderr.on('data', (data) => {
            console.warn('⚠️ [NATIVE:VOICE] stderr:', data.toString());
        });
    }
}

function handleTranscript(text, confidence) {
    const lower = text.toLowerCase();
    
    // PATRICH (Male Persona)
    if (lower.includes('hey patrich')) {
        speakText("Manifesting Patrich. Protocol active.", 'male');
        if (mainWindow) mainWindow.webContents.send('assistant:event', { type: 'wake_word', text, persona: 'male' });
    }

    // PIXI (Female Persona)
    if (lower.includes('hey pixi')) {
        speakText("Pixi online. How can I assist?", 'female');
        if (mainWindow) mainWindow.webContents.send('assistant:event', { type: 'wake_word', text, persona: 'female' });
    }

    // NEW SOS Wake Word
    // NEW Blind Mode Toggle
    if (lower.includes('go blind') || lower.includes('blind mode')) {
        speakText("Activating Blind Mode. Perception suppressed.", 'female');
        if (mainWindow) mainWindow.webContents.send('system:command', { command: 'TOGGLE_BLIND', params: { active: true } });
    }
    if (lower.includes('stop blind') || lower.includes('see again')) {
        speakText("Blind Mode disabled. Visual sensors online.", 'female');
        if (mainWindow) mainWindow.webContents.send('system:command', { command: 'TOGGLE_BLIND', params: { active: false } });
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

ipcMain.on('tts:speak', (event, { text, persona }) => {
    speakText(text, persona);
});

// 🌐 SOVEREIGN WEB SEARCH FALLBACK: Open URL in user's default browser
ipcMain.on('system:open_url', (event, { url }) => {
    console.log(`🌐 [ELECTRON] Opening URL in real browser: ${url}`);
    shell.openExternal(url);
});

ipcMain.on('system:command', (event, { command, params }) => {
    console.log(`⚙️ [NATIVE] System Command: ${command}`);
    
    switch (command) {
        case 'LOCK':
            exec('rundll32.exe user32.dll,LockWorkStation');
            break;
        case 'OPEN_APP':
            if (process.platform === 'win32' && params && params.appName) {
                const appName = params.appName.toLowerCase().trim();
                // Comprehensive app name → command map
                const routes = {
                    'discord': 'start "" "%LocalAppData%\\Discord\\Update.exe" --processStart Discord.exe',
                    'whatsapp': 'start shell:AppsFolder\\Microsoft.WhatsApp_8wekyb3d8bbwe!App',
                    'chrome': 'start chrome',
                    'google chrome': 'start chrome',
                    'vscode': 'code',
                    'code': 'code',
                    'visual studio code': 'code',
                    'edge': 'start msedge',
                    'microsoft edge': 'start msedge',
                    'calculator': 'calc',
                    'notepad': 'notepad',
                    'explorer': 'explorer',
                    'file explorer': 'explorer',
                    'file manager': 'explorer',
                    'files': 'explorer',
                    'spotify': 'start spotify',
                    'telegram': 'start "" "%AppData%\\Telegram Desktop\\Telegram.exe"',
                    'vlc': 'start vlc',
                    'terminal': 'start wt',
                    'cmd': 'start cmd',
                    'powershell': 'start powershell',
                    'task manager': 'taskmgr',
                    'settings': 'start ms-settings:',
                    'paint': 'mspaint',
                    'word': 'start winword',
                    'excel': 'start excel',
                    'powerpoint': 'start powerpnt',
                    'zoom': 'start zoom'
                };
                const execCmd = routes[appName];
                if (execCmd) {
                    exec(execCmd, (err) => {
                        if (err) {
                            console.warn(`⚠️ [OS:EXEC] Direct launch failed for "${appName}". Cascading to manual search...`);
                            manualAppSearch(params.appName);
                        }
                    });
                } else {
                    // Unknown app — go straight to visual fallback
                    console.log(`🔍 [OS] Unknown app "${appName}", going to visual search fallback.`);
                    manualAppSearch(params.appName);
                }
            }
            break;
        case 'PLAY_SPOTIFY':
            if (process.platform === 'win32' && params && params.song) {
                const song = params.song;
                console.log(`🎵 [OS:MEDIA] Orchestrating Spotify playback for: ${song}`);
                const script = `
                    $wshell = New-Object -ComObject WScript.Shell;
                    # 🟢 Step 1: Launch Spotify if not open
                    start spotify;
                    Start-Sleep -Seconds 3;
                    
                    # 🟢 Step 2: Focus Spotify
                    $wshell.AppActivate("Spotify");
                    Start-Sleep -Milliseconds 500;
                    
                    # 🟢 Step 3: Search & Play (Ctrl+L focuses search bar in Spotify)
                    $wshell.SendKeys('^l');
                    Start-Sleep -Milliseconds 300;
                    
                    # Clear search (Select all + Backspace)
                    $wshell.SendKeys('^a');
                    $wshell.SendKeys('{BACKSPACE}');
                    
                    # Type song name
                    $songName = "${song}";
                    foreach($char in $songName.ToCharArray()) {
                        $wshell.SendKeys($char);
                        Start-Sleep -Milliseconds 30;
                    }
                    
                    # Hit Enter
                    Start-Sleep -Milliseconds 800;
                    $wshell.SendKeys('{ENTER}');
                    Start-Sleep -Milliseconds 1200;
                    # Usually the first result is selected, hit Enter again to play
                    $wshell.SendKeys('{ENTER}');
                `;
                exec(`powershell.exe -NoProfile -Command "${script.replace(/"/g, '`"')}"`);
            }
            break;
        case 'VOLUME':
            // Logic for volume control...
            break;
        case 'PERCEPTION_TOGGLE':
            systemState.blindMode = params && params.active !== undefined ? params.active : !systemState.blindMode;
            speakText(systemState.blindMode ? "I am now blind." : "I can see you again.");
            if (overlayWindow) overlayWindow.webContents.send('perception:state', { blind: systemState.blindMode });
            break;
    }
});

// --- NATIVE DESKTOP AUTOMATION (Phantom Hands) ---
// Requires: npm install @nut-tree/nut-js
let nutMouse, nutKeyboard, nutStraightTo, nutButton, nutKey;

try {
    const nut = require('@nut-tree/nut-js');
    nutMouse = nut.mouse;
    nutKeyboard = nut.keyboard;
    nutStraightTo = nut.straightTo;
    nutButton = nut.Button;
    nutKey = nut.Key;
    
    // Set default speed
    if (nutMouse) nutMouse.config.mouseSpeed = 2000;
} catch (e) {
    console.warn('⚠️ [MAIN:NUT] nut-js not loaded. Desktop automation disabled.');
}

ipcMain.on('action:desktop:control', async (event, { method, args }) => {
    if (!nutMouse || !nutKeyboard) return;

    try {
        switch (method) {
            case 'move':
                await nutMouse.move(nutStraightTo({ x: args.x, y: args.y }));
                break;
            case 'click':
                const btn = args.button === 'right' ? nutButton.RIGHT : nutButton.LEFT;
                await nutMouse.click(btn);
                break;
            case 'type':
                await nutKeyboard.type(args.text);
                break;
            case 'typeNaturally':
                for (const char of args.text) {
                    await nutKeyboard.type(char);
                    await new Promise(r => setTimeout(r, Math.random() * 20 + 10));
                }
                break;
            case 'pressShortcut':
                const keys = args.keys.split('+').map(k => nutKey[k.trim()] || k.trim());
                await nutKeyboard.pressKey(...keys);
                await nutKeyboard.releaseKey(...keys);
                break;
        }
    } catch (err) {
        console.error('❌ [MAIN:NUT] Automation failed:', err.message);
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

/**
 * [SOVEREIGN] NODE SYNC BRIDGE
 * Supports synchronous filesystem operations for the renderer shim.
 */
ipcMain.on('sys:fs_exists', (event, targetPath) => {
    try {
        event.returnValue = fs.existsSync(targetPath);
    } catch (e) {
        event.returnValue = false;
    }
});

ipcMain.on('sys:fs_readdir', (event, targetPath) => {
    try {
        event.returnValue = fs.readdirSync(targetPath);
    } catch (e) {
        event.returnValue = [];
    }
});

ipcMain.on('sys:fs_read', (event, { path: targetPath, options }) => {
    try {
        event.returnValue = fs.readFileSync(targetPath, options || 'utf8');
    } catch (e) {
        event.returnValue = null;
    }
});

ipcMain.on('sys:fs_stat', (event, targetPath) => {
    try {
        const stats = fs.statSync(targetPath);
        event.returnValue = {
            size: stats.size,
            mtime: stats.mtimeMs,
            isDirectory: stats.isDirectory()
        };
    } catch (e) {
        event.returnValue = null;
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

let tray = null;
app.whenReady().then(() => {
    createWindow();
    startBackgroundAssistant();
    startScreenPulse();
    registerBootStartup(); // Boot startup + daemon IPC watcher

    // Overlay window created IMMEDIATELY at startup (not on demand)
    // This ensures voice output works even when main window is closed
    setTimeout(() => {
        if (!overlayWindow) createOverlayWindow();
    }, 2000);

    // 24/7 Background System Tray
    tray = new Tray(path.join(__dirname, 'icon.png'));
    const contextMenu = Menu.buildFromTemplate([
        { label: 'Open Sovereign OS', click: () => {
            if (mainWindow) {
                mainWindow.show();
            } else {
                createWindow();
            }
        }},
        { label: 'Summon Pixicha', click: () => {
            if (!overlayWindow) createOverlayWindow();
        }},
        { type: 'separator' },
        { label: 'Terminate Kernel', click: () => {
            app.isQuitting = true;
            app.quit();
        }}
    ]);
    
    tray.setToolTip('PIXI SOVEREIGN AGI');
    tray.setContextMenu(contextMenu);
    
    tray.on('double-click', () => {
        if (mainWindow) {
            mainWindow.show();
        } else {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    // Override: Let the OS run in the background (System Tray) until explicit Termination is called.
    console.log('🔄 [SYSTEM] Windows visually closed. Nervous system shifted to Background 24/7 mode.');
    if (process.platform === 'darwin') {
        app.hide();
    }
});


