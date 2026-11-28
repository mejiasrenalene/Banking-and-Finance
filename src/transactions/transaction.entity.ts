import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { TransactionStatus, TransactionType } from '../common/enums';
import { DecimalTransformer } from '../common/utils/decimal.transformer';
import { Account } from '../accounts/account.entity';
import { Notification } from '../notifications/notification.entity';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn({ name: 'TransactionID' })
  transactionId: number;

  @Column({ name: 'SourceAccountID', type: 'int', nullable: true })
  sourceAccountId: number | null;

  @Column({ name: 'DestinationAccountID', type: 'int', nullable: true })
  destinationAccountId: number | null;

  @Column({ name: 'TransactionType', type: 'varchar', length: 20 })
  transactionType: TransactionType;

  @Column({
    name: 'Amount',
    type: 'decimal',
    precision: 15,
    scale: 2,
    transformer: DecimalTransformer,
  })
  amount: number;

  @Column({ name: 'Description', type: 'varchar', length: 255, nullable: true })
  description: string | null;

  @Column({ name: 'Status', type: 'varchar', length: 20, default: TransactionStatus.PENDING })
  status: TransactionStatus;

  @Column({ name: 'ReferenceNumber', type: 'varchar', length: 50, unique: true })
  referenceNumber: string;

  @CreateDateColumn({ name: 'CreatedAt', type: 'datetime' })
  createdAt: Date;

  @ManyToOne(() => Account, (account) => account.outgoingTransactions, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'SourceAccountID' })
  sourceAccount?: Account | null;

  @ManyToOne(() => Account, (account) => account.incomingTransactions, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'DestinationAccountID' })
  destinationAccount?: Account | null;

  @OneToMany(() => Notification, (notification) => notification.transaction)
  notifications?: Notification[];
}
