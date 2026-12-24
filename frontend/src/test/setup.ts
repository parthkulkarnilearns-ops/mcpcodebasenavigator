import "@testing-library/jest-dom/vitest";

// Minimal ResizeObserver mock for Recharts inside jsdom
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver = ResizeObserverMock;
