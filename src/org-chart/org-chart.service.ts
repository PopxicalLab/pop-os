import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { CreateOrgPositionDto, UpdateOrgPositionDto } from './org-chart.dto';

// The only Person fields the org chart ever sends out. Everyone can open the
// chart, so this must stay free of salary / anything sensitive — a `select`
// (whitelist) rather than `include` (everything) makes that impossible to
// break by accident when Person grows new columns.
const PERSON_PUBLIC = {
  id: true, name: true, role: true, department: true, company: true, status: true,
} as const;

// Prisma's transaction client — the same API as this.prisma, but every call
// on it is part of one all-or-nothing transaction.
type Tx = Prisma.TransactionClient;

@Injectable()
export class OrgChartService {
  constructor(private readonly prisma: PrismaService) {}

  // ── read ─────────────────────────────────────────────────────

  // The whole chart as a FLAT list (each box carries its parentId); the
  // page builds the tree. Flat is simpler to send and to edit than nested
  // JSON, and a studio's chart is small enough to load in one go.
  // `unplaced` = active staff with no box yet — the admin's to-do list.
  async findAll() {
    const [positions, unplaced] = await Promise.all([
      this.prisma.orgPosition.findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        include: { person: { select: PERSON_PUBLIC } },
      }),
      this.prisma.person.findMany({
        where:   { status: 'ACTIVE', orgPosition: null },
        select:  PERSON_PUBLIC,
        orderBy: { name: 'asc' },
      }),
    ]);
    return { positions, unplaced };
  }

  async findOne(id: string) {
    const p = await this.prisma.orgPosition.findUnique({
      where: { id }, include: { person: { select: PERSON_PUBLIC } },
    });
    if (!p) throw new NotFoundException(`Org chart box ${id} not found`);
    return p;
  }

  // ── write ────────────────────────────────────────────────────

  async create(dto: CreateOrgPositionDto) {
    return this.prisma.$transaction(async (tx) => {
      const parentId = dto.parentId || null;
      const personId = dto.personId || null;
      if (parentId) await this.mustExist(tx, parentId, 'Reports-to box');
      if (personId) await this.assertPersonFree(tx, personId, null);

      // New boxes go to the right-hand end of their row.
      const last = await tx.orgPosition.findFirst({
        where: { parentId }, orderBy: { sortOrder: 'desc' }, select: { sortOrder: true },
      });

      const created = await tx.orgPosition.create({
        data: {
          title:      dto.title.trim(),
          department: dto.department || null,
          company:    dto.company ?? null,
          parentId,
          personId,
          sortOrder:  (last?.sortOrder ?? -1) + 1,
        },
      });
      if (personId) await this.logReporting(tx, created.id);
      return this.readIn(tx, created.id);
    });
  }

  async update(id: string, dto: UpdateOrgPositionDto) {
    return this.prisma.$transaction(async (tx) => {
      const before = await this.mustExist(tx, id, 'Org chart box');
      const data: Prisma.OrgPositionUncheckedUpdateInput = {};

      if (dto.title      !== undefined) data.title      = dto.title.trim();
      if (dto.department !== undefined) data.department = dto.department || null;
      if (dto.company    !== undefined) data.company    = dto.company ?? null;
      if (dto.sortOrder  !== undefined) data.sortOrder  = dto.sortOrder;

      // Reports-to: refuse loops, and send the box to the end of its new row.
      const newParent = dto.parentId === undefined ? undefined : (dto.parentId || null);
      const parentChanged = newParent !== undefined && newParent !== before.parentId;
      if (parentChanged) {
        if (newParent) await this.assertNoLoop(tx, id, newParent);
        const last = await tx.orgPosition.findFirst({
          where: { parentId: newParent }, orderBy: { sortOrder: 'desc' }, select: { sortOrder: true },
        });
        data.parentId  = newParent;
        data.sortOrder = (last?.sortOrder ?? -1) + 1;
      }

      // Who sits here: null = vacate.
      const newPerson = dto.personId === undefined ? undefined : (dto.personId || null);
      const personChanged = newPerson !== undefined && newPerson !== before.personId;
      if (personChanged && newPerson) await this.assertPersonFree(tx, newPerson, id);
      if (personChanged) data.personId = newPerson;

      await tx.orgPosition.update({ where: { id }, data });

      // Timeline entry for whoever sits in the box now, if their manager
      // changed — either the box moved, or they were just placed in it.
      if (parentChanged || (personChanged && newPerson)) await this.logReporting(tx, id);
      return this.readIn(tx, id);
    });
  }

  // Deleting a box never orphans its reports: they move up to the deleted
  // box's own manager (or to the top if it had none), keeping their order.
  async remove(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const box = await this.mustExist(tx, id, 'Org chart box');
      const reports = await tx.orgPosition.findMany({
        where: { parentId: id }, orderBy: { sortOrder: 'asc' },
      });

      if (reports.length) {
        const last = await tx.orgPosition.findFirst({
          where: { parentId: box.parentId, id: { not: id } },
          orderBy: { sortOrder: 'desc' }, select: { sortOrder: true },
        });
        let next = (last?.sortOrder ?? -1) + 1;
        for (const r of reports) {
          await tx.orgPosition.update({
            where: { id: r.id }, data: { parentId: box.parentId, sortOrder: next++ },
          });
          await this.logReporting(tx, r.id);
        }
      }

      await tx.orgPosition.delete({ where: { id } });
      return { ...box, movedUp: reports.length };
    });
  }

  // Swap places with the neighbour on the left or right (same parent).
  async move(id: string, direction: 'left' | 'right') {
    return this.prisma.$transaction(async (tx) => {
      const box = await this.mustExist(tx, id, 'Org chart box');
      const row = await tx.orgPosition.findMany({
        where: { parentId: box.parentId },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });
      // Renumber 0..n first — old rows may share a sortOrder, which would
      // make a plain swap do nothing.
      const ids = row.map(r => r.id);
      const i = ids.indexOf(id);
      const j = direction === 'left' ? i - 1 : i + 1;
      if (j >= 0 && j < ids.length) [ids[i], ids[j]] = [ids[j], ids[i]];
      for (let k = 0; k < ids.length; k++) {
        await tx.orgPosition.update({ where: { id: ids[k] }, data: { sortOrder: k } });
      }
      return this.readIn(tx, id);
    });
  }

  // ── helpers ──────────────────────────────────────────────────

  private async mustExist(tx: Tx, id: string, what: string) {
    const p = await tx.orgPosition.findUnique({ where: { id } });
    if (!p) throw new NotFoundException(`${what} not found`);
    return p;
  }

  private readIn(tx: Tx, id: string) {
    return tx.orgPosition.findUnique({
      where: { id }, include: { person: { select: PERSON_PUBLIC } },
    });
  }

  // One box per person. (The DB's @unique would refuse too, but with a
  // cryptic error — this names the box they're already in.)
  private async assertPersonFree(tx: Tx, personId: string, exceptBoxId: string | null) {
    const person = await tx.person.findUnique({
      where: { id: personId }, select: { name: true, orgPosition: { select: { id: true, title: true } } },
    });
    if (!person) throw new NotFoundException('Person not found');
    const seat = person.orgPosition;
    if (seat && seat.id !== exceptBoxId) {
      throw new ConflictException(
        `${person.name} is already in the "${seat.title}" box — vacate that box first`,
      );
    }
  }

  // A box can't report to itself or to anything beneath it, or the chart
  // would loop forever. Walk UP from the proposed manager: if we pass
  // through the box being moved, the move would create a loop.
  private async assertNoLoop(tx: Tx, id: string, newParentId: string) {
    const all = await tx.orgPosition.findMany({ select: { id: true, parentId: true } });
    const parentOf = new Map(all.map(p => [p.id, p.parentId]));
    if (!parentOf.has(newParentId)) throw new NotFoundException('Reports-to box not found');

    let cur: string | null = newParentId;
    for (let guard = 0; cur && guard <= all.length; guard++) {
      if (cur === id) {
        throw new ConflictException("A box can't report to itself or to someone who reports to it");
      }
      cur = parentOf.get(cur) ?? null;
    }
  }

  // Write a REPORTING_CHANGE entry on the timeline of whoever sits in this
  // box, saying who they report to now. Vacant box → nothing to write.
  private async logReporting(tx: Tx, boxId: string) {
    const box = await tx.orgPosition.findUnique({
      where: { id: boxId },
      include: { parent: { include: { person: { select: { name: true } } } } },
    });
    if (!box?.personId) return;

    const p = box.parent;
    const to = !p            ? 'top of the org chart (no manager)'
             : p.person      ? `${p.person.name} (${p.title})`
             :                 `${p.title} (vacant)`;
    await tx.personEvent.create({
      data: {
        personId: box.personId,
        type:     'REPORTING_CHANGE',
        title:    p ? `Now reports to ${to}` : `Moved to the ${to}`,
        note:     `Org chart box: ${box.title}`,
      },
    });
  }
}
