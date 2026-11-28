CREATE DATABASE IF NOT EXISTS banking_finance_db;
USE banking_finance_db;

CREATE TABLE users (
  UserID INT NOT NULL AUTO_INCREMENT,
  Username VARCHAR(50) NOT NULL,
  Email VARCHAR(100) NOT NULL,
  PasswordHash VARCHAR(255) NOT NULL,
  Role VARCHAR(20) NOT NULL,
  IsActive BOOLEAN NOT NULL DEFAULT TRUE,
  CreatedAt DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (UserID),
  CONSTRAINT UQ_users_username UNIQUE (Username),
  CONSTRAINT UQ_users_email UNIQUE (Email),
  CONSTRAINT CHK_users_role CHECK (Role IN ('Customer', 'Employee', 'Admin'))
) ENGINE=InnoDB;

CREATE TABLE customers (
  CustomerID INT NOT NULL AUTO_INCREMENT,
  UserID INT NOT NULL,
  FirstName VARCHAR(50) NOT NULL,
  LastName VARCHAR(50) NOT NULL,
  PhoneNumber VARCHAR(20) NOT NULL,
  Address VARCHAR(255) NOT NULL,
  DateOfBirth DATE NOT NULL,
  CreatedAt DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (CustomerID),
  CONSTRAINT UQ_customers_user UNIQUE (UserID),
  CONSTRAINT FK_customers_user FOREIGN KEY (UserID) REFERENCES users (UserID) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE accounts (
  AccountID INT NOT NULL AUTO_INCREMENT,
  AccountNumber VARCHAR(20) NOT NULL,
  AccountType VARCHAR(20) NOT NULL,
  Balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  Status VARCHAR(20) NOT NULL DEFAULT 'active',
  CreatedAt DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (AccountID),
  CONSTRAINT UQ_accounts_number UNIQUE (AccountNumber),
  CONSTRAINT CHK_accounts_balance CHECK (Balance >= 0),
  CONSTRAINT CHK_accounts_type CHECK (AccountType IN ('Savings', 'Checking')),
  CONSTRAINT CHK_accounts_status CHECK (Status IN ('active', 'frozen', 'closed'))
) ENGINE=InnoDB;

CREATE TABLE customer_accounts (
  CustomerID INT NOT NULL,
  AccountID INT NOT NULL,
  AccessRole VARCHAR(20) NOT NULL,
  PRIMARY KEY (CustomerID, AccountID),
  CONSTRAINT FK_customer_accounts_customer FOREIGN KEY (CustomerID) REFERENCES customers (CustomerID) ON DELETE CASCADE,
  CONSTRAINT FK_customer_accounts_account FOREIGN KEY (AccountID) REFERENCES accounts (AccountID) ON DELETE CASCADE,
  CONSTRAINT CHK_customer_accounts_role CHECK (AccessRole IN ('Owner', 'Joint Owner', 'Viewer'))
) ENGINE=InnoDB;

CREATE TABLE transactions (
  TransactionID INT NOT NULL AUTO_INCREMENT,
  SourceAccountID INT NULL,
  DestinationAccountID INT NULL,
  TransactionType VARCHAR(20) NOT NULL,
  Amount DECIMAL(15,2) NOT NULL,
  Description VARCHAR(255) NULL,
  Status VARCHAR(20) NOT NULL DEFAULT 'pending',
  ReferenceNumber VARCHAR(50) NOT NULL,
  CreatedAt DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (TransactionID),
  CONSTRAINT UQ_transactions_reference UNIQUE (ReferenceNumber),
  CONSTRAINT FK_transactions_source FOREIGN KEY (SourceAccountID) REFERENCES accounts (AccountID) ON DELETE RESTRICT,
  CONSTRAINT FK_transactions_destination FOREIGN KEY (DestinationAccountID) REFERENCES accounts (AccountID) ON DELETE RESTRICT,
  CONSTRAINT CHK_transactions_amount CHECK (Amount > 0),
  CONSTRAINT CHK_transactions_type CHECK (TransactionType IN ('deposit', 'withdrawal', 'transfer')),
  CONSTRAINT CHK_transactions_status CHECK (Status IN ('pending', 'completed', 'failed'))
) ENGINE=InnoDB;

CREATE TABLE notifications (
  NotificationID INT NOT NULL AUTO_INCREMENT,
  CustomerID INT NOT NULL,
  TransactionID INT NULL,
  NotificationType VARCHAR(20) NOT NULL,
  Message VARCHAR(500) NOT NULL,
  IsRead BOOLEAN NOT NULL DEFAULT FALSE,
  CreatedAt DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (NotificationID),
  CONSTRAINT FK_notifications_customer FOREIGN KEY (CustomerID) REFERENCES customers (CustomerID) ON DELETE CASCADE,
  CONSTRAINT FK_notifications_transaction FOREIGN KEY (TransactionID) REFERENCES transactions (TransactionID) ON DELETE SET NULL,
  CONSTRAINT CHK_notifications_type CHECK (NotificationType IN ('Transaction Alert', 'Account Alert', 'System Message'))
) ENGINE=InnoDB;
