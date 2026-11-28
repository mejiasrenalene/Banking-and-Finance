import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { NotificationType } from '../../common/enums';

export class CreateNotificationDto {
  @IsInt({ message: 'customerId must be a number' })
  @Min(1, { message: 'customerId must be a valid ID' })
  customerId: number;

  @IsOptional()
  @IsInt({ message: 'transactionId must be a number' })
  @Min(1, { message: 'transactionId must be a valid ID' })
  transactionId?: number;

  @IsEnum(NotificationType, {
    message: 'notificationType must be one of: Transaction Alert, Account Alert, System Message',
  })
  notificationType: NotificationType;

  @IsString({ message: 'message is required' })
  @IsNotEmpty({ message: 'message is required' })
  @MaxLength(500, { message: 'message must not exceed 500 characters' })
  message: string;
}
