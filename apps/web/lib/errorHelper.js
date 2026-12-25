import Swal from 'sweetalert2';

/**
 * Converts raw backend/Prisma/network errors into clean, human-readable messages.
 */
export function getHumanReadableError(error) {
  if (!error) return { title: 'Something Went Wrong', message: 'An unexpected error occurred. Please try again.' };

  // Network / Server unreachable
  if (error.code === 'ERR_NETWORK' || error.message === 'Network Error' || !error.response) {
    return {
      title: 'Server Unreachable',
      message: 'Could not connect to the backend server. Please check your internet connection or make sure the server is running.',
    };
  }

  if (error.code === 'ECONNABORTED') {
    return {
      title: 'Request Timed Out',
      message: 'The server took too long to respond. Please try again.',
    };
  }

  const status = error.response?.status;
  const rawMessage = String(error.response?.data?.message || error.message || '');
  const lower = rawMessage.toLowerCase();

  // Sanitize any raw Prisma / DB messages if they ever slip through
  if (
    lower.includes('p1001') ||
    lower.includes("can't reach database server") ||
    lower.includes('prismaclientinitializationerror')
  ) {
    return {
      title: 'Database Connection Issue',
      message: 'Unable to reach the database server right now. Please check your internet/database connection and try again.',
    };
  }

  if (lower.includes('prisma') || lower.includes('invocation in')) {
    return {
      title: 'Database Error',
      message: 'We encountered a problem saving or loading data. Please try again in a moment.',
    };
  }

  if (status === 401) {
    const isLoginAttempt = String(error.config?.url || '').includes('/auth/login');
    return {
      title: isLoginAttempt ? 'Login Failed' : 'Session Expired',
      message: rawMessage || (isLoginAttempt ? 'Invalid email or password.' : 'Please log in again to continue.'),
    };
  }

  if (status === 403) {
    return {
      title: 'Access Denied',
      message: rawMessage || 'You do not have permission to perform this action.',
    };
  }

  if (status === 404) {
    return {
      title: 'Not Found',
      message: rawMessage || 'The requested resource could not be found.',
    };
  }

  if (status === 503) {
    return {
      title: 'Service Unavailable',
      message: rawMessage || 'The service is temporarily unavailable. Please try again shortly.',
    };
  }

  if (status >= 500) {
    return {
      title: 'Server Error',
      message: rawMessage && rawMessage.length < 180
        ? rawMessage
        : 'An internal server error occurred. Please try again later.',
    };
  }

  return {
    title: 'Action Failed',
    message: rawMessage || 'Something went wrong. Please try again.',
  };
}

let lastAlertKey = '';
let lastAlertTime = 0;

/**
 * Shows a clean SweetAlert2 notification for any error, deduplicated within 3s.
 */
export function showErrorAlert(error, options = {}) {
  if (typeof window === 'undefined') return;

  const { title, message } = getHumanReadableError(error);
  const key = `${title}:${message}`;
  const now = Date.now();

  // Prevent alert spam when multiple parallel requests fail simultaneously
  if (key === lastAlertKey && now - lastAlertTime < 3000) {
    return;
  }
  lastAlertKey = key;
  lastAlertTime = now;

  const isDark = document.documentElement.classList.contains('dark');

  Swal.fire({
    icon: 'error',
    title,
    text: message,
    toast: options.toast ?? true,
    position: options.toast === false ? 'center' : 'top-end',
    showConfirmButton: options.toast === false,
    confirmButtonColor: '#6366f1',
    timer: options.toast === false ? undefined : 4500,
    timerProgressBar: options.toast !== false,
    background: isDark ? '#0f172a' : '#ffffff',
    color: isDark ? '#f8fafc' : '#0f172a',
    customClass: {
      popup: 'rounded-2xl border border-black/10 dark:border-white/10 shadow-2xl',
    },
  });
}
