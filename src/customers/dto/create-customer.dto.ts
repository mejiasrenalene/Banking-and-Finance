import { IsDateString, IsInt, IsNotEmpty, IsString, Matches, MaxLength, Min } from 'class-validator';

export class CustomerDetailsDto {
  @IsString({ message: 'firstName is required' })
  @IsNotEmpty({ message: 'firstName is required' })
  @MaxLength(50, { message: 'firstName must not exceed 50 characters' })
  firstName: string;

  @IsString({ message: 'lastName is required' })
  @IsNotEmpty({ message: 'lastName is required' })
  @MaxLength(50, { message: 'lastName must not exceed 50 characters' })
  lastName: string;

  @IsString({ message: 'phoneNumber is required' })
  @Matches(/^(09|\+639)\d{9}$/, { message: 'phoneNumber must be a valid PH mobile number (e.g. 09171234567)' })
  phoneNumber: string;

  @IsString({ message: 'address is required' })
  @IsNotEmpty({ message: 'address is required' })
  @MaxLength(255, { message: 'address must not exceed 255 characters' })
  address: string;

  @IsDateString({ strict: true }, { message: 'dateOfBirth must use the format YYYY-MM-DD' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'dateOfBirth must use the format YYYY-MM-DD' })
  dateOfBirth: string;
}

export class CreateCustomerDto extends CustomerDetailsDto {
  @IsInt({ message: 'userId must be a number' })
  @Min(1, { message: 'userId must be a valid ID' })
  userId: number;
}
