export class ActivityStore {
  private operations = new Map<symbol, string>();
  private listeners = new Set<() => void>();
  private snapshot = { count: 0, label: '' };
  getSnapshot = () => this.snapshot;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  begin = (label = 'Processing your request…') => {
    const id = Symbol();
    this.operations.set(id, label);
    this.publish();
    return () => {
      if (this.operations.delete(id)) this.publish();
    };
  };
  private publish() {
    this.snapshot = {
      count: this.operations.size,
      label: [...this.operations.values()].at(-1) ?? '',
    };
    this.listeners.forEach((listener) => listener());
  }
}
