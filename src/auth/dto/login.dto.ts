import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';

export class LoginDto {
  @ValidateIf((o: LoginDto) => !o.email)
  @IsString({ message: 'username or email is required' })
  @IsNotEmpty({ message: 'username or email is required' })
  @MaxLength(50)
  username?: string;

  @IsOptional()
  @IsEmail({}, { message: 'email must be a valid email address' })
  email?: string;

  @IsString({ message: 'password is required' })
  @IsNotEmpty({ message: 'password is required' })
  password: string;
}
