import { getHumanReadableError } from './errorHelper';

describe('getHumanReadableError', () => {
  it('distinguishes failed login from an expired session', () => {
    const loginError = {
      response: {
        status: 401,
        data: { message: 'Password does not match' },
      },
      config: { url: 'http://localhost:5000/api/v1/auth/login' },
    };
    const sessionError = {
      response: {
        status: 401,
        data: { message: 'You are not authorized' },
      },
      config: { url: 'http://localhost:5000/api/v1/tasks' },
    };

    expect(getHumanReadableError(loginError).title).toBe('Login Failed');
    expect(getHumanReadableError(sessionError).title).toBe('Session Expired');
  });

  it('maps network errors to a friendly message', () => {
    const result = getHumanReadableError({ code: 'ERR_NETWORK', message: 'Network Error' });
    expect(result.title).toBe('Server Unreachable');
  });
});
