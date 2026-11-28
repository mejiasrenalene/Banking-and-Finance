import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { CustomerAccount } from '../accounts/customer-account.entity';
import { Notification } from '../notifications/notification.entity';

@Entity('customers')
export class Customer {
  @PrimaryGeneratedColumn({ name: 'CustomerID' })
  customerId: number;

  @Column({ name: 'UserID', type: 'int' })
  userId: number;

  @Column({ name: 'FirstName', type: 'varchar', length: 50 })
  firstName: string;

  @Column({ name: 'LastName', type: 'varchar', length: 50 })
  lastName: string;

  @Column({ name: 'PhoneNumber', type: 'varchar', length: 20 })
  phoneNumber: string;

  @Column({ name: 'Address', type: 'varchar', length: 255 })
  address: string;

  @Column({ name: 'DateOfBirth', type: 'date' })
  dateOfBirth: string;

  @CreateDateColumn({ name: 'CreatedAt', type: 'datetime' })
  createdAt: Date;

  @OneToOne(() => User, (user) => user.customer, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'UserID' })
  user?: User;

  @OneToMany(() => CustomerAccount, (link) => link.customer)
  accountLinks?: CustomerAccount[];

  @OneToMany(() => Notification, (notification) => notification.customer)
  notifications?: Notification[];
}
