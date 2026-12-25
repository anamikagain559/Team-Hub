"use client";
import { useEffect } from 'react';
import axios from 'axios';
import Cookies from 'js-cookie';
import { getHumanReadableError, showErrorAlert } from '../lib/errorHelper';
import useAuthStore from '../store/useAuthStore';

let interceptorRegistered = false;

export default function GlobalErrorHandler() {
  useEffect(() => {
    if (interceptorRegistered) return;
    interceptorRegistered = true;

    axios.interceptors.response.use(
      (response) => response,
      (error) => {
        // Attach clean human-readable message for any component catch blocks
        const friendly = getHumanReadableError(error);
        if (error.response?.data && typeof error.response.data === 'object') {
          error.response.data.message = friendly.message;
        }
        error.friendlyTitle = friendly.title;
        error.friendlyMessage = friendly.message;

        const status = error.response?.status;
        const requestUrl = String(error.config?.url || '');
        const isAuthSubmit = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

        // Expired/invalid session: clear local auth and send the user to login.
        if (status === 401 && !isAuthSubmit && typeof window !== 'undefined') {
          Cookies.remove('accessToken');
          useAuthStore.setState({ user: null, accessToken: null });

          const { pathname, search } = window.location;
          if (pathname !== '/login' && pathname !== '/register') {
            const redirect = encodeURIComponent(`${pathname}${search}`);
            window.location.replace(`/login?redirect=${redirect}`);
          }
          return Promise.reject(error);
        }

        // Skip silent background checks unless it's a server/network/DB failure
        const isSilent = error.config?.silentError === true;
        if (!isSilent) {
          showErrorAlert(error, { toast: true });
        }

        return Promise.reject(error);
      }
    );
  }, []);

  return null;
}
