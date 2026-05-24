import { EventEmitter } from 'events';

class AppEventEmitter extends EventEmitter {}

declare global {
  // eslint-disable-next-line no-var
  var appEmitter: AppEventEmitter | undefined;
}

if (!global.appEmitter) {
  global.appEmitter = new AppEventEmitter();
}

export const appEmitter = global.appEmitter;
export const UPDATE_EVENT = 'providers_update';
