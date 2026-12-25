import request from 'supertest';
import app from '../../../app';
import { AuthService } from './auth.service';
import { AppError } from '../../shared/AppError';

// Mock the service so we don't need a real DB for integration test
jest.mock('./auth.service');

describe('Auth Integration Tests', () => {
  describe('POST /api/v1/auth/login', () => {
    it('should return 200 and accessToken on successful login', async () => {
      (AuthService.loginUser as jest.Mock).mockResolvedValue({
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
      });

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('accessToken', 'mock-access-token');
      expect(response.header['set-cookie']).toBeDefined();
    });

    it('should return 401 when credentials are invalid', async () => {
      (AuthService.loginUser as jest.Mock).mockRejectedValue(
        AppError.unauthorized('User does not exist')
      );

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'wrong@example.com',
          password: 'password123',
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('User does not exist');
    });

    it('should return 400 for invalid request body', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'not-an-email',
          password: 'password123',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(AuthService.loginUser).not.toHaveBeenCalled();
    });

    it('should hide internal messages for unexpected errors', async () => {
      (AuthService.loginUser as jest.Mock).mockRejectedValue(
        new Error('Sensitive database detail')
      );

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123',
        });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Something went wrong! Please try again.');
      expect(response.body.message).not.toContain('Sensitive database detail');
    });
  });
});
