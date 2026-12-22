import { create } from 'zustand';
import axios from 'axios';
import Cookies from 'js-cookie';

import { getApiUrl } from '../lib/urlHelper';
import { getHumanReadableError } from '../lib/errorHelper';
const API_URL = getApiUrl();

const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: Cookies.get('accessToken') || null,
  isLoading: false,
  error: null,
  notifications: [],

  /**
   * authenticates user and saves token in cookies
   */
  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await axios.post(`${API_URL}/auth/login`, { email, password });
      const { accessToken } = response.data.data;
      
      // Store token in cookie for persistence
      Cookies.set('accessToken', accessToken, { expires: 1 }); // 1 day
      set({ accessToken, isLoading: false });
      
      // Fetch user profile immediately after login
      await get().fetchMe();
      
      return response.data;
    } catch (error) {
      const friendly = getHumanReadableError(error);
      set({ error: friendly.message, isLoading: false });
      throw error;
    }
  },

  /**
   * Logs out user and clears local state/cookies
   */
  logout: async () => {
    try {
      await axios.post(`${API_URL}/auth/logout`);
    } catch (e) {}
    Cookies.remove('accessToken');
    set({ user: null, accessToken: null });
  },

  setAccessToken: (token) => {
    Cookies.set('accessToken', token);
    set({ accessToken: token });
  },

  /**
   * Fetches current authenticated user data
   */
  fetchMe: async () => {
    const token = Cookies.get('accessToken');
    if (!token) return;
    
    set({ isLoading: true });
    try {
      const response = await axios.get(`${API_URL}/users/me`, {
        headers: { Authorization: token }
      });
      set({ user: response.data.data, isLoading: false });
    } catch (error) {
      set({ error: error.response?.data?.message || 'Failed to fetch user', isLoading: false });
    }
  },

  /**
   * Updates user profile (name and avatar)
   * Uses FormData for multipart/form-data upload
   */
  updateProfile: async (data, file) => {
    const token = Cookies.get('accessToken');
    set({ isLoading: true, error: null });
    
    try {
      const formData = new FormData();
      if (file) {
        formData.append('file', file);
      }
      formData.append('data', JSON.stringify(data));

      const response = await axios.patch(`${API_URL}/users/update-profile`, formData, {
        headers: { 
          Authorization: token
        }
      });
      
      // Update local user state with new data
      set({ user: response.data.data, isLoading: false });
      return response.data;
    } catch (error) {
      set({ error: error.response?.data?.message || 'Update failed', isLoading: false });
      throw error;
    }
  },

  /**
   * Fetches user notifications
   */
  fetchNotifications: async () => {
    const token = Cookies.get('accessToken');
    if (!token) return;
    try {
      const response = await axios.get(`${API_URL}/notifications`, {
        headers: { Authorization: token }
      });
      set({ notifications: response.data.data });
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  },

  /**
   * Marks a specific notification as read
   */
  markNotificationAsRead: async (id) => {
    const token = Cookies.get('accessToken');
    try {
      await axios.patch(`${API_URL}/notifications/${id}/read`, {}, {
        headers: { Authorization: token }
      });
      // Optimistic update of local state
      set((state) => ({
        notifications: state.notifications.map((n) => n.id === id ? { ...n, isRead: true } : n)
      }));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  },

  /**
   * Marks all notifications as read for current user
   */
  markAllNotificationsAsRead: async () => {
    const token = Cookies.get('accessToken');
    const { notifications } = get();
    const unreadIds = notifications.filter(n => !n.isRead).map(n => n.id);
    
    if (unreadIds.length === 0) return;

    try {
      // Optimistically update UI
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, isRead: true }))
      }));

      await axios.patch(`${API_URL}/notifications/read-all`, {}, {
        headers: { Authorization: token }
      });
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
      // Re-fetch to sync if failed
      const response = await axios.get(`${API_URL}/notifications`, {
        headers: { Authorization: token }
      });
      set({ notifications: response.data.data });
    }
  },
  
  /**
   * Adds a notification to the list (typically called via Sockets)
   */
  addNotification: (notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications].slice(0, 50)
    }));
  }
}));

export default useAuthStore;
