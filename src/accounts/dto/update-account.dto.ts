import { IsEmpty, IsEnum, IsOptional } from 'class-validator';
import { AccountStatus, AccountType } from '../../common/enums';

export class UpdateAccountDto {
  @IsOptional()
  @IsEnum(AccountStatus, { message: 'status must be one of: active, frozen, closed' })
  status?: AccountStatus;

  @IsOptional()
  @IsEnum(AccountType, { message: 'accountType must be one of: Savings, Checking' })
  accountType?: AccountType;

  @IsEmpty({ message: 'balance cannot be updated directly; use a transaction instead' })
  balance?: unknown;

  @IsEmpty({ message: 'accountNumber cannot be changed' })
  accountNumber?: unknown;
}
