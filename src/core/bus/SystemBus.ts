export class SystemBus {
  publish(topic: string, payload: any): void {
    console.log(`[SYSTEM_BUS] ${topic}:`, payload);
  }
}
