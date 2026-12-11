import "@testing-library/jest-dom/vitest";

// jsdom has no IntersectionObserver — the Reveal wrapper (and anything
// framer-motion based) needs a stub in component tests.
class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
window.IntersectionObserver =
  window.IntersectionObserver ??
  (IntersectionObserverStub as unknown as typeof IntersectionObserver);

window.matchMedia =
  window.matchMedia ??
  ((query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {
        return false;
      },
    }) as MediaQueryList);
