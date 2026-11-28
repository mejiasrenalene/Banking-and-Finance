import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Like, Repository } from 'typeorm';
import { CustomerAccount } from '../accounts/customer-account.entity';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { paginate } from '../common/dto/pagination-query.dto';
import { UserRole } from '../common/enums';
import { Notification } from '../notifications/notification.entity';
import { User } from '../users/user.entity';
import { Customer } from './customer.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { CustomerNotificationQueryDto, CustomerQueryDto } from './dto/customer-query.dto';
import { ReplaceCustomerDto, UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer) private readonly customersRepo: Repository<Customer>,
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    @InjectRepository(CustomerAccount) private readonly linksRepo: Repository<CustomerAccount>,
    @InjectRepository(Notification) private readonly notificationsRepo: Repository<Notification>,
  ) {}

  async create(dto: CreateCustomerDto, currentUser: AuthUser) {
    if (currentUser.role === UserRole.CUSTOMER && currentUser.userId !== dto.userId) {
      throw new ForbiddenException('A customer can only create a profile for their own user account.');
    }

    const user = await this.usersRepo.findOne({ where: { userId: dto.userId } });
    if (!user) throw new NotFoundException(`No user exists with ID ${dto.userId}.`);
    if (user.role !== UserRole.CUSTOMER) {
      throw new BadRequestException('A customer profile can only be linked to a user with the Customer role.');
    }

    const existing = await this.customersRepo.findOne({ where: { userId: dto.userId } });
    if (existing) throw new ConflictException(`User ${dto.userId} already has a customer profile.`);

    return this.customersRepo.save(this.customersRepo.create(dto));
  }

  async findAll(query: CustomerQueryDto) {
    const term = query.search?.trim();
    const where = term
      ? [
          { firstName: Like(`%${term}%`) },
          { lastName: Like(`%${term}%`) },
          { phoneNumber: Like(`%${term}%`) },
        ]
      : {};

    const [data, total] = await this.customersRepo.findAndCount({
      where,
      order: { customerId: 'ASC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return paginate(data, total, query);
  }

  async findOne(customerId: number, currentUser: AuthUser) {
    const customer = await this.getOrFail(customerId);
    this.assertCanAccess(customer, currentUser, 'You can only view your own customer profile.');
    return customer;
  }

  async replace(customerId: number, dto: ReplaceCustomerDto, currentUser: AuthUser) {
    const customer = await this.getOrFail(customerId);
    this.assertCanAccess(customer, currentUser, 'You can only update your own customer profile.');
    Object.assign(customer, {
      firstName: dto.firstName,
      lastName: dto.lastName,
      phoneNumber: dto.phoneNumber,
      address: dto.address,
      dateOfBirth: dto.dateOfBirth,
    });
    return this.customersRepo.save(customer);
  }

  async update(customerId: number, dto: UpdateCustomerDto, currentUser: AuthUser) {
    const customer = await this.getOrFail(customerId);
    this.assertCanAccess(customer, currentUser, 'You can only update your own customer profile.');
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Provide at least one field to update.');
    }
    Object.assign(customer, dto);
    return this.customersRepo.save(customer);
  }

  async remove(customerId: number) {
    const customer = await this.getOrFail(customerId);
    await this.customersRepo.remove(customer);
  }

  async findAccounts(customerId: number, currentUser: AuthUser) {
    const customer = await this.getOrFail(customerId);
    this.assertCanAccess(customer, currentUser, 'You can only view your own accounts.');

    const links = await this.linksRepo.find({
      where: { customerId },
      relations: { account: true },
      order: { accountId: 'ASC' },
    });
    return {
      data: links.map((link) => ({ ...link.account, accessRole: link.accessRole })),
      totalItems: links.length,
    };
  }

  async findNotifications(customerId: number, query: CustomerNotificationQueryDto, currentUser: AuthUser) {
    const customer = await this.getOrFail(customerId);
    this.assertCanAccess(customer, currentUser, 'You can only view your own notifications.');

    const where: FindOptionsWhere<Notification> = { customerId };
    if (query.isRead !== undefined) where.isRead = query.isRead;

    const [data, total] = await this.notificationsRepo.findAndCount({
      where,
      order: { createdAt: 'DESC', notificationId: 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return paginate(data, total, query);
  }

  findByUserId(userId: number) {
    return this.customersRepo.findOne({ where: { userId } });
  }

  async getOrFail(customerId: number) {
    const customer = await this.customersRepo.findOne({ where: { customerId } });
    if (!customer) throw new NotFoundException(`No customer exists with ID ${customerId}.`);
    return customer;
  }

  private assertCanAccess(customer: Customer, currentUser: AuthUser, message: string) {
    if (currentUser.role === UserRole.CUSTOMER && customer.userId !== currentUser.userId) {
      throw new ForbiddenException(message);
    }
  }
}
