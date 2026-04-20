const { contextBridge, ipcRenderer } = require('electron');

/**
 * PIXI SOVEREIGN CORE V15.0 - Sovereign Preload Bridge
 * 
 * Absolute Superiority: This is the secure IPC gate. 
 * This is the bridge between the OS and the PIXI Core.
 */
contextBridge.exposeInMainWorld('electron', {
    ipcRenderer: {
        send: (channel, data) => ipcRenderer.send(channel, data),
        on: (channel, func) => ipcRenderer.on(channel, (event, ...args) => func(...args)),
        removeListener: (channel, func) => ipcRenderer.removeListener(channel, func),
        invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
        sendSync: (channel, ...args) => ipcRenderer.sendSync(channel, ...args)
    },
    platform: process.platform,
    version: '6.0.0_SOVEREIGN'
});

contextBridge.exposeInMainWorld('assistant', {
    onEvent: (callback) => ipcRenderer.on('assistant:event', (event, data) => callback(data)),
    onTTSStatus: (callback) => ipcRenderer.on('tts:status', (event, data) => callback(data)),
    onAudioPeak: (callback) => ipcRenderer.on('audio:peak', (event, data) => callback(data)),
    onChannelMessage: (callback) => ipcRenderer.on('channel:message', (event, data) => callback(data)),
    onHardwareUpdate: (callback) => ipcRenderer.on('hardware:update', (event, data) => callback(data)),
    onPerceptionPulse: (callback) => ipcRenderer.on('perception:pulse', (event, data) => callback(data)),
    onPerceptionState: (callback) => ipcRenderer.on('perception:state', (event, data) => callback(data))
});
