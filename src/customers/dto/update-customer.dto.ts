import { PartialType } from '@nestjs/mapped-types';
import { CustomerDetailsDto } from './create-customer.dto';

export class ReplaceCustomerDto extends CustomerDetailsDto {}

export class UpdateCustomerDto extends PartialType(CustomerDetailsDto) {}
