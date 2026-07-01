import * as authService from '../services/auth';

jest.mock('../models/db', () => ({
  __esModule: true,
  default: {
    fn: {
      now: jest.fn().mockReturnValue('NOW()'),
    },
    raw: jest.fn(),
  },
}));

describe('Auth Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateToken', () => {
    it('should generate a valid JWT token', () => {
      const user = {
        id: '123',
        email: 'test@example.com',
        name: 'Test User',
        role: 'user',
        password: 'hashed',
        created_at: new Date(),
        updated_at: new Date(),
      };

      const token = authService.generateToken(user);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });
  });

  describe('verifyToken', () => {
    it('should verify a valid token', () => {
      const user = {
        id: '123',
        email: 'test@example.com',
        name: 'Test User',
        role: 'user',
        password: 'hashed',
        created_at: new Date(),
        updated_at: new Date(),
      };

      const token = authService.generateToken(user);
      const decoded = authService.verifyToken(token);

      expect(decoded.id).toBe(user.id);
      expect(decoded.email).toBe(user.email);
      expect(decoded.role).toBe(user.role);
    });

    it('should throw error for invalid token', () => {
      expect(() => {
        authService.verifyToken('invalid-token');
      }).toThrow();
    });
  });
});
