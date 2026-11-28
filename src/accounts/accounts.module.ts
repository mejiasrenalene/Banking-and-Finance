import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomersModule } from '../customers/customers.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { Transaction } from '../transactions/transaction.entity';
import { Account } from './account.entity';
import { AccountsController } from './accounts.controller';
import { AccountsService } from './accounts.service';
import { CustomerAccount } from './customer-account.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Account, CustomerAccount, Transaction]),
    CustomersModule,
    NotificationsModule,
  ],
  controllers: [AccountsController],
  providers: [AccountsService],
  exports: [AccountsService],
})
export class AccountsModule {}
