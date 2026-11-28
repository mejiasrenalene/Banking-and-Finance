import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { AccountStatus, AccountType } from '../common/enums';
import { DecimalTransformer } from '../common/utils/decimal.transformer';
import { CustomerAccount } from './customer-account.entity';
import { Transaction } from '../transactions/transaction.entity';

@Entity('accounts')
export class Account {
  @PrimaryGeneratedColumn({ name: 'AccountID' })
  accountId: number;

  @Column({ name: 'AccountNumber', type: 'varchar', length: 20, unique: true })
  accountNumber: string;

  @Column({ name: 'AccountType', type: 'varchar', length: 20 })
  accountType: AccountType;

  @Column({
    name: 'Balance',
    type: 'decimal',
    precision: 15,
    scale: 2,
    default: 0,
    transformer: DecimalTransformer,
  })
  balance: number;

  @Column({ name: 'Status', type: 'varchar', length: 20, default: AccountStatus.ACTIVE })
  status: AccountStatus;

  @CreateDateColumn({ name: 'CreatedAt', type: 'datetime' })
  createdAt: Date;

  @OneToMany(() => CustomerAccount, (link) => link.account)
  customerLinks?: CustomerAccount[];

  @OneToMany(() => Transaction, (transaction) => transaction.sourceAccount)
  outgoingTransactions?: Transaction[];

  @OneToMany(() => Transaction, (transaction) => transaction.destinationAccount)
  incomingTransactions?: Transaction[];
}
