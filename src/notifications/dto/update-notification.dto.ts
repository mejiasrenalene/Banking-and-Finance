import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateNotificationDto {
  @IsOptional()
  @IsBoolean({ message: 'isRead must be true or false' })
  isRead?: boolean;
}
