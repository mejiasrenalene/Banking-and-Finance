import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { CustomerNotificationQueryDto, CustomerQueryDto } from './dto/customer-query.dto';
import { ReplaceCustomerDto, UpdateCustomerDto } from './dto/update-customer.dto';

@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Roles(UserRole.CUSTOMER, UserRole.EMPLOYEE)
  @Post()
  create(@Body() dto: CreateCustomerDto, @CurrentUser() user: AuthUser) {
    return this.customersService.create(dto, user);
  }

  @Roles(UserRole.EMPLOYEE, UserRole.ADMIN)
  @Get()
  findAll(@Query() query: CustomerQueryDto) {
    return this.customersService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.customersService.findOne(id, user);
  }

  @Roles(UserRole.CUSTOMER, UserRole.EMPLOYEE)
  @Put(':id')
  replace(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReplaceCustomerDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.customersService.replace(id, dto, user);
  }

  @Roles(UserRole.CUSTOMER, UserRole.EMPLOYEE)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCustomerDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.customersService.update(id, dto, user);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.customersService.remove(id);
  }

  @Get(':id/accounts')
  findAccounts(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.customersService.findAccounts(id, user);
  }

  @Get(':id/notifications')
  findNotifications(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: CustomerNotificationQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.customersService.findNotifications(id, query, user);
  }
}
