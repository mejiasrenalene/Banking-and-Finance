import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { FindOptionsWhere, Repository } from 'typeorm';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { paginate } from '../common/dto/pagination-query.dto';
import { UserRole } from '../common/enums';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserQueryDto } from './dto/user-query.dto';
import { User } from './user.entity';

const SALT_ROUNDS = 12;

@Injectable()
export class UsersService implements OnApplicationBootstrap {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    const adminCount = await this.usersRepo.count({ where: { role: UserRole.ADMIN } });
    if (adminCount > 0) return;

    const admin = this.usersRepo.create({
      username: this.config.get('ADMIN_USERNAME', 'admin01'),
      email: this.config.get('ADMIN_EMAIL', 'admin01@bank.com'),
      passwordHash: await bcrypt.hash(this.config.get('ADMIN_PASSWORD', 'Admin@12345'), SALT_ROUNDS),
      role: UserRole.ADMIN,
    });
    await this.usersRepo.save(admin);
    this.logger.log(`Default admin account "${admin.username}" created.`);
  }

  findByUsernameOrEmail(identifier: string) {
    return this.usersRepo.findOne({
      where: [{ username: identifier }, { email: identifier }],
    });
  }

  findActiveById(userId: number) {
    return this.usersRepo.findOne({ where: { userId, isActive: true } });
  }

  async create(dto: CreateUserDto, currentUser?: AuthUser) {
    const role = dto.role ?? UserRole.CUSTOMER;
    if (role !== UserRole.CUSTOMER && currentUser?.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only an Admin can create Employee or Admin accounts.');
    }

    await this.ensureUnique(dto.username, dto.email);

    const user = this.usersRepo.create({
      username: dto.username,
      email: dto.email.toLowerCase(),
      passwordHash: await bcrypt.hash(dto.password, SALT_ROUNDS),
      role,
    });
    return this.usersRepo.save(user);
  }

  async findAll(query: UserQueryDto) {
    const where: FindOptionsWhere<User> = {};
    if (query.role) where.role = query.role;
    if (query.isActive !== undefined) where.isActive = query.isActive;

    const [data, total] = await this.usersRepo.findAndCount({
      where,
      order: { userId: 'ASC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return paginate(data, total, query);
  }

  async findOne(userId: number, currentUser: AuthUser) {
    if (currentUser.role !== UserRole.ADMIN && currentUser.userId !== userId) {
      throw new ForbiddenException('You can only view your own user account.');
    }
    return this.getOrFail(userId);
  }

  async update(userId: number, dto: UpdateUserDto, currentUser: AuthUser) {
    const isAdmin = currentUser.role === UserRole.ADMIN;
    if (!isAdmin && currentUser.userId !== userId) {
      throw new ForbiddenException('You can only update your own user account.');
    }
    if (!isAdmin && (dto.role !== undefined || dto.isActive !== undefined)) {
      throw new ForbiddenException('Only an Admin can change role or isActive.');
    }

    const user = await this.getOrFail(userId);

    if (dto.email && dto.email.toLowerCase() !== user.email) {
      const taken = await this.usersRepo.findOne({ where: { email: dto.email.toLowerCase() } });
      if (taken) throw new ConflictException(`The email ${dto.email} belongs to another user.`);
      user.email = dto.email.toLowerCase();
    }
    if (dto.role !== undefined) user.role = dto.role;
    if (dto.isActive !== undefined) user.isActive = dto.isActive;

    return this.usersRepo.save(user);
  }

  async deactivate(userId: number, currentUser: AuthUser) {
    if (currentUser.userId === userId) {
      throw new ConflictException('You cannot deactivate your own admin account.');
    }
    const user = await this.getOrFail(userId);
    user.isActive = false;
    await this.usersRepo.save(user);
  }

  async getOrFail(userId: number) {
    const user = await this.usersRepo.findOne({ where: { userId } });
    if (!user) throw new NotFoundException(`No user exists with ID ${userId}.`);
    return user;
  }

  private async ensureUnique(username: string, email: string) {
    const existing = await this.usersRepo.findOne({
      where: [{ username }, { email: email.toLowerCase() }],
    });
    if (!existing) return;
    if (existing.username === username) {
      throw new ConflictException(`The username ${username} is already in use.`);
    }
    throw new ConflictException(`The email ${email} is already in use.`);
  }
}
