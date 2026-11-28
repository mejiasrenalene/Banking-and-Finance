import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { NotificationType, UserRole } from '../common/enums';
import { Customer } from '../customers/customer.entity';
import { Transaction } from '../transactions/transaction.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { Notification } from './notification.entity';
import { SmsGatewayService } from './sms-gateway.service';

export interface NotificationInput {
  customerId: number;
  notificationType: NotificationType;
  message: string;
  transactionId?: number | null;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification) private readonly notificationsRepo: Repository<Notification>,
    @InjectRepository(Customer) private readonly customersRepo: Repository<Customer>,
    @InjectRepository(Transaction) private readonly transactionsRepo: Repository<Transaction>,
    private readonly sms: SmsGatewayService,
  ) {}

  async notify(inputs: NotificationInput[], manager?: EntityManager) {
    if (inputs.length === 0) return [];
    const repo = manager ? manager.getRepository(Notification) : this.notificationsRepo;
    const customerRepo = manager ? manager.getRepository(Customer) : this.customersRepo;

    const saved = await repo.save(
      inputs.map((input) =>
        repo.create({
          customerId: input.customerId,
          transactionId: input.transactionId ?? null,
          notificationType: input.notificationType,
          message: input.message,
        }),
      ),
    );

    const customers = await customerRepo.find({
      where: { customerId: In([...new Set(inputs.map((i) => i.customerId))]) },
    });
    const phones = new Map(customers.map((c) => [c.customerId, c.phoneNumber]));
    for (const notification of saved) {
      const phone = phones.get(notification.customerId);
      if (phone) this.sms.send(phone, notification.message);
    }
    return saved;
  }

  async create(dto: CreateNotificationDto) {
    const customer = await this.customersRepo.findOne({ where: { customerId: dto.customerId } });
    if (!customer) throw new NotFoundException(`No customer exists with ID ${dto.customerId}.`);

    if (dto.transactionId) {
      const transaction = await this.transactionsRepo.findOne({ where: { transactionId: dto.transactionId } });
      if (!transaction) throw new NotFoundException(`No transaction exists with ID ${dto.transactionId}.`);
    }

    const [notification] = await this.notify([dto]);
    return notification;
  }

  async findOne(notificationId: number, currentUser: AuthUser) {
    const notification = await this.getOrFail(notificationId);
    if (currentUser.role === UserRole.CUSTOMER) {
      await this.assertRecipient(notification, currentUser, 'You can only view your own notifications.');
    }
    return notification;
  }

  async update(notificationId: number, dto: UpdateNotificationDto, currentUser: AuthUser) {
    const notification = await this.getOrFail(notificationId);
    await this.assertRecipient(notification, currentUser, 'Only the customer who received it can mark it as read.');
    notification.isRead = dto.isRead ?? true;
    return this.notificationsRepo.save(notification);
  }

  async remove(notificationId: number, currentUser: AuthUser) {
    const notification = await this.getOrFail(notificationId);
    if (currentUser.role !== UserRole.ADMIN) {
      await this.assertRecipient(notification, currentUser, 'You can only delete your own notifications.');
    }
    await this.notificationsRepo.remove(notification);
  }

  private async getOrFail(notificationId: number) {
    const notification = await this.notificationsRepo.findOne({ where: { notificationId } });
    if (!notification) throw new NotFoundException(`No notification exists with ID ${notificationId}.`);
    return notification;
  }

  private async assertRecipient(notification: Notification, currentUser: AuthUser, message: string) {
    const customer = await this.customersRepo.findOne({ where: { userId: currentUser.userId } });
    if (!customer || customer.customerId !== notification.customerId) {
      throw new ForbiddenException(message);
    }
  }
}
