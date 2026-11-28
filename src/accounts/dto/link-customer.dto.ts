import { IsEnum, IsInt, Min } from 'class-validator';
import { AccessRole } from '../../common/enums';

export class LinkCustomerDto {
  @IsInt({ message: 'customerId must be a number' })
  @Min(1, { message: 'customerId must be a valid ID' })
  customerId: number;

  @IsEnum(AccessRole, { message: 'accessRole must be one of: Owner, Joint Owner, Viewer' })
  accessRole: AccessRole;
}
