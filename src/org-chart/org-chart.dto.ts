import {
  IsString, IsNotEmpty, IsOptional, IsEnum, IsInt, IsIn, Min,
} from 'class-validator';
import { Company } from '@prisma/client';

// A note on `null` vs "left out" in the update DTO:
//   • field left out (undefined) → don't touch it
//   • field sent as null         → clear it (e.g. parentId: null = move the
//                                   box to the top; personId: null = vacate it)
// @IsOptional() lets both through; the service tells them apart with
// `dto.x !== undefined`.

export class CreateOrgPositionDto {
  @IsString() @IsNotEmpty()        title: string;
  @IsString() @IsOptional()        department?: string | null;
  @IsEnum(Company) @IsOptional()   company?: Company | null;
  @IsString() @IsOptional()        parentId?: string | null;  // null / absent = top of chart
  @IsString() @IsOptional()        personId?: string | null;  // null / absent = vacant box
}

export class UpdateOrgPositionDto {
  @IsString() @IsNotEmpty() @IsOptional() title?: string;
  @IsString() @IsOptional()               department?: string | null;
  @IsEnum(Company) @IsOptional()          company?: Company | null;
  @IsString() @IsOptional()               parentId?: string | null;
  @IsString() @IsOptional()               personId?: string | null;
  @IsInt() @Min(0) @IsOptional()          sortOrder?: number;
}

// Nudge a box one place left or right among its siblings.
export class MoveOrgPositionDto {
  @IsIn(['left', 'right']) direction: 'left' | 'right';
}
