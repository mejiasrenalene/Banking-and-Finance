import { SelectQueryBuilder } from 'typeorm';
import { TransactionQueryDto } from './dto/transaction-query.dto';
import { Transaction } from './transaction.entity';

export function applyTransactionFilters(qb: SelectQueryBuilder<Transaction>, query: TransactionQueryDto) {
  if (query.transactionType) {
    qb.andWhere('t.transactionType = :transactionType', { transactionType: query.transactionType });
  }
  if (query.status) {
    qb.andWhere('t.status = :status', { status: query.status });
  }
  if (query.referenceNumber) {
    qb.andWhere('t.referenceNumber = :referenceNumber', { referenceNumber: query.referenceNumber });
  }
  if (query.from) {
    qb.andWhere('t.createdAt >= :from', { from: `${query.from.slice(0, 10)} 00:00:00` });
  }
  if (query.to) {
    qb.andWhere('t.createdAt <= :to', { to: `${query.to.slice(0, 10)} 23:59:59` });
  }
  return qb
    .orderBy('t.createdAt', 'DESC')
    .addOrderBy('t.transactionId', 'DESC')
    .skip((query.page - 1) * query.limit)
    .take(query.limit);
}
