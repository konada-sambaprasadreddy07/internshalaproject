export class Mutex {
  private queue: (() => void)[] = [];
  private locked = false;

  async acquire(): Promise<() => void> {
    return new Promise<() => void>((resolve) => {
      const release = () => {
        if (this.queue.length > 0) {
          const next = this.queue.shift();
          if (next) next();
        } else {
          this.locked = false;
        }
      };

      if (this.locked) {
        this.queue.push(() => resolve(release));
      } else {
        this.locked = true;
        resolve(release);
      }
    });
  }
}

// Global mutex instance to serialize lead allocations in this Node process
// eslint-disable-next-line no-var
declare global {
  // eslint-disable-next-line no-var
  var allocationMutex: Mutex | undefined;
}

if (!global.allocationMutex) {
  global.allocationMutex = new Mutex();
}

export const allocationMutex = global.allocationMutex;
