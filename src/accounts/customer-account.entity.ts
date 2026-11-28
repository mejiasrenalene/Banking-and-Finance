import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { AccessRole } from '../common/enums';
import { Customer } from '../customers/customer.entity';
import { Account } from './account.entity';

@Entity('customer_accounts')
export class CustomerAccount {
  @PrimaryColumn({ name: 'CustomerID', type: 'int' })
  customerId: number;

  @PrimaryColumn({ name: 'AccountID', type: 'int' })
  accountId: number;

  @Column({ name: 'AccessRole', type: 'varchar', length: 20 })
  accessRole: AccessRole;

  @ManyToOne(() => Customer, (customer) => customer.accountLinks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'CustomerID' })
  customer?: Customer;

  @ManyToOne(() => Account, (account) => account.customerLinks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'AccountID' })
  account?: Account;
}
