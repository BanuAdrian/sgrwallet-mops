import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';

const storage = new Map();
const localStorageMock = {
  get length() {
    return storage.size;
  },
  clear() {
    storage.clear();
  },
  getItem(key) {
    return storage.has(String(key)) ? storage.get(String(key)) : null;
  },
  key(index) {
    return [...storage.keys()][index] ?? null;
  },
  removeItem(key) {
    storage.delete(String(key));
  },
  setItem(key, value) {
    storage.set(String(key), String(value));
  }
};

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: localStorageMock
});

beforeEach(() => {
  localStorageMock.clear();
});
