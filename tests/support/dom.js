// What jsdom lacks and the Radix primitives of components/ui call. Nothing is laid out in jsdom, so no size ever changes: an
// observer that reports nothing is exact.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
