export enum UserRole {
  CUSTOMER = 'Customer',
  EMPLOYEE = 'Employee',
  ADMIN = 'Admin',
}

export enum AccountType {
  SAVINGS = 'Savings',
  CHECKING = 'Checking',
}

export enum AccountStatus {
  ACTIVE = 'active',
  FROZEN = 'frozen',
  CLOSED = 'closed',
}

export enum TransactionType {
  DEPOSIT = 'deposit',
  WITHDRAWAL = 'withdrawal',
  TRANSFER = 'transfer',
}

export enum TransactionStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum NotificationType {
  TRANSACTION_ALERT = 'Transaction Alert',
  ACCOUNT_ALERT = 'Account Alert',
  SYSTEM_MESSAGE = 'System Message',
}

export enum AccessRole {
  OWNER = 'Owner',
  JOINT_OWNER = 'Joint Owner',
  VIEWER = 'Viewer',
}
