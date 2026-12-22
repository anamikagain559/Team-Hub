"use client";
import { useEffect } from 'react';
import axios from 'axios';
import { getHumanReadableError, showErrorAlert } from '../lib/errorHelper';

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
