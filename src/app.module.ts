import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { PeopleModule } from './people/people.module';
import { SkillsModule } from './skills/skills.module';
import { JobTitlesModule } from './job-titles/job-titles.module';
import { DepartmentsModule } from './departments/departments.module';
import { ProjectsModule } from './projects/projects.module';
import { CapacityModule } from './capacity/capacity.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { PpmModule } from './ppm/ppm.module';
import { StaffingModule } from './staffing/staffing.module';
import { ProductionModule } from './production/production.module';
import { FinancialModule } from './financial/financial.module';
import { AccountsModule } from './accounts/accounts.module';
import { ContactsModule } from './contacts/contacts.module';
import { LeadsModule } from './leads/leads.module';
import { AutocountModule } from './autocount/autocount.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { MeModule } from './me/me.module';
import { ReportsModule } from './reports/reports.module';
import { NotificationsModule } from './notifications/notifications.module';
import { MattermostModule } from './mattermost/mattermost.module';
import { ProjectCostsModule } from './project-costs/project-costs.module';
import { JobsModule } from './jobs/jobs.module';
import { JobAttachmentsModule } from './job-attachments/job-attachments.module';
import { CommissionTiersModule } from './commission-tiers/commission-tiers.module';
import { SalesTargetsModule } from './sales-targets/sales-targets.module';
import { SalesPerformanceModule } from './sales-performance/sales-performance.module';
import { CommitteesModule } from './committees/committees.module';
import { SoftwareModule } from './software/software.module';
import { AuditModule } from './audit/audit.module';
import { SelfAssessModule } from './self-assess/self-assess.module';
import { OrgChartModule } from './org-chart/org-chart.module';
import { JwtAuthGuard } from './auth/jwt.guard';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
      serveStaticOptions: {
        // Pages and scripts: "no-cache" = the browser may keep a copy but must
        // ask the server "has this changed?" before every use (a quick check;
        // unchanged files aren't re-downloaded). Without it, after a deploy a
        // browser could pair the NEW sales.html with an OLD sales.js from its
        // memory — half-updated pages. Fonts and images rarely change, so
        // they keep the default caching.
        setHeaders: (res, path) => {
          if (/\.(html|js|css)$/.test(path)) res.setHeader('Cache-Control', 'no-cache');
        },
      },
    }),
    // Auth first — exports JwtModule so the global guard can use JwtService
    AuthModule,
    UsersModule,
    PeopleModule,
    SkillsModule,
    JobTitlesModule,
    DepartmentsModule,
    ProjectsModule,
    CapacityModule,
    DashboardModule,
    PpmModule,
    StaffingModule,
    ProductionModule,
    FinancialModule,
    AccountsModule,
    ContactsModule,
    LeadsModule,
    AutocountModule,
    MeModule,
    ReportsModule,
    NotificationsModule,
    MattermostModule,
    ProjectCostsModule,
    JobsModule,
    JobAttachmentsModule,
    CommissionTiersModule,
    SalesTargetsModule,
    SalesPerformanceModule,
    CommitteesModule,
    SoftwareModule,
    AuditModule,
    SelfAssessModule,
    OrgChartModule,
  ],
  providers: [
    // Register JwtAuthGuard globally — every API route requires a valid JWT
    // unless the route handler is decorated with @Public().
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule {}
