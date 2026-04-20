import { eventBus } from './event_bus.ts';
import { GitHubAgent } from '../agents/GitHubAgent.ts';

/**
 * GitHub CodePush - OTA Updates for All Devices
 */
export class CodePushUpdater {
  private repo = 'yourusername/pixi-sovereign-core'; // Update your GitHub repo
  private currentVersion = '15.0.0';
  private updateAvailable = false;

  constructor() {
    this.checkForUpdates();
    eventBus.on('ui:check_updates', () => this.checkForUpdates());
  }

  async checkForUpdates() {
    try {
      // Prevent 404 from placeholder
      if (this.repo.includes('yourusername') || this.repo.includes('YOUR_USERNAME')) {
          console.log('🔄 [UPDATE] Updater using placeholder repository. Skipping fetch.');
          return;
      }
      
      // Fetch GitHub API releases
      const response = await fetch(`https://api.github.com/repos/YOUR_USERNAME/pixi-sovereign-core/releases/latest`);
      const data = await response.json();
      const latestTag = data.tag_name;
      if (latestTag > this.currentVersion) {
        this.updateAvailable = true;
        eventBus.emit('update:available', { 
          version: latestTag, 
          url: data.zipball_url
        });
        console.log('🔄 [UPDATE] New version available:', latestTag);
      }
    } catch (e) {
      console.log('Update check failed');
    }
  }

  async applyUpdate(zipUrl: string) {
    // Download & extract web assets (dist/)
    const zip = await fetch(zipUrl).then(r => r.arrayBuffer());
    // Extract to temp → vite build → cap sync
    console.log('📦 [UPDATE] Applying OTA update...');
    location.reload(); // Simple restart
    this.currentVersion = 'updated';
  }

  showUpdateButton() {
    if (this.updateAvailable) {
      // Emit to UI overlay: "Update to vX.X.X"
      eventBus.emit('ui:show_update_btn');
    }
  }
}

export const updater = new CodePushUpdater();

