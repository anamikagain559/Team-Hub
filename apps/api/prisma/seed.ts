import {
  PrismaClient,
  UserRole,
  OrgRole,
  SubscriptionPlan,
  WorkspaceRole,
  ProjectStatus,
  GoalStatus,
  Priority,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding rich Multi-Tenant SaaS workflow data...');

  // 1. Create 4 Realistic Users across Roles
  const [adminPassword, memberPassword, leadPassword, designerPassword] = await Promise.all([
    bcrypt.hash('admin123', 10),
    bcrypt.hash('member123', 10),
    bcrypt.hash('lead123', 10),
    bcrypt.hash('designer123', 10),
  ]);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@teamhub.com' },
    update: { password: adminPassword, role: UserRole.ADMIN, name: 'Sarah Ahmed (Admin)' },
    create: {
      email: 'admin@teamhub.com',
      name: 'Sarah Ahmed (Admin)',
      password: adminPassword,
      role: UserRole.ADMIN,
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
    },
  });

  const member = await prisma.user.upsert({
    where: { email: 'member@teamhub.com' },
    update: { password: memberPassword, name: 'John Doe' },
    create: {
      email: 'member@teamhub.com',
      name: 'John Doe',
      password: memberPassword,
      role: UserRole.MEMBER,
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John',
    },
  });

  const lead = await prisma.user.upsert({
    where: { email: 'lead@teamhub.com' },
    update: { password: leadPassword, name: 'Nadia Rahman' },
    create: {
      email: 'lead@teamhub.com',
      name: 'Nadia Rahman',
      password: leadPassword,
      role: UserRole.MEMBER,
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Nadia',
    },
  });

  const designer = await prisma.user.upsert({
    where: { email: 'designer@teamhub.com' },
    update: { password: designerPassword, name: 'Arif Hasan' },
    create: {
      email: 'designer@teamhub.com',
      name: 'Arif Hasan',
      password: designerPassword,
      role: UserRole.MEMBER,
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Arif',
    },
  });

  // 2. Create 2 Multi-Tenant Organizations
  const acmeOrg = await prisma.organization.upsert({
    where: { slug: 'acme-corp' },
    update: { plan: SubscriptionPlan.PRO },
    create: {
      name: 'Acme Corp',
      slug: 'acme-corp',
      description: 'B2B SaaS product company managing engineering, design, and growth teams.',
      plan: SubscriptionPlan.PRO,
    },
  });

  const novaOrg = await prisma.organization.upsert({
    where: { slug: 'nova-labs' },
    update: { plan: SubscriptionPlan.FREE },
    create: {
      name: 'Nova Labs',
      slug: 'nova-labs',
      description: 'Independent AI & R&D studio testing multi-tenant isolation.',
      plan: SubscriptionPlan.FREE,
    },
  });

  // Ensure org memberships exist (idempotent)
  const orgMemberships = [
    { userId: admin.id, organizationId: acmeOrg.id, role: OrgRole.OWNER },
    { userId: lead.id, organizationId: acmeOrg.id, role: OrgRole.ADMIN },
    { userId: member.id, organizationId: acmeOrg.id, role: OrgRole.MEMBER },
    { userId: designer.id, organizationId: acmeOrg.id, role: OrgRole.MEMBER },
    { userId: admin.id, organizationId: novaOrg.id, role: OrgRole.OWNER },
    { userId: lead.id, organizationId: novaOrg.id, role: OrgRole.MEMBER },
  ];

  for (const om of orgMemberships) {
    await prisma.organizationMember.upsert({
      where: {
        userId_organizationId: {
          userId: om.userId,
          organizationId: om.organizationId,
        },
      },
      update: { role: om.role },
      create: om,
    });
  }

  // 3. Create Workspaces under Organizations
  const engWorkspace = await prisma.workspace.create({
    data: {
      name: 'Engineering & Product',
      slug: 'engineering-product',
      description: 'Core engineering, backend APIs, and product design workflows.',
      accentColor: '#6366f1',
      organizationId: acmeOrg.id,
      members: {
        create: [
          { userId: admin.id, role: WorkspaceRole.ADMIN },
          { userId: lead.id, role: WorkspaceRole.ADMIN },
          { userId: member.id, role: WorkspaceRole.MEMBER },
          { userId: designer.id, role: WorkspaceRole.MEMBER },
        ],
      },
    },
  });

  const marketingWorkspace = await prisma.workspace.create({
    data: {
      name: 'Growth & Marketing',
      slug: 'growth-marketing',
      description: 'Product launches, content campaigns, and customer onboarding.',
      accentColor: '#10b981',
      organizationId: acmeOrg.id,
      members: {
        create: [
          { userId: admin.id, role: WorkspaceRole.ADMIN },
          { userId: designer.id, role: WorkspaceRole.MEMBER },
        ],
      },
    },
  });

  const novaWorkspace = await prisma.workspace.create({
    data: {
      name: 'AI Research Lab',
      slug: 'ai-research',
      description: 'Isolated workspace under Nova Labs organization.',
      accentColor: '#f59e0b',
      organizationId: novaOrg.id,
      members: {
        create: [
          { userId: admin.id, role: WorkspaceRole.ADMIN },
          { userId: lead.id, role: WorkspaceRole.MEMBER },
        ],
      },
    },
  });

  // 4. Create Project Boards
  const saasProject = await prisma.project.create({
    data: {
      name: 'SaaS Platform v2.0',
      key: 'SAAS',
      description: 'Multi-tenant organization onboarding, Kanban boards, and real-time analytics.',
      color: '#6366f1',
      status: ProjectStatus.ACTIVE,
      workspaceId: engWorkspace.id,
      leadId: admin.id,
      deadline: new Date(Date.now() + 86400000 * 18),
    },
  });

  const portalProject = await prisma.project.create({
    data: {
      name: 'Client Portal Redesign',
      key: 'PORTAL',
      description: 'New responsive UI, dark mode polish, and interactive reporting.',
      color: '#10b981',
      status: ProjectStatus.ACTIVE,
      workspaceId: engWorkspace.id,
      leadId: designer.id,
      deadline: new Date(Date.now() + 86400000 * 12),
    },
  });

  const apiProject = await prisma.project.create({
    data: {
      name: 'Billing & Webhooks API',
      key: 'BILL',
      description: 'Subscription plans, usage quotas, and Stripe/SSLCommerz webhook handlers.',
      color: '#ec4899',
      status: ProjectStatus.ACTIVE,
      workspaceId: engWorkspace.id,
      leadId: lead.id,
      deadline: new Date(Date.now() + 86400000 * 25),
    },
  });

  const launchProject = await prisma.project.create({
    data: {
      name: 'Q2 Product Launch',
      key: 'LAUNCH',
      description: 'Product Hunt launch checklist, demo video, and social posts.',
      color: '#10b981',
      status: ProjectStatus.ACTIVE,
      workspaceId: marketingWorkspace.id,
      leadId: admin.id,
      deadline: new Date(Date.now() + 86400000 * 10),
    },
  });

  await prisma.project.create({
    data: {
      name: 'AI Workflow Assistant',
      key: 'NOVA',
      description: 'Automated task summarization prototype for Nova Labs.',
      color: '#f59e0b',
      status: ProjectStatus.ACTIVE,
      workspaceId: novaWorkspace.id,
      leadId: lead.id,
      deadline: new Date(Date.now() + 86400000 * 30),
    },
  });

  // 5. Create Goals with Milestones
  const goal1 = await prisma.goal.create({
    data: {
      title: 'Ship Multi-Tenant SaaS MVP',
      description: 'Deliver Organization management, Kanban project boards, comments, attachments, and analytics.',
      ownerId: admin.id,
      workspaceId: engWorkspace.id,
      status: GoalStatus.IN_PROGRESS,
      dueDate: new Date(Date.now() + 86400000 * 15),
      milestones: {
        create: [
          { title: 'Organization & Workspace Tenant Isolation', progress: 100 },
          { title: 'Kanban Project Boards & Drag-and-Drop', progress: 85 },
          { title: 'Team Analytics & Activity Audit Logs', progress: 70 },
        ],
      },
    },
  });

  await prisma.goal.create({
    data: {
      title: 'Achieve 99.9% API Reliability',
      description: 'Optimize PostgreSQL queries, add rate limiting, and monitor Neon pooler latency.',
      ownerId: lead.id,
      workspaceId: engWorkspace.id,
      status: GoalStatus.COMPLETED,
      dueDate: new Date(Date.now() - 86400000 * 2),
      milestones: {
        create: [
          { title: 'Eliminate Interactive Transaction Timeouts', progress: 100 },
          { title: 'Zero TypeScript Build Errors', progress: 100 },
        ],
      },
    },
  });

  // 6. Create Realistic Kanban Tasks across all 4 Members & all 4 Statuses
  const day = 86400000;
  const now = Date.now();

  const tasksData = [
    // SAAS Project
    {
      title: 'Build Self-Serve Organization Registration',
      description: 'Allow new users to create a tenant organization + starter workspace during signup.',
      assigneeId: admin.id,
      projectId: saasProject.id,
      goalId: goal1.id,
      workspaceId: engWorkspace.id,
      priority: Priority.HIGH,
      status: 'DONE',
      position: 0,
      dueDate: new Date(now - day * 1),
    },
    {
      title: 'Implement Drag-and-Drop Kanban Columns',
      description: 'Support moving tasks smoothly between To Do, In Progress, In Review, and Done.',
      assigneeId: member.id,
      projectId: saasProject.id,
      goalId: goal1.id,
      workspaceId: engWorkspace.id,
      priority: Priority.URGENT,
      status: 'IN_PROGRESS',
      position: 0,
      dueDate: new Date(now + day * 3),
    },
    {
      title: 'Cloudinary File Attachment Uploader',
      description: 'Enable attaching PDFs, design mockups, and docs directly inside Task Details Modal.',
      assigneeId: lead.id,
      projectId: saasProject.id,
      workspaceId: engWorkspace.id,
      priority: Priority.HIGH,
      status: 'IN_REVIEW',
      position: 0,
      dueDate: new Date(now + day * 2),
    },
    {
      title: 'Write API Integration Tests for RBAC',
      description: 'Verify Org OWNER/ADMIN/MEMBER and Workspace ADMIN/MEMBER permission boundaries.',
      assigneeId: member.id,
      projectId: saasProject.id,
      workspaceId: engWorkspace.id,
      priority: Priority.MEDIUM,
      status: 'TODO',
      position: 0,
      dueDate: new Date(now - day * 2), // Overdue demo
    },
    {
      title: 'Add Real-Time Socket Notifications for Comments',
      description: 'Notify task assignees immediately when teammates post comments.',
      assigneeId: lead.id,
      projectId: saasProject.id,
      workspaceId: engWorkspace.id,
      priority: Priority.MEDIUM,
      status: 'DONE',
      position: 1,
      dueDate: new Date(now + day * 1),
    },
    // PORTAL Project
    {
      title: 'Design Dark Mode Dashboard Theme',
      description: 'Refine contrast, cards, and accent colors for Light and Dark modes.',
      assigneeId: designer.id,
      projectId: portalProject.id,
      workspaceId: engWorkspace.id,
      priority: Priority.HIGH,
      status: 'DONE',
      position: 0,
      dueDate: new Date(now - day * 3),
    },
    {
      title: 'Create Interactive Team Workload Progress Bars',
      description: 'Visualize each team member completion rate and active task load on /dashboard.',
      assigneeId: designer.id,
      projectId: portalProject.id,
      workspaceId: engWorkspace.id,
      priority: Priority.MEDIUM,
      status: 'IN_REVIEW',
      position: 0,
      dueDate: new Date(now + day * 4),
    },
    {
      title: 'Mobile Responsive Sidebar Drawer',
      description: 'Ensure smooth navigation on tablets and mobile viewports.',
      assigneeId: designer.id,
      projectId: portalProject.id,
      workspaceId: engWorkspace.id,
      priority: Priority.LOW,
      status: 'TODO',
      position: 1,
      dueDate: new Date(now + day * 7),
    },
    // BILL Project
    {
      title: 'Enforce Free Plan 10-Member Quota',
      description: 'Block adding more than 10 members on FREE tier with upgrade prompt.',
      assigneeId: lead.id,
      projectId: apiProject.id,
      workspaceId: engWorkspace.id,
      priority: Priority.HIGH,
      status: 'DONE',
      position: 0,
      dueDate: new Date(now - day * 1),
    },
    {
      title: 'Integrate Stripe Checkout & Billing Portal',
      description: 'Connect PRO and ENTERPRISE upgrades to Stripe webhooks.',
      assigneeId: admin.id,
      projectId: apiProject.id,
      workspaceId: engWorkspace.id,
      priority: Priority.URGENT,
      status: 'IN_PROGRESS',
      position: 0,
      dueDate: new Date(now - day * 1), // Overdue demo
    },
    // Marketing Workspace Task
    {
      title: 'Publish Product Launch LinkedIn Showcase',
      description: 'Highlight multi-tenant architecture, Kanban boards, and live demo link.',
      assigneeId: admin.id,
      projectId: launchProject.id,
      workspaceId: marketingWorkspace.id,
      priority: Priority.HIGH,
      status: 'IN_PROGRESS',
      position: 0,
      dueDate: new Date(now + day * 2),
    },
  ];

  const createdTasks = [];
  for (const t of tasksData) {
    const created = await prisma.actionItem.create({ data: t });
    createdTasks.push(created);
  }

  const kanbanTask = createdTasks[1]; // Implement Drag-and-Drop Kanban Columns
  const attachmentTask = createdTasks[2]; // Cloudinary File Attachment Uploader

  // 7. Seed Task Comments
  await prisma.taskComment.createMany({
    data: [
      {
        content: 'Drag-and-drop between all 4 columns is working smoothly! Testing optimistic updates next.',
        taskId: kanbanTask.id,
        userId: member.id,
      },
      {
        content: 'Looks awesome John! Make sure moving a task to DONE also logs a TASK_COMPLETED activity.',
        taskId: kanbanTask.id,
        userId: admin.id,
      },
      {
        content: 'Uploaded the architecture spec and tested PDF + PNG uploads via Cloudinary.',
        taskId: attachmentTask.id,
        userId: lead.id,
      },
    ],
  });

  // 8. Seed Sample File Attachments
  await prisma.taskAttachment.createMany({
    data: [
      {
        fileName: 'Kanban-UI-Wireframe.png',
        fileUrl: 'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=1200',
        fileType: 'image/png',
        fileSize: 245760,
        taskId: kanbanTask.id,
        uploadedById: designer.id,
      },
      {
        fileName: 'SaaS-Architecture-Spec.pdf',
        fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        fileType: 'application/pdf',
        fileSize: 13264,
        taskId: attachmentTask.id,
        uploadedById: lead.id,
      },
    ],
  });

  // 9. Seed Announcements with Comment & Reaction
  const announcement = await prisma.announcement.create({
    data: {
      title: 'Welcome to TeamHub Multi-Tenant SaaS v2.0!',
      content:
        'We have launched Multi-Tenant Organizations, Kanban Project Boards, Task Comments, Cloudinary File Attachments, Activity Logs, and Team Productivity Analytics. Explore all tabs from the sidebar!',
      isPinned: true,
      authorId: admin.id,
      workspaceId: engWorkspace.id,
    },
  });

  await prisma.comment.create({
    data: {
      content: 'Super excited to use the new Kanban boards and workload analytics!',
      userId: member.id,
      announcementId: announcement.id,
    },
  });

  await prisma.reaction.create({
    data: {
      emoji: '🚀',
      userId: lead.id,
      announcementId: announcement.id,
    },
  });

  // 10. Seed Rich Activity Logs
  await prisma.activity.createMany({
    data: [
      {
        action: 'ORG_CREATED',
        content: 'Sarah Ahmed (Admin) created organization "Acme Corp" (PRO Plan)',
        actorId: admin.id,
        organizationId: acmeOrg.id,
        workspaceId: engWorkspace.id,
      },
      {
        action: 'PROJECT_CREATED',
        content: 'Sarah Ahmed (Admin) created project board "SaaS Platform v2.0" (SAAS)',
        actorId: admin.id,
        organizationId: acmeOrg.id,
        workspaceId: engWorkspace.id,
        projectId: saasProject.id,
      },
      {
        action: 'TASK_COMPLETED',
        content: 'Arif Hasan completed task "Design Dark Mode Dashboard Theme"',
        actorId: designer.id,
        organizationId: acmeOrg.id,
        workspaceId: engWorkspace.id,
        projectId: portalProject.id,
      },
      {
        action: 'COMMENT_ADDED',
        content: 'John Doe commented on "Implement Drag-and-Drop Kanban Columns"',
        actorId: member.id,
        organizationId: acmeOrg.id,
        workspaceId: engWorkspace.id,
        projectId: saasProject.id,
        taskId: kanbanTask.id,
      },
      {
        action: 'FILE_ATTACHED',
        content: 'Arif Hasan attached "Kanban-UI-Wireframe.png" to "Implement Drag-and-Drop Kanban Columns"',
        actorId: designer.id,
        organizationId: acmeOrg.id,
        workspaceId: engWorkspace.id,
        projectId: saasProject.id,
        taskId: kanbanTask.id,
      },
      {
        action: 'STATUS_CHANGED',
        content: 'Nadia Rahman moved "Cloudinary File Attachment Uploader" to IN REVIEW',
        actorId: lead.id,
        organizationId: acmeOrg.id,
        workspaceId: engWorkspace.id,
        projectId: saasProject.id,
        taskId: attachmentTask.id,
      },
    ],
  });

  // 11. Seed Notifications
  await prisma.notification.createMany({
    data: [
      {
        type: 'TASK_ASSIGNED',
        content: 'Sarah Ahmed assigned you to "Implement Drag-and-Drop Kanban Columns"',
        userId: member.id,
      },
      {
        type: 'COMMENT',
        content: 'John Doe commented on "Implement Drag-and-Drop Kanban Columns"',
        userId: admin.id,
      },
    ],
  });

  console.log('Rich Multi-Tenant SaaS seed data inserted successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
