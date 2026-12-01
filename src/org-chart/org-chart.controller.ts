import {
  Controller, Get, Post, Patch, Delete, Param, Body, Req,
} from '@nestjs/common';
import { OrgChartService } from './org-chart.service';
import { CreateOrgPositionDto, UpdateOrgPositionDto, MoveOrgPositionDto } from './org-chart.dto';
import { AuditService } from '../audit/audit.service';
import { requireRole, ADMIN_ONLY } from '../common/roles';

// Org Chart — everyone signed in may READ it; only ADMIN may change it.
// That's why this uses requireRole() per write route instead of locking the
// whole controller with onlyRoles().
@Controller('api/org-chart')
export class OrgChartController {
  constructor(
    private readonly svc: OrgChartService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  findAll() { return this.svc.findAll(); }

  @Post()
  async create(@Body() dto: CreateOrgPositionDto, @Req() req: any) {
    requireRole(req, ADMIN_ONLY);
    const result = await this.svc.create(dto);
    this.audit.log(req.user, 'CREATE', 'OrgPosition', result!.id, label(result), result);
    return result;
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateOrgPositionDto, @Req() req: any) {
    requireRole(req, ADMIN_ONLY);
    const before = await this.svc.findOne(id);
    const result = await this.svc.update(id, dto);
    this.audit.log(req.user, 'UPDATE', 'OrgPosition', id, label(result), result, before);
    return result;
  }

  @Post(':id/move')
  async move(@Param('id') id: string, @Body() dto: MoveOrgPositionDto, @Req() req: any) {
    requireRole(req, ADMIN_ONLY);
    return this.svc.move(id, dto.direction);   // reorder only — not worth an audit row
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: any) {
    requireRole(req, ADMIN_ONLY);
    const before = await this.svc.findOne(id);
    const result = await this.svc.remove(id);
    this.audit.log(req.user, 'DELETE', 'OrgPosition', id, label(before), result);
    return result;
  }
}

// Human label for the Audit Log: "3D Director — Tom" or "3D Artist — vacant".
function label(p: any): string {
  return `${p?.title ?? 'Box'} — ${p?.person?.name ?? 'vacant'}`;
}
