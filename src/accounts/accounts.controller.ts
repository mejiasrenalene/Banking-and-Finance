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
  Query,
} from '@nestjs/common';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums';
import { TransactionQueryDto } from '../transactions/dto/transaction-query.dto';
import { AccountsService } from './accounts.service';
import { AccountQueryDto } from './dto/account-query.dto';
import { CreateAccountDto } from './dto/create-account.dto';
import { LinkCustomerDto } from './dto/link-customer.dto';
import { UpdateAccountDto } from './dto/update-account.dto';

@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Roles(UserRole.EMPLOYEE)
  @Post()
  create(@Body() dto: CreateAccountDto) {
    return this.accountsService.create(dto);
  }

  @Roles(UserRole.EMPLOYEE, UserRole.ADMIN)
  @Get()
  findAll(@Query() query: AccountQueryDto) {
    return this.accountsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.accountsService.findOne(id, user);
  }

  @Roles(UserRole.EMPLOYEE)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateAccountDto) {
    return this.accountsService.update(id, dto);
  }

  @Get(':id/customers')
  findCustomers(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.accountsService.findCustomers(id, user);
  }

  @Roles(UserRole.EMPLOYEE)
  @Post(':id/customers')
  linkCustomer(@Param('id', ParseIntPipe) id: number, @Body() dto: LinkCustomerDto) {
    return this.accountsService.linkCustomer(id, dto);
  }

  @Delete(':id/customers/:customerId')
  @HttpCode(HttpStatus.NO_CONTENT)
  unlinkCustomer(
    @Param('id', ParseIntPipe) id: number,
    @Param('customerId', ParseIntPipe) customerId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.accountsService.unlinkCustomer(id, customerId, user);
  }

  @Get(':id/transactions')
  findTransactions(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: TransactionQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.accountsService.findTransactions(id, query, user);
  }
}
