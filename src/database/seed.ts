import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AppModule } from '../app.module';
import { AccountsService } from '../accounts/accounts.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { AccessRole, AccountType, NotificationType, TransactionType, UserRole } from '../common/enums';
import { CustomersService } from '../customers/customers.service';
import { NotificationsService } from '../notifications/notifications.service';
import { TransactionsService } from '../transactions/transactions.service';
import { UsersService } from '../users/users.service';

const TABLES = ['notifications', 'transactions', 'customer_accounts', 'accounts', 'customers', 'users'];
const CUSTOMER_PASSWORD = 'MyS3cure@Pass';
const EMPLOYEE_PASSWORD = 'Employee@123';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });

  const dataSource = app.get(DataSource);
  const users = app.get(UsersService);
  const customers = app.get(CustomersService);
  const accounts = app.get(AccountsService);
  const transactions = app.get(TransactionsService, { strict: false });
  const notifications = app.get(NotificationsService);

  const runner = dataSource.createQueryRunner();
  await runner.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const table of TABLES) await runner.query(`TRUNCATE TABLE \`${table}\``);
  await runner.query('SET FOREIGN_KEY_CHECKS = 1');
  await runner.release();

  await users.onApplicationBootstrap();
  const adminUser = (await users.findByUsernameOrEmail('admin01')) ?? (await users.getOrFail(1));
  const admin: AuthUser = { userId: adminUser.userId, username: adminUser.username, role: UserRole.ADMIN };

  const employeeUser = await users.create(
    { username: 'maria.keller', email: 'maria.keller@bank.com', password: EMPLOYEE_PASSWORD, role: UserRole.EMPLOYEE },
    admin,
  );
  await users.create(
    { username: 'jose.rizal', email: 'jose.rizal@bank.com', password: EMPLOYEE_PASSWORD, role: UserRole.EMPLOYEE },
    admin,
  );
  const employee: AuthUser = { userId: employeeUser.userId, username: employeeUser.username, role: UserRole.EMPLOYEE };

  const people = [
    { username: 'juan.delacruz', email: 'juan.dc@email.com', firstName: 'Juan', lastName: 'Dela Cruz', phoneNumber: '09171234567', address: '45 Rizal Avenue, Quezon City', dateOfBirth: '2000-05-14' },
    { username: 'maria.santos', email: 'maria.santos@email.com', firstName: 'Maria', lastName: 'Santos', phoneNumber: '09981234567', address: '12 Luna Street, Manila', dateOfBirth: '1999-11-02' },
    { username: 'pedro.reyes', email: 'pedro.reyes@email.com', firstName: 'Pedro', lastName: 'Reyes', phoneNumber: '09281234567', address: '8 Mabini Street, Cavite City', dateOfBirth: '1995-03-21' },
    { username: 'ana.garcia', email: 'ana.garcia@email.com', firstName: 'Ana', lastName: 'Garcia', phoneNumber: '09391234567', address: '23 Aguinaldo Highway, Imus, Cavite', dateOfBirth: '2001-08-09' },
  ];

  const profiles = [];
  for (const person of people) {
    const user = await users.create({ username: person.username, email: person.email, password: CUSTOMER_PASSWORD });
    profiles.push(
      await customers.create(
        {
          userId: user.userId,
          firstName: person.firstName,
          lastName: person.lastName,
          phoneNumber: person.phoneNumber,
          address: person.address,
          dateOfBirth: person.dateOfBirth,
        },
        employee,
      ),
    );
  }
  const [juan, maria, pedro, ana] = profiles;

  const juanSavings = await accounts.create({ customerId: juan.customerId, accountType: AccountType.SAVINGS });
  const juanChecking = await accounts.create({ customerId: juan.customerId, accountType: AccountType.CHECKING });
  const mariaSavings = await accounts.create({ customerId: maria.customerId, accountType: AccountType.SAVINGS });
  const pedroSavings = await accounts.create({ customerId: pedro.customerId, accountType: AccountType.SAVINGS });
  const anaChecking = await accounts.create({ customerId: ana.customerId, accountType: AccountType.CHECKING });

  await accounts.linkCustomer(juanSavings.accountId, { customerId: maria.customerId, accessRole: AccessRole.JOINT_OWNER });
  await accounts.linkCustomer(pedroSavings.accountId, { customerId: ana.customerId, accessRole: AccessRole.VIEWER });

  const deposit = (accountId: number, amount: number, description: string) =>
    transactions.create({ transactionType: TransactionType.DEPOSIT, destinationAccountId: accountId, amount, description }, employee);

  await deposit(juanSavings.accountId, 25000, 'Initial deposit');
  await deposit(juanChecking.accountId, 8000, 'Initial deposit');
  await deposit(mariaSavings.accountId, 15000, 'Initial deposit');
  await deposit(pedroSavings.accountId, 50000, 'Initial deposit');
  await deposit(anaChecking.accountId, 12000, 'Initial deposit');

  await transactions.create(
    { transactionType: TransactionType.WITHDRAWAL, sourceAccountId: juanSavings.accountId, amount: 2500, description: 'ATM withdrawal' },
    employee,
  );
  await transactions.create(
    { transactionType: TransactionType.TRANSFER, sourceAccountId: juanSavings.accountId, destinationAccountId: juanChecking.accountId, amount: 5000, description: 'Move to checking' },
    employee,
  );
  await transactions.create(
    { transactionType: TransactionType.TRANSFER, sourceAccountId: pedroSavings.accountId, destinationAccountId: anaChecking.accountId, amount: 3500.75, description: 'Payment for rent' },
    employee,
  );
  await transactions.create(
    { transactionType: TransactionType.WITHDRAWAL, sourceAccountId: mariaSavings.accountId, amount: 1200, description: 'Bills payment' },
    employee,
  );

  for (const profile of profiles) {
    await notifications.create({
      customerId: profile.customerId,
      notificationType: NotificationType.SYSTEM_MESSAGE,
      message: 'Welcome to online banking! Never share your password or OTP with anyone.',
    });
  }

  await app.close();

  console.log('Sample data inserted:');
  console.log('  6 users (1 admin, 2 employees, 4 customers)');
  console.log('  4 customers, 5 accounts, 9 transactions');
  console.log('Login accounts:');
  console.log('  Admin     admin01        / Admin@12345');
  console.log(`  Employee  maria.keller   / ${EMPLOYEE_PASSWORD}`);
  console.log(`  Employee  jose.rizal     / ${EMPLOYEE_PASSWORD}`);
  console.log(`  Customer  juan.delacruz  / ${CUSTOMER_PASSWORD}`);
  console.log(`  Customer  maria.santos   / ${CUSTOMER_PASSWORD}`);
  console.log(`  Customer  pedro.reyes    / ${CUSTOMER_PASSWORD}`);
  console.log(`  Customer  ana.garcia     / ${CUSTOMER_PASSWORD}`);
}

seed().catch((error) => {
  new Logger('Seed').error(error instanceof Error ? error.message : error);
  process.exit(1);
});
