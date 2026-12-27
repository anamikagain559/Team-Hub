import { create } from 'zustand';
import axios from 'axios';
import useAuthStore from './useAuthStore';

import { getApiUrl } from '../lib/urlHelper';
const API_URL = getApiUrl();

const useWorkspaceStore = create((set, get) => ({
  organizations: [],
  currentOrganization: null,
  currentOrganizationId: typeof window !== 'undefined' ? localStorage.getItem('currentOrganizationId') : null,
  workspaces: [],
  currentWorkspace: null,
  currentWorkspaceId: typeof window !== 'undefined' ? localStorage.getItem('currentWorkspaceId') : null,
  projects: [],
  activities: [],
  goals: [],
  tasks: [],
  announcements: [],
  isLoading: false,
  isFetchingAnnouncements: false,

  // --- Organizations (Multi-Tenant SaaS) ---
  fetchOrganizations: async () => {
    const { accessToken } = useAuthStore.getState();
    try {
      const response = await axios.get(`${API_URL}/organizations`, {
        headers: { Authorization: accessToken }
      });
      const organizations = response.data.data || [];
      const savedOrgId = get().currentOrganizationId;
      let orgToSet = savedOrgId ? organizations.find(o => o.id === savedOrgId) : null;
      if (!orgToSet && organizations.length > 0) {
        orgToSet = organizations[0];
      }
      set({
        organizations,
        currentOrganization: orgToSet,
        currentOrganizationId: orgToSet?.id || null,
      });
      return organizations;
    } catch (error) {
      console.error('Failed to fetch organizations:', error);
      return [];
    }
  },

  setCurrentOrganization: (org) => {
    if (typeof window !== 'undefined' && org) {
      localStorage.setItem('currentOrganizationId', org.id);
    }
    set({
      currentOrganization: org,
      currentOrganizationId: org?.id || null,
    });
  },

  createOrganization: async (orgData) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.post(`${API_URL}/organizations`, orgData, {
      headers: { Authorization: accessToken }
    });
    const newOrg = response.data.data;
    set((state) => ({
      organizations: [...state.organizations, newOrg],
      currentOrganization: newOrg,
      currentOrganizationId: newOrg.id,
    }));
    if (typeof window !== 'undefined') {
      localStorage.setItem('currentOrganizationId', newOrg.id);
    }
    return newOrg;
  },

  fetchOrganizationDetails: async (organizationId) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.get(`${API_URL}/organizations/${organizationId}`, {
      headers: { Authorization: accessToken }
    });
    return response.data.data;
  },

  updateOrganization: async (organizationId, orgData) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.patch(`${API_URL}/organizations/${organizationId}`, orgData, {
      headers: { Authorization: accessToken }
    });
    const updated = response.data.data;
    set((state) => ({
      organizations: state.organizations.map(o => o.id === organizationId ? { ...o, ...updated } : o),
      currentOrganization: state.currentOrganization?.id === organizationId
        ? { ...state.currentOrganization, ...updated }
        : state.currentOrganization,
    }));
    return updated;
  },

  inviteOrgMember: async (organizationId, payload) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.post(`${API_URL}/organizations/${organizationId}/members`, payload, {
      headers: { Authorization: accessToken }
    });
    return response.data.data;
  },

  updateOrgMemberRole: async (organizationId, memberId, role) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.patch(`${API_URL}/organizations/${organizationId}/members/${memberId}`, { role }, {
      headers: { Authorization: accessToken }
    });
    return response.data.data;
  },

  removeOrgMember: async (organizationId, memberId) => {
    const { accessToken } = useAuthStore.getState();
    await axios.delete(`${API_URL}/organizations/${organizationId}/members/${memberId}`, {
      headers: { Authorization: accessToken }
    });
  },

  fetchSuperAdminOverview: async () => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.get(`${API_URL}/organizations/admin/overview`, {
      headers: { Authorization: accessToken }
    });
    return response.data.data;
  },

  adminUpdateOrgPlan: async (organizationId, plan) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.patch(
      `${API_URL}/organizations/admin/${organizationId}/plan`,
      { plan },
      { headers: { Authorization: accessToken } }
    );
    return response.data.data;
  },

  adminCreateOrg: async (payload) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.post(`${API_URL}/organizations/admin`, payload, {
      headers: { Authorization: accessToken }
    });
    return response.data.data;
  },

  adminUpdateOrg: async (organizationId, payload) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.patch(`${API_URL}/organizations/admin/${organizationId}`, payload, {
      headers: { Authorization: accessToken }
    });
    return response.data.data;
  },

  adminDeleteOrg: async (organizationId) => {
    const { accessToken } = useAuthStore.getState();
    await axios.delete(`${API_URL}/organizations/admin/${organizationId}`, {
      headers: { Authorization: accessToken }
    });
  },

  // --- Billing & Payment Gateway ---
  createBillingCheckout: async (organizationId, plan) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.post(
      `${API_URL}/billing/create-checkout`,
      { organizationId, plan },
      { headers: { Authorization: accessToken } }
    );
    return response.data.data;
  },

  fetchBillingSession: async (sessionId) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.get(`${API_URL}/billing/session/${sessionId}`, {
      headers: { Authorization: accessToken }
    });
    return response.data.data;
  },

  confirmBillingPayment: async (sessionId, paymentMethod) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.post(
      `${API_URL}/billing/confirm`,
      { sessionId, paymentMethod },
      { headers: { Authorization: accessToken } }
    );
    return response.data.data;
  },

  cancelBillingPayment: async (sessionId) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.post(
      `${API_URL}/billing/cancel`,
      { sessionId },
      { headers: { Authorization: accessToken } }
    );
    return response.data.data;
  },

  downgradeOrgPlan: async (organizationId) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.post(
      `${API_URL}/billing/downgrade`,
      { organizationId },
      { headers: { Authorization: accessToken } }
    );
    return response.data.data;
  },

  fetchBillingHistory: async (organizationId) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.get(`${API_URL}/billing/organization/${organizationId}`, {
      headers: { Authorization: accessToken }
    });
    return response.data.data || [];
  },

  // --- Projects (Kanban Boards) ---
  fetchProjects: async (workspaceId) => {
    const { accessToken } = useAuthStore.getState();
    set({ isLoading: true });
    try {
      const response = await axios.get(`${API_URL}/projects/workspace/${workspaceId}`, {
        headers: { Authorization: accessToken }
      });
      set({ projects: response.data.data || [], isLoading: false });
      return response.data.data || [];
    } catch (error) {
      set({ isLoading: false });
      return [];
    }
  },

  createProject: async (projectData) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.post(`${API_URL}/projects`, projectData, {
      headers: { Authorization: accessToken }
    });
    const newProject = response.data.data;
    set((state) => ({
      projects: [{ ...newProject, stats: { totalTasks: 0, completedTasks: 0, overdueTasks: 0, progress: 0 } }, ...state.projects]
    }));
    return newProject;
  },

  fetchProjectById: async (projectId) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.get(`${API_URL}/projects/${projectId}`, {
      headers: { Authorization: accessToken }
    });
    return response.data.data;
  },

  updateProject: async (projectId, data) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.patch(`${API_URL}/projects/${projectId}`, data, {
      headers: { Authorization: accessToken }
    });
    const updated = response.data.data;
    set((state) => ({
      projects: state.projects.map(p => p.id === projectId ? { ...p, ...updated } : p)
    }));
    return updated;
  },

  deleteProject: async (projectId) => {
    const { accessToken } = useAuthStore.getState();
    await axios.delete(`${API_URL}/projects/${projectId}`, {
      headers: { Authorization: accessToken }
    });
    set((state) => ({
      projects: state.projects.filter(p => p.id !== projectId)
    }));
  },

  // --- Task Details, Comments & Attachments ---
  fetchTaskById: async (taskId) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.get(`${API_URL}/tasks/detail/${taskId}`, {
      headers: { Authorization: accessToken }
    });
    return response.data.data;
  },

  addTaskComment: async (taskId, content) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.post(`${API_URL}/tasks/${taskId}/comments`, { content }, {
      headers: { Authorization: accessToken }
    });
    return response.data.data;
  },

  deleteTaskComment: async (commentId) => {
    const { accessToken } = useAuthStore.getState();
    await axios.delete(`${API_URL}/tasks/comments/${commentId}`, {
      headers: { Authorization: accessToken }
    });
  },

  uploadTaskAttachment: async (taskId, file) => {
    const { accessToken } = useAuthStore.getState();
    const formData = new FormData();
    formData.append('file', file);
    const response = await axios.post(`${API_URL}/tasks/${taskId}/attachments`, formData, {
      headers: {
        Authorization: accessToken,
        'Content-Type': 'multipart/form-data',
      }
    });
    return response.data.data;
  },

  deleteTaskAttachment: async (attachmentId) => {
    const { accessToken } = useAuthStore.getState();
    await axios.delete(`${API_URL}/tasks/attachments/${attachmentId}`, {
      headers: { Authorization: accessToken }
    });
  },

  generateTaskWithAI: async (payload) => {
    const { accessToken } = useAuthStore.getState();
    const response = await axios.post(`${API_URL}/ai/generate-task`, payload, {
      headers: { Authorization: accessToken }
    });
    return response.data.data;
  },

  // --- Activity Logs ---
  fetchActivities: async (workspaceId, filters = {}) => {
    const { accessToken } = useAuthStore.getState();
    try {
      const response = await axios.get(`${API_URL}/activities/workspace/${workspaceId}`, {
        headers: { Authorization: accessToken },
        params: filters,
      });
      set({ activities: response.data.data || [] });
      return response.data.data || [];
    } catch (error) {
      console.error('Failed to fetch activities:', error);
      return [];
    }
  },

  /**
   * Fetches all announcements for a specific workspace
   */
  fetchAnnouncements: async (workspaceId) => {
    const { accessToken } = useAuthStore.getState();
    set({ isFetchingAnnouncements: true });
    try {
      const response = await axios.get(`${API_URL}/announcements/${workspaceId}`, {
        headers: { Authorization: accessToken }
      });
      set({ announcements: response.data.data, isFetchingAnnouncements: false });
    } catch (error) {
      set({ isFetchingAnnouncements: false });
    }
  },

  createAnnouncement: async (announcementData) => {
    const { accessToken } = useAuthStore.getState();
    try {
      const response = await axios.post(`${API_URL}/announcements`, announcementData, {
        headers: { Authorization: accessToken }
      });
      set((state) => {
        const exists = state.announcements.some((ann) => ann.id === response.data.data.id);
        if (exists) return { isLoading: false };
        return {
          announcements: [response.data.data, ...state.announcements],
          isLoading: false
        };
      });
      return response.data.data;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  addReaction: async (announcementId, emoji) => {
    const { accessToken } = useAuthStore.getState();
    try {
      await axios.post(`${API_URL}/announcements/${announcementId}/reactions`, { emoji }, {
        headers: { Authorization: accessToken }
      });
    } catch (error) {
      console.error('Failed to toggle reaction:', error);
    }
  },

  addComment: async (announcementId, content) => {
    const { accessToken } = useAuthStore.getState();
    const { user } = useAuthStore.getState();
    const previousAnnouncements = get().announcements;

    const tempComment = {
      id: `temp-${Date.now()}`,
      content,
      userId: user?.id,
      user: { id: user?.id, name: user?.name, avatar: user?.avatar },
      createdAt: new Date().toISOString()
    };

    set((state) => ({
      announcements: state.announcements.map((ann) => {
        if (ann.id === announcementId) {
          return {
            ...ann,
            comments: [...(ann.comments || []), tempComment]
          };
        }
        return ann;
      })
    }));

    try {
      const response = await axios.post(`${API_URL}/announcements/${announcementId}/comments`, { content }, {
        headers: { Authorization: accessToken }
      });

      set((state) => ({
        announcements: state.announcements.map((ann) => {
          if (ann.id === announcementId) {
            // Filter out the temp comment AND ensure no other duplicate with the same real ID exists
            const filteredComments = (ann.comments || []).filter(
              c => c.id !== tempComment.id && c.id !== response.data.data.id
            );
            return {
              ...ann,
              comments: [...filteredComments, response.data.data]
            };
          }
          return ann;
        })
      }));
    } catch (error) {
      set({ announcements: previousAnnouncements });
      throw error;
    }
  },

  /**
   * Fetches all workspaces where the current user is a member
   * Handles workspace persistence via localStorage
   */
  fetchWorkspaces: async () => {
    const { accessToken } = useAuthStore.getState();
    set({ isLoading: true });
    try {
      const response = await axios.get(`${API_URL}/workspaces`, {
        headers: { Authorization: accessToken }
      });

      const workspaces = response.data.data;
      const savedId = get().currentWorkspaceId;
      let workspaceToSet = null;

      if (savedId) {
        workspaceToSet = workspaces.find(w => w.id === savedId);
      }

      if (!workspaceToSet && workspaces.length > 0) {
        workspaceToSet = workspaces[0];
      }

      set({
        workspaces,
        currentWorkspace: workspaceToSet,
        currentWorkspaceId: workspaceToSet?.id || null,
        isLoading: false
      });
    } catch (error) {
      set({ isLoading: false });
    }
  },

  setCurrentWorkspace: (workspace) => {
    if (typeof window !== 'undefined' && workspace) {
      localStorage.setItem('currentWorkspaceId', workspace.id);
    }
    set({
      currentWorkspace: workspace,
      currentWorkspaceId: workspace?.id || null
    });
  },

  createWorkspace: async (workspaceData) => {
    const { accessToken } = useAuthStore.getState();
    set({ isLoading: true });
    try {
      const response = await axios.post(`${API_URL}/workspaces`, workspaceData, {
        headers: { Authorization: accessToken }
      });
      set((state) => ({
        workspaces: [...state.workspaces, response.data.data],
        isLoading: false
      }));
      return response.data.data;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  fetchGoals: async (workspaceId) => {
    const { accessToken } = useAuthStore.getState();
    set({ isLoading: true });
    try {
      const response = await axios.get(`${API_URL}/goals/${workspaceId}`, {
        headers: { Authorization: accessToken }
      });
      set({ goals: response.data.data, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
    }
  },

  // Optimistic UI for updating goal status
  /**
   * Updates goal status with Optimistic UI
   * Rolls back state if the server request fails
   */
  updateGoalStatus: async (goalId, status) => {
    const { accessToken } = useAuthStore.getState();
    const previousGoals = get().goals;

    // Optimistically update
    set({
      goals: previousGoals.map((g) =>
        g.id === goalId ? { ...g, status } : g
      ),
    });

    try {
      await axios.patch(`${API_URL}/goals/${goalId}/status`, { status }, {
        headers: { Authorization: accessToken }
      });
    } catch (error) {
      // Rollback on error
      set({ goals: previousGoals });
      throw error;
    }
  },

  createGoal: async (goalData) => {
    const { accessToken } = useAuthStore.getState();
    set({ isLoading: true });
    try {
      const response = await axios.post(`${API_URL}/goals`, goalData, {
        headers: { Authorization: accessToken }
      });
      const newGoal = response.data.data;
      set((state) => {
        const exists = state.goals.some((g) => g.id === newGoal.id);
        if (exists) return { isLoading: false };
        return {
          goals: [newGoal, ...state.goals],
          isLoading: false
        };
      });
      return newGoal;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  updateGoal: async (goalId, goalData) => {
    const { accessToken } = useAuthStore.getState();
    const { currentWorkspace } = get();
    try {
      const response = await axios.patch(`${API_URL}/goals/${goalId}`, {
        ...goalData,
        workspaceId: currentWorkspace?.id
      }, {
        headers: { Authorization: accessToken }
      });
      const updatedGoal = response.data.data;
      set((state) => ({
        goals: state.goals.map((g) => g.id === goalId ? { ...g, ...updatedGoal } : g)
      }));
      return updatedGoal;
    } catch (error) {
      throw error;
    }
  },

  deleteGoal: async (goalId) => {
    const { accessToken } = useAuthStore.getState();
    const { currentWorkspace } = get();
    const previousGoals = get().goals;

    // Optimistic delete
    set((state) => ({
      goals: state.goals.filter((g) => g.id !== goalId)
    }));

    try {
      await axios.delete(`${API_URL}/goals/${goalId}`, {
        headers: { Authorization: accessToken },
        params: { workspaceId: currentWorkspace?.id }
      });
    } catch (error) {
      set({ goals: previousGoals });
      throw error;
    }
  },

  addMilestone: async (goalId, milestoneData) => {
    const { accessToken } = useAuthStore.getState();
    const { currentWorkspace } = get();
    try {
      const response = await axios.post(`${API_URL}/goals/${goalId}/milestones`, {
        ...milestoneData,
        workspaceId: currentWorkspace?.id
      }, {
        headers: { Authorization: accessToken }
      });
      const newMilestone = response.data.data;

      // Update local state
      set((state) => ({
        goals: state.goals.map((g) =>
          g.id === goalId
            ? { ...g, milestones: [...(g.milestones || []), newMilestone] }
            : g
        )
      }));

      return newMilestone;
    } catch (error) {
      throw error;
    }
  },

  updateMilestone: async (goalId, milestoneId, milestoneData) => {
    const { accessToken } = useAuthStore.getState();
    const previousGoals = get().goals;
      const milestone = (previousGoals.find(g => g.id === goalId)?.milestones || []).find(m => m.id === milestoneId);
      
      // Optimistic update
      set((state) => ({
        goals: state.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                milestones: (g.milestones || []).map((m) => 
                  m.id === milestoneId ? { ...m, ...milestoneData } : m
                )
              }
            : g
        )
      }));

      try {
        const response = await axios.patch(`${API_URL}/goals/milestones/${milestoneId}`, milestoneData, {
          headers: { Authorization: accessToken }
        });
        const updatedMilestone = response.data.data;

        set((state) => ({
          goals: state.goals.map((g) =>
            g.id === goalId
              ? {
                ...g,
                milestones: (g.milestones || []).map((m) => m.id === milestoneId ? updatedMilestone : m)
              }
              : g
          )
        }));

        return updatedMilestone;
      } catch (error) {
        set({ goals: previousGoals });
        throw error;
      }
    },

  deleteMilestone: async (goalId, milestoneId) => {
    const { accessToken } = useAuthStore.getState();
    const previousGoals = get().goals;

    set((state) => ({
      goals: state.goals.map((g) =>
        g.id === goalId
          ? { ...g, milestones: (g.milestones || []).filter((m) => m.id !== milestoneId) }
          : g
      )
    }));

    try {
      await axios.delete(`${API_URL}/goals/milestones/${milestoneId}`, {
        headers: { Authorization: accessToken }
      });
    } catch (error) {
      set({ goals: previousGoals });
      throw error;
    }
  },

  fetchGoalActivity: async (goalId) => {
    const { accessToken } = useAuthStore.getState();
    try {
      const response = await axios.get(`${API_URL}/goals/${goalId}/activity`, {
        headers: { Authorization: accessToken }
      });
      return response.data.data || [];
    } catch (error) {
      return [];
    }
  },

  fetchTasks: async (workspaceId) => {
    const { accessToken } = useAuthStore.getState();
    set({ isLoading: true });
    try {
      const response = await axios.get(`${API_URL}/tasks/${workspaceId}`, {
        headers: { Authorization: accessToken }
      });
      set({ tasks: response.data.data, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
    }
  },

  createTask: async (taskData) => {
    const { accessToken } = useAuthStore.getState();
    set({ isLoading: true });
    try {
      const response = await axios.post(`${API_URL}/tasks`, taskData, {
        headers: { Authorization: accessToken }
      });
      const newTask = response.data.data;
      set((state) => {
        const exists = state.tasks.some((t) => t.id === newTask.id);
        if (exists) return { isLoading: false };
        return {
          tasks: [newTask, ...state.tasks],
          isLoading: false
        };
      });
      return newTask;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  updateTaskStatus: async (taskId, status) => {
    const { accessToken } = useAuthStore.getState();
    const previousTasks = get().tasks;

    set({
      tasks: previousTasks.map((t) =>
        t.id === taskId ? { ...t, status } : t
      ),
    });

    try {
      await axios.patch(`${API_URL}/tasks/${taskId}/status`, { status }, {
        headers: { Authorization: accessToken }
      });
    } catch (error) {
      set({ tasks: previousTasks });
      throw error;
    }
  },

  updateTask: async (taskId, taskData) => {
    const { accessToken } = useAuthStore.getState();
    try {
      const response = await axios.patch(`${API_URL}/tasks/${taskId}`, taskData, {
        headers: { Authorization: accessToken }
      });
      const updatedTask = response.data.data;
      set((state) => ({
        tasks: (state.tasks || []).map(t => t.id === taskId ? response.data.data : t)
      }));
      return updatedTask;
    } catch (error) {
      throw error;
    }
  },

  deleteTask: async (taskId) => {
    const { accessToken } = useAuthStore.getState();
    const previousTasks = get().tasks;

    // Optimistic delete
    set((state) => ({
      tasks: state.tasks.filter((t) => t.id !== taskId)
    }));

    try {
      await axios.delete(`${API_URL}/tasks/${taskId}`, {
        headers: { Authorization: accessToken }
      });
    } catch (error) {
      set({ tasks: previousTasks });
      throw error;
    }
  },

  fetchWorkspaceMembers: async (workspaceId) => {
    const { accessToken } = useAuthStore.getState();
    set({ isLoading: true });
    try {
      const response = await axios.get(`${API_URL}/workspaces/${workspaceId}/members`, {
        headers: { Authorization: accessToken }
      });
      return response.data.data;
    } catch (error) {
      set({ isLoading: false });
      return [];
    } finally {
      set({ isLoading: false });
    }
  },

  inviteMember: async (workspaceId, inviteData) => {
    const { accessToken } = useAuthStore.getState();
    set({ isLoading: true });
    try {
      const response = await axios.post(`${API_URL}/workspaces/${workspaceId}/invite`, inviteData, {
        headers: { Authorization: accessToken }
      });
      return response.data.data;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  updateMemberRole: async (memberId, role) => {
    const { accessToken } = useAuthStore.getState();
    try {
      const response = await axios.patch(`${API_URL}/workspaces/members/${memberId}`, { role }, {
        headers: { Authorization: accessToken }
      });
      return response.data.data;
    } catch (error) {
      throw error;
    }
  },

  removeMember: async (memberId) => {
    const { accessToken } = useAuthStore.getState();
    try {
      await axios.delete(`${API_URL}/workspaces/members/${memberId}`, {
        headers: { Authorization: accessToken }
      });
    } catch (error) {
      throw error;
    }
  },

  fetchAllUsers: async () => {
    const { accessToken } = useAuthStore.getState();
    set({ isLoading: true });
    try {
      const response = await axios.get(`${API_URL}/users`, {
        headers: { Authorization: accessToken }
      });
      set({ isLoading: false });
      return response.data.data;
    } catch (error) {
      set({ isLoading: false });
      return [];
    }
  },

  /**
   * RBAC Helper function to check if the current user has permission for an action
   * @param action - The action string to check (e.g., 'CREATE_GOAL')
   */
  can: (action) => {
    const { currentWorkspace } = get();
    if (!currentWorkspace) return false;

    const role = currentWorkspace.currentUserRole;

    const permissions = {
      ADMIN: [
        'CREATE_PROJECT', 'UPDATE_PROJECT', 'DELETE_PROJECT',
        'CREATE_GOAL', 'UPDATE_GOAL', 'DELETE_GOAL',
        'CREATE_TASK', 'UPDATE_TASK', 'DELETE_TASK',
        'CREATE_ANNOUNCEMENT', 'DELETE_ANNOUNCEMENT',
        'INVITE_MEMBER', 'MANAGE_MEMBERS', 'UPDATE_WORKSPACE_SETTINGS'
      ],
      MEMBER: [
        'CREATE_TASK', 'UPDATE_TASK',
      ]
    };

    return permissions[role]?.includes(action) || false;
  },

  updateWorkspace: async (id, workspaceData) => {
    const { accessToken } = useAuthStore.getState();
    set({ isLoading: true });
    try {
      const response = await axios.patch(`${API_URL}/workspaces/${id}`, workspaceData, {
        headers: { Authorization: accessToken }
      });
      set((state) => ({
        workspaces: state.workspaces.map(w => w.id === id ? { ...w, ...response.data.data } : w),
        currentWorkspace: state.currentWorkspace?.id === id ? { ...state.currentWorkspace, ...response.data.data } : state.currentWorkspace,
        isLoading: false
      }));
      return response.data.data;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  deleteWorkspace: async (id) => {
    const { accessToken } = useAuthStore.getState();
    set({ isLoading: true });
    try {
      await axios.delete(`${API_URL}/workspaces/${id}`, {
        headers: { Authorization: accessToken }
      });
      set((state) => {
        const remainingWorkspaces = state.workspaces.filter(w => w.id !== id);
        return {
          workspaces: remainingWorkspaces,
          currentWorkspace: state.currentWorkspace?.id === id ? (remainingWorkspaces[0] || null) : state.currentWorkspace,
          isLoading: false
        };
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  inviteMember: async (workspaceId, data) => {
    const { accessToken } = useAuthStore.getState();
    try {
      const response = await axios.post(`${API_URL}/workspaces/${workspaceId}/invite`, data, {
        headers: { Authorization: accessToken }
      });
      return response.data.data;
    } catch (error) {
      throw error;
    }
  },

  updateMemberRole: async (workspaceId, memberId, role) => {
    const { accessToken } = useAuthStore.getState();
    try {
      await axios.patch(`${API_URL}/workspaces/${workspaceId}/members/${memberId}`, { role }, {
        headers: { Authorization: accessToken }
      });
    } catch (error) {
      throw error;
    }
  },

  removeMember: async (workspaceId, memberId) => {
    const { accessToken } = useAuthStore.getState();
    try {
      await axios.delete(`${API_URL}/workspaces/${workspaceId}/members/${memberId}`, {
        headers: { Authorization: accessToken }
      });
    } catch (error) {
      throw error;
    }
  },

  fetchDashboardStats: async (workspaceId) => {
    const { accessToken } = useAuthStore.getState();
    try {
      const response = await axios.get(`${API_URL}/analytics/stats/${workspaceId}`, {
        headers: { Authorization: accessToken }
      });
      return response.data.data;
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
      return null;
    }
  },

  fetchWorkspaceExportData: async (workspaceId) => {
    const { accessToken } = useAuthStore.getState();
    try {
      const response = await axios.get(`${API_URL}/analytics/export/${workspaceId}`, {
        headers: { Authorization: accessToken }
      });
      return response.data.data;
    } catch (error) {
      console.error('Failed to fetch export data:', error);
      throw error;
    }
  },
}));

export default useWorkspaceStore;
