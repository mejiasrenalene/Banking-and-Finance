import { Exclude } from 'class-transformer';
import { Column, CreateDateColumn, Entity, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { UserRole } from '../common/enums';
import { Customer } from '../customers/customer.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn({ name: 'UserID' })
  userId: number;

  @Column({ name: 'Username', type: 'varchar', length: 50, unique: true })
  username: string;

  @Column({ name: 'Email', type: 'varchar', length: 100, unique: true })
  email: string;

  @Exclude()
  @Column({ name: 'PasswordHash', type: 'varchar', length: 255 })
  passwordHash: string;

  @Column({ name: 'Role', type: 'varchar', length: 20 })
  role: UserRole;

  @Column({ name: 'IsActive', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'CreatedAt', type: 'datetime' })
  createdAt: Date;

  @OneToOne(() => Customer, (customer) => customer.user)
  customer?: Customer;
}
