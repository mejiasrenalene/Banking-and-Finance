import { IsEmail, IsEnum, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { UserRole } from '../../common/enums';

export const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
export const PASSWORD_MESSAGE =
  'password must be at least 8 characters and include uppercase, lowercase, a number and a symbol';

export class CreateUserDto {
  @IsString({ message: 'username is required' })
  @MinLength(4, { message: 'username must be at least 4 characters' })
  @MaxLength(50, { message: 'username must not exceed 50 characters' })
  @Matches(/^[a-zA-Z0-9._]+$/, { message: 'username may only contain letters, numbers, dots and underscores' })
  username: string;

  @IsEmail({}, { message: 'email must be a valid email address' })
  @MaxLength(100, { message: 'email must not exceed 100 characters' })
  email: string;

  @IsString({ message: 'password is required' })
  @MaxLength(72, { message: 'password must not exceed 72 characters' })
  @Matches(PASSWORD_RULE, { message: PASSWORD_MESSAGE })
  password: string;

  @IsOptional()
  @IsEnum(UserRole, { message: 'role must be one of: Customer, Employee, Admin' })
  role?: UserRole;
}
