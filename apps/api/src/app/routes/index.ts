import express from 'express';
import { AuthRoutes } from '../modules/auth/auth.route';
import { OrganizationRoutes } from '../modules/organization/organization.route';
import { WorkspaceRoutes } from '../modules/workspace/workspace.route';
import { ProjectRoutes } from '../modules/project/project.route';
import { GoalRoutes } from '../modules/goal/goal.route';
import { AnnouncementRoutes } from '../modules/announcement/announcement.route';
import { TaskRoutes } from '../modules/task/task.route';
import { UserRoutes } from '../modules/user/user.route';
import { NotificationRoutes } from '../modules/notification/notification.route';
import { AnalyticsRoutes } from '../modules/analytics/analytics.route';
import { ActivityRoutes } from '../modules/activity/activity.route';
import { InvitationRoutes } from '../modules/invitation/invitation.route';
import { AiRoutes } from '../modules/ai/ai.route';
import { BillingRoutes } from '../modules/billing/billing.route';

const router = express.Router();

const moduleRoutes = [
  {
    path: '/auth',
    route: AuthRoutes,
  },
  {
    path: '/organizations',
    route: OrganizationRoutes,
  },
  {
    path: '/workspaces',
    route: WorkspaceRoutes,
  },
  {
    path: '/projects',
    route: ProjectRoutes,
  },
  {
    path: '/goals',
    route: GoalRoutes,
  },
  {
    path: '/announcements',
    route: AnnouncementRoutes,
  },
  {
    path: '/tasks',
    route: TaskRoutes,
  },
  {
    path: '/users',
    route: UserRoutes,
  },
  {
    path: '/notifications',
    route: NotificationRoutes,
  },
  {
    path: '/analytics',
    route: AnalyticsRoutes,
  },
  {
    path: '/activities',
    route: ActivityRoutes,
  },
  {
    path: '/invitations',
    route: InvitationRoutes,
  },
  {
    path: '/ai',
    route: AiRoutes,
  },
  {
    path: '/billing',
    route: BillingRoutes,
  },
];

moduleRoutes.forEach((route) => router.use(route.path, route.route));

export default router;
