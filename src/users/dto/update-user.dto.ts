import { IsBoolean, IsEmail, IsEnum, IsOptional, MaxLength } from 'class-validator';
import { UserRole } from '../../common/enums';

export class UpdateUserDto {
  @IsOptional()
  @IsEmail({}, { message: 'email must be a valid email address' })
  @MaxLength(100, { message: 'email must not exceed 100 characters' })
  email?: string;

  @IsOptional()
  @IsEnum(UserRole, { message: 'role must be one of: Customer, Employee, Admin' })
  role?: UserRole;

  @IsOptional()
  @IsBoolean({ message: 'isActive must be true or false' })
  isActive?: boolean;
}
