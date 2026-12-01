// Org Chart — boxes (job slots), who sits in them, and who reports to whom.
// Display only: it never changes what anyone can see in the app.
import { Module } from '@nestjs/common';
import { OrgChartController } from './org-chart.controller';
import { OrgChartService } from './org-chart.service';
import { PrismaService } from '../prisma.service';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports:     [AuditModule],
  controllers: [OrgChartController],
  providers:   [OrgChartService, PrismaService],
})
export class OrgChartModule {}
