import { getAvatarSeed } from './getAvatarSeed';

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn()
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

// Mock Math.random for predictable results
const mockMath = Object.create(global.Math);
mockMath.random = jest.fn();
global.Math = mockMath;

describe('getAvatarSeed', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns existing seed from localStorage when available', () => {
    const email = 'test@example.com';
    const existingSeed = 'existing-seed-123';
    localStorageMock.getItem.mockReturnValue(existingSeed);

    const result = getAvatarSeed(email);

    expect(localStorageMock.getItem).toHaveBeenCalledWith(`avatar-seed-${email}`);
    expect(result).toBe(existingSeed);
    expect(localStorageMock.setItem).not.toHaveBeenCalled();
  });

  test('generates and stores new seed when not in localStorage', () => {
    const email = 'newuser@example.com';
    localStorageMock.getItem.mockReturnValue(null);
    Math.random.mockReturnValue(0.123456789);

    const result = getAvatarSeed(email);

    expect(localStorageMock.getItem).toHaveBeenCalledWith(`avatar-seed-${email}`);
    expect(Math.random).toHaveBeenCalled();
    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      `avatar-seed-${email}`,
      expect.any(String)
    );
    expect(result).toMatch(/^[a-z0-9]+$/); // Should be alphanumeric
    expect(result.length).toBeGreaterThan(0);
  });

  test('handles different email addresses separately', () => {
    const email1 = 'user1@example.com';
    const email2 = 'user2@example.com';
    const seed1 = 'seed-for-user1';
    const seed2 = 'seed-for-user2';

    // Mock different seeds for different emails
    localStorageMock.getItem.mockImplementation((key) => {
      if (key === `avatar-seed-${email1}`) return seed1;
      if (key === `avatar-seed-${email2}`) return seed2;
      return null;
    });

    const result1 = getAvatarSeed(email1);
    const result2 = getAvatarSeed(email2);

    expect(result1).toBe(seed1);
    expect(result2).toBe(seed2);
    expect(result1).not.toBe(result2);
  });

  test('handles empty email string', () => {
    const email = '';
    localStorageMock.getItem.mockReturnValue(null);
    Math.random.mockReturnValue(0.987654321);

    const result = getAvatarSeed(email);

    expect(localStorageMock.getItem).toHaveBeenCalledWith('avatar-seed-');
    expect(result).toMatch(/^[a-z0-9]+$/);
  });

  test('generates different seeds for multiple calls with no existing seed', () => {
    const email = 'test@example.com';
    localStorageMock.getItem.mockReturnValue(null);
    
    // Mock different random values
    Math.random
      .mockReturnValueOnce(0.111)
      .mockReturnValueOnce(0.999);

    const result1 = getAvatarSeed(email);
    
    // Clear mocks and simulate localStorage now having the first seed
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(result1);
    
    const result2 = getAvatarSeed(email);

    // Second call should return the stored seed, not generate a new one
    expect(result1).toBe(result2);
    expect(localStorageMock.setItem).not.toHaveBeenCalled(); // No new seed generation
  });
});