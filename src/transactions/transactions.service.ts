import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomInt } from 'crypto';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { Account } from '../accounts/account.entity';
import { AccountsService } from '../accounts/accounts.service';
import { CustomerAccount } from '../accounts/customer-account.entity';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { paginate } from '../common/dto/pagination-query.dto';
import {
  AccessRole,
  AccountStatus,
  NotificationType,
  TransactionStatus,
  TransactionType,
  UserRole,
} from '../common/enums';
import { CustomersService } from '../customers/customers.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { TransactionQueryDto } from './dto/transaction-query.dto';
import { applyTransactionFilters } from './transaction-filters';
import { Transaction } from './transaction.entity';

const round2 = (value: number) => Math.round(value * 100) / 100;
const peso = (value: number) =>
  `PHP ${value.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction) private readonly transactionsRepo: Repository<Transaction>,
    @InjectRepository(CustomerAccount) private readonly linksRepo: Repository<CustomerAccount>,
    private readonly accountsService: AccountsService,
    private readonly customersService: CustomersService,
    private readonly notificationsService: NotificationsService,
    private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateTransactionDto, currentUser: AuthUser) {
    this.validateShape(dto);
    if (currentUser.role === UserRole.CUSTOMER) {
      await this.assertCustomerMayTransact(dto, currentUser);
    }

    const saved = await this.dataSource.transaction(async (manager) => {
      const ids = [dto.sourceAccountId, dto.destinationAccountId].filter((id): id is number => !!id);
      const accounts = await manager.find(Account, {
        where: { accountId: In(ids) },
        order: { accountId: 'ASC' },
        lock: { mode: 'pessimistic_write' },
      });
      const byId = new Map(accounts.map((a) => [a.accountId, a]));

      const source = dto.sourceAccountId ? this.requireActive(byId, dto.sourceAccountId) : null;
      const destination = dto.destinationAccountId ? this.requireActive(byId, dto.destinationAccountId) : null;

      if (source) {
        if (source.balance < dto.amount) {
          throw new ConflictException(
            `Insufficient balance in account ${source.accountNumber}. Available: ${peso(source.balance)}.`,
          );
        }
        source.balance = round2(source.balance - dto.amount);
        await manager.save(source);
      }
      if (destination) {
        destination.balance = round2(destination.balance + dto.amount);
        await manager.save(destination);
      }

      const transaction = await manager.save(
        manager.create(Transaction, {
          transactionType: dto.transactionType,
          sourceAccountId: source?.accountId ?? null,
          destinationAccountId: destination?.accountId ?? null,
          amount: dto.amount,
          description: dto.description ?? null,
          status: TransactionStatus.COMPLETED,
          referenceNumber: this.generateReference(),
        }),
      );

      await this.sendAlerts(manager, transaction, source, destination);
      return transaction;
    });

    return this.getOrFail(saved.transactionId);
  }

  async findAll(query: TransactionQueryDto, currentUser: AuthUser) {
    const qb = this.transactionsRepo.createQueryBuilder('t');

    if (currentUser.role === UserRole.CUSTOMER) {
      const accountIds = await this.customerAccountIds(currentUser.userId);
      if (accountIds.length === 0) return paginate([], 0, query);
      qb.where('(t.sourceAccountId IN (:...ids) OR t.destinationAccountId IN (:...ids))', { ids: accountIds });
    }

    const [data, total] = await applyTransactionFilters(qb, query).getManyAndCount();
    return paginate(data, total, query);
  }

  async findOne(transactionId: number, currentUser: AuthUser) {
    const transaction = await this.getOrFail(transactionId);
    if (currentUser.role === UserRole.CUSTOMER) {
      const accountIds = await this.customerAccountIds(currentUser.userId);
      const involved = [transaction.sourceAccountId, transaction.destinationAccountId].some(
        (id) => id !== null && accountIds.includes(id),
      );
      if (!involved) throw new ForbiddenException('You can only view transactions on your own accounts.');
    }
    return transaction;
  }

  private async getOrFail(transactionId: number) {
    const transaction = await this.transactionsRepo.findOne({ where: { transactionId } });
    if (!transaction) throw new NotFoundException(`No transaction exists with ID ${transactionId}.`);
    return transaction;
  }

  private validateShape(dto: CreateTransactionDto) {
    const errors: string[] = [];
    const { transactionType: type, sourceAccountId: src, destinationAccountId: dst } = dto;

    if (type === TransactionType.DEPOSIT) {
      if (!dst) errors.push('destinationAccountId is required for a deposit');
      if (src) errors.push('sourceAccountId must not be set for a deposit');
    }
    if (type === TransactionType.WITHDRAWAL) {
      if (!src) errors.push('sourceAccountId is required for a withdrawal');
      if (dst) errors.push('destinationAccountId must not be set for a withdrawal');
    }
    if (type === TransactionType.TRANSFER) {
      if (!src) errors.push('sourceAccountId is required for a transfer');
      if (!dst) errors.push('destinationAccountId is required for a transfer');
      if (src && dst && src === dst) errors.push('sourceAccountId and destinationAccountId must be different');
    }

    if (errors.length) throw new BadRequestException({ message: 'Validation failed.', errors });
  }

  private async assertCustomerMayTransact(dto: CreateTransactionDto, currentUser: AuthUser) {
    const accountId = dto.transactionType === TransactionType.DEPOSIT ? dto.destinationAccountId! : dto.sourceAccountId!;
    await this.accountsService.getOrFail(accountId);

    const link = await this.accountsService.getHolderLink(accountId, currentUser.userId);
    if (!link) {
      throw new ForbiddenException(`You are not linked to account ${accountId}.`);
    }
    if (link.accessRole === AccessRole.VIEWER) {
      throw new ForbiddenException('Viewer access cannot make transactions on this account.');
    }
  }

  private requireActive(byId: Map<number, Account>, accountId: number) {
    const account = byId.get(accountId);
    if (!account) throw new NotFoundException(`No account exists with ID ${accountId}.`);
    if (account.status !== AccountStatus.ACTIVE) {
      throw new ConflictException(`Account ${account.accountNumber} is ${account.status} and cannot be used.`);
    }
    return account;
  }

  private async sendAlerts(
    manager: EntityManager,
    transaction: Transaction,
    source: Account | null,
    destination: Account | null,
  ) {
    const amount = peso(transaction.amount);
    const ref = transaction.referenceNumber;
    const alerts: { accountId: number; message: string }[] = [];

    if (source) {
      const action = transaction.transactionType === TransactionType.TRANSFER ? 'transferred from' : 'withdrawn from';
      alerts.push({
        accountId: source.accountId,
        message: `${amount} was ${action} account ${source.accountNumber}. New balance: ${peso(source.balance)}. Ref: ${ref}`,
      });
    }
    if (destination) {
      alerts.push({
        accountId: destination.accountId,
        message: `${amount} was credited to account ${destination.accountNumber}. New balance: ${peso(destination.balance)}. Ref: ${ref}`,
      });
    }

    const links = await manager.find(CustomerAccount, {
      where: { accountId: In(alerts.map((a) => a.accountId)) },
    });
    await this.notificationsService.notify(
      alerts.flatMap((alert) =>
        links
          .filter((link) => link.accountId === alert.accountId)
          .map((link) => ({
            customerId: link.customerId,
            transactionId: transaction.transactionId,
            notificationType: NotificationType.TRANSACTION_ALERT,
            message: alert.message,
          })),
      ),
      manager,
    );
  }

  private async customerAccountIds(userId: number) {
    const customer = await this.customersService.findByUserId(userId);
    if (!customer) return [];
    const links = await this.linksRepo.find({ where: { customerId: customer.customerId } });
    return links.map((link) => link.accountId);
  }

  private generateReference() {
    const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
    return `TXN${stamp}${randomInt(100000, 999999)}`;
  }
}
