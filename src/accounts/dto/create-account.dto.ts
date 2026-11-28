import { IsEnum, IsInt, Min } from 'class-validator';
import { AccountType } from '../../common/enums';

export class CreateAccountDto {
  @IsInt({ message: 'customerId must be a number' })
  @Min(1, { message: 'customerId must be a valid ID' })
  customerId: number;

  @IsEnum(AccountType, { message: 'accountType must be one of: Savings, Checking' })
  accountType: AccountType;
}
