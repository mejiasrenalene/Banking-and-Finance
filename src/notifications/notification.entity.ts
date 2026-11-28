import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { NotificationType } from '../common/enums';
import { Customer } from '../customers/customer.entity';
import { Transaction } from '../transactions/transaction.entity';

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn({ name: 'NotificationID' })
  notificationId: number;

  @Column({ name: 'CustomerID', type: 'int' })
  customerId: number;

  @Column({ name: 'TransactionID', type: 'int', nullable: true })
  transactionId: number | null;

  @Column({ name: 'NotificationType', type: 'varchar', length: 20 })
  notificationType: NotificationType;

  @Column({ name: 'Message', type: 'varchar', length: 500 })
  message: string;

  @Column({ name: 'IsRead', type: 'boolean', default: false })
  isRead: boolean;

  @CreateDateColumn({ name: 'CreatedAt', type: 'datetime' })
  createdAt: Date;

  @ManyToOne(() => Customer, (customer) => customer.notifications, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'CustomerID' })
  customer?: Customer;

  @ManyToOne(() => Transaction, (transaction) => transaction.notifications, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'TransactionID' })
  transaction?: Transaction | null;
}
