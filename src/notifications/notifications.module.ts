import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from '../customers/customer.entity';
import { Transaction } from '../transactions/transaction.entity';
import { Notification } from './notification.entity';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { SmsGatewayService } from './sms-gateway.service';

@Module({
  imports: [TypeOrmModule.forFeature([Notification, Customer, Transaction])],
  controllers: [NotificationsController],
  providers: [NotificationsService, SmsGatewayService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
