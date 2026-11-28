import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { TransactionStatus, TransactionType } from '../../common/enums';

export class TransactionQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(TransactionType, { message: 'transactionType must be one of: deposit, withdrawal, transfer' })
  transactionType?: TransactionType;

  @IsOptional()
  @IsEnum(TransactionStatus, { message: 'status must be one of: pending, completed, failed' })
  status?: TransactionStatus;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  referenceNumber?: string;

  @IsOptional()
  @IsDateString({}, { message: 'from must be a valid date (YYYY-MM-DD)' })
  from?: string;

  @IsOptional()
  @IsDateString({}, { message: 'to must be a valid date (YYYY-MM-DD)' })
  to?: string;
}
