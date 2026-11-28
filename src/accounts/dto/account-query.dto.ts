import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AccountStatus, AccountType } from '../../common/enums';

export class AccountQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(AccountStatus, { message: 'status must be one of: active, frozen, closed' })
  status?: AccountStatus;

  @IsOptional()
  @IsEnum(AccountType, { message: 'accountType must be one of: Savings, Checking' })
  accountType?: AccountType;
}
