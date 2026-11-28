import { IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { TransactionType } from '../../common/enums';

export class CreateTransactionDto {
  @IsEnum(TransactionType, { message: 'transactionType must be one of: deposit, withdrawal, transfer' })
  transactionType: TransactionType;

  @IsOptional()
  @IsInt({ message: 'sourceAccountId must be a number' })
  @Min(1, { message: 'sourceAccountId must be a valid ID' })
  sourceAccountId?: number;

  @IsOptional()
  @IsInt({ message: 'destinationAccountId must be a number' })
  @Min(1, { message: 'destinationAccountId must be a valid ID' })
  destinationAccountId?: number;

  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'amount must be a number with at most 2 decimal places' })
  @Min(0.01, { message: 'amount must be greater than 0' })
  @Max(9999999999999.99, { message: 'amount is too large' })
  amount: number;

  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'description must not exceed 255 characters' })
  description?: string;
}
