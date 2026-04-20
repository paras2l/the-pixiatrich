import React from 'react';
import ReactDOM from 'react-dom/client';
import * as PIXI from 'pixi.js';
import App from './App.tsx';
import './index.css';

import { process as processShim } from './core/system/node-compat.ts';

// Prime the globals for legacy shims, plugins, and Vite compatibility
if (typeof window !== 'undefined') {
	(window as any).PIXI = PIXI;
    (window as any).process = processShim;
}
// import { PixiOS } from './index.ts'; // REMOVED TO BREAK STATIC TREE
// import { startupNexus as PixiOS } from './heartbeat/life/startup_nexus.ts'; 

// Initialize the Sovereign Core before rendering the UI
async function boot() {
	console.log('🚀 [BOOT] Initializing Sovereign Ecosystem...');
	try {
		const { startupNexus: PixiOS } = await import('./heartbeat/life/startup_nexus.ts');
		const alive = await PixiOS.wake();
		if (alive) {
			console.log('✅ [BOOT] Sovereign Core ONLINE.');
		} else {
			console.warn('⚠️ [BOOT] Sovereign Core failed to wake properly, continuing to UI...');
		}
	} catch (err) {
		console.error('❌ [BOOT] Critical error during wake sequence:', err);
	}

	ReactDOM.createRoot(document.getElementById('root')!).render(
		<React.StrictMode>
			<App />
		</React.StrictMode>
	);
}

boot();
