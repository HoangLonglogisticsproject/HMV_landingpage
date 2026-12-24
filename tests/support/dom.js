// No unit test has a network: a `fetch` without a double fails, so no test can deliver an inquiry (tests/README.md).
globalThis.fetch = async input => {
  throw new Error(`Unit tests have no network: ${input?.url ?? input}`);
};

// What jsdom lacks and the Radix primitives of components/ui call. Nothing is laid out in jsdom, so no size ever changes: an
// observer that reports nothing is exact.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
