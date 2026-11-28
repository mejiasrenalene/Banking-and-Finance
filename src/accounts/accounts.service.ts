import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOptionsWhere, Repository } from 'typeorm';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { paginate } from '../common/dto/pagination-query.dto';
import { AccessRole, AccountStatus, NotificationType, UserRole } from '../common/enums';
import { CustomersService } from '../customers/customers.service';
import { NotificationsService } from '../notifications/notifications.service';
import { TransactionQueryDto } from '../transactions/dto/transaction-query.dto';
import { applyTransactionFilters } from '../transactions/transaction-filters';
import { Transaction } from '../transactions/transaction.entity';
import { Account } from './account.entity';
import { CustomerAccount } from './customer-account.entity';
import { AccountQueryDto } from './dto/account-query.dto';
import { CreateAccountDto } from './dto/create-account.dto';
import { LinkCustomerDto } from './dto/link-customer.dto';
import { UpdateAccountDto } from './dto/update-account.dto';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account) private readonly accountsRepo: Repository<Account>,
    @InjectRepository(CustomerAccount) private readonly linksRepo: Repository<CustomerAccount>,
    @InjectRepository(Transaction) private readonly transactionsRepo: Repository<Transaction>,
    private readonly customersService: CustomersService,
    private readonly notificationsService: NotificationsService,
    private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateAccountDto) {
    const customer = await this.customersService.getOrFail(dto.customerId);
    const accountNumber = await this.generateAccountNumber();

    const account = await this.dataSource.transaction(async (manager) => {
      const saved = await manager.save(
        manager.create(Account, { accountNumber, accountType: dto.accountType, balance: 0 }),
      );
      await manager.save(
        manager.create(CustomerAccount, {
          customerId: customer.customerId,
          accountId: saved.accountId,
          accessRole: AccessRole.OWNER,
        }),
      );
      await this.notificationsService.notify(
        [
          {
            customerId: customer.customerId,
            notificationType: NotificationType.ACCOUNT_ALERT,
            message: `Your new ${dto.accountType} account ${accountNumber} has been opened.`,
          },
        ],
        manager,
      );
      return saved;
    });

    return this.getOrFail(account.accountId);
  }

  async findAll(query: AccountQueryDto) {
    const where: FindOptionsWhere<Account> = {};
    if (query.status) where.status = query.status;
    if (query.accountType) where.accountType = query.accountType;

    const [data, total] = await this.accountsRepo.findAndCount({
      where,
      order: { accountId: 'ASC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return paginate(data, total, query);
  }

  async findOne(accountId: number, currentUser: AuthUser) {
    const account = await this.getOrFail(accountId);
    await this.assertCanView(accountId, currentUser);
    return account;
  }

  async update(accountId: number, dto: UpdateAccountDto) {
    const account = await this.getOrFail(accountId);
    if (!dto.status && !dto.accountType) {
      throw new BadRequestException('Provide status or accountType to update.');
    }
    if (account.status === AccountStatus.CLOSED && dto.status && dto.status !== AccountStatus.CLOSED) {
      throw new ConflictException('A closed account cannot be reopened.');
    }
    if (dto.status === AccountStatus.CLOSED && account.balance > 0) {
      throw new ConflictException('The balance must be zero before the account can be closed.');
    }

    const statusChanged = dto.status && dto.status !== account.status;
    if (dto.status) account.status = dto.status;
    if (dto.accountType) account.accountType = dto.accountType;
    const saved = await this.accountsRepo.save(account);

    if (statusChanged) {
      const links = await this.linksRepo.find({ where: { accountId } });
      await this.notificationsService.notify(
        links.map((link) => ({
          customerId: link.customerId,
          notificationType: NotificationType.ACCOUNT_ALERT,
          message: `Account ${account.accountNumber} is now ${account.status}.`,
        })),
      );
    }
    return saved;
  }

  async findCustomers(accountId: number, currentUser: AuthUser) {
    await this.getOrFail(accountId);
    await this.assertCanView(accountId, currentUser);

    const links = await this.linksRepo.find({
      where: { accountId },
      relations: { customer: true },
      order: { customerId: 'ASC' },
    });
    return {
      data: links.map((link) => ({
        customerId: link.customerId,
        accountId: link.accountId,
        firstName: link.customer?.firstName,
        lastName: link.customer?.lastName,
        accessRole: link.accessRole,
      })),
      totalItems: links.length,
    };
  }

  async linkCustomer(accountId: number, dto: LinkCustomerDto) {
    await this.getOrFail(accountId);
    await this.customersService.getOrFail(dto.customerId);

    const existing = await this.linksRepo.findOne({ where: { accountId, customerId: dto.customerId } });
    if (existing) {
      throw new ConflictException(`Customer ${dto.customerId} is already linked to account ${accountId}.`);
    }
    return this.linksRepo.save(this.linksRepo.create({ accountId, ...dto }));
  }

  async unlinkCustomer(accountId: number, customerId: number, currentUser: AuthUser) {
    await this.getOrFail(accountId);

    if (currentUser.role === UserRole.CUSTOMER) {
      const holder = await this.getHolderLink(accountId, currentUser.userId);
      if (!holder || holder.accessRole !== AccessRole.OWNER) {
        throw new ForbiddenException('Only an Owner of this account can remove a linked customer.');
      }
    }

    const link = await this.linksRepo.findOne({ where: { accountId, customerId } });
    if (!link) {
      throw new NotFoundException(`Customer ${customerId} is not linked to account ${accountId}.`);
    }
    if (link.accessRole === AccessRole.OWNER) {
      const owners = await this.linksRepo.count({ where: { accountId, accessRole: AccessRole.OWNER } });
      if (owners <= 1) throw new ConflictException('An account must keep at least one Owner.');
    }
    await this.linksRepo.remove(link);
  }

  async findTransactions(accountId: number, query: TransactionQueryDto, currentUser: AuthUser) {
    await this.getOrFail(accountId);
    await this.assertCanView(accountId, currentUser);

    const qb = this.transactionsRepo
      .createQueryBuilder('t')
      .where('(t.sourceAccountId = :accountId OR t.destinationAccountId = :accountId)', { accountId });
    const [data, total] = await applyTransactionFilters(qb, query).getManyAndCount();
    return paginate(data, total, query);
  }

  async getOrFail(accountId: number) {
    const account = await this.accountsRepo.findOne({ where: { accountId } });
    if (!account) throw new NotFoundException(`No account exists with ID ${accountId}.`);
    return account;
  }

  async getHolderLink(accountId: number, userId: number) {
    const customer = await this.customersService.findByUserId(userId);
    if (!customer) return null;
    return this.linksRepo.findOne({ where: { accountId, customerId: customer.customerId } });
  }

  private async assertCanView(accountId: number, currentUser: AuthUser) {
    if (currentUser.role !== UserRole.CUSTOMER) return;
    const link = await this.getHolderLink(accountId, currentUser.userId);
    if (!link) throw new ForbiddenException(`You are not linked to account ${accountId}.`);
  }

  private async generateAccountNumber() {
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidate = `1001${Math.floor(10000000 + Math.random() * 90000000)}`;
      const taken = await this.accountsRepo.exists({ where: { accountNumber: candidate } });
      if (!taken) return candidate;
    }
    throw new ConflictException('Could not generate a unique account number. Please try again.');
  }
}
