import { Request, Response, NextFunction } from 'express';
import { Transaction } from '../models/transaction.model';
import { Store } from '../models/store.model';
import { AppError } from '../middleware/error-handler';
import { AuthRequest } from '../middleware/auth';

const getAccessibleStoreIds = async (req: AuthRequest) => {
  const stores = await Store.find({ owner: req.user!.id }).select('_id').lean();
  return stores.map((store) => String(store._id));
};

const TRANSACTION_STATUSES = new Set(['created', 'authorized', 'captured', 'failed', 'refunded']);
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getAllTransactions = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { page = 1, limit = 20, status, storeId, search } = req.query;
    const safePage = Math.max(1, Math.floor(Number(page) || 1));
    const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit) || 20)));
    const query: any = {};

    if (typeof status === 'string' && TRANSACTION_STATUSES.has(status)) query.status = status;
    if (typeof storeId === 'string' && storeId) query.storeId = storeId;

    const accessibleStoreIds = await getAccessibleStoreIds(req);
    if (accessibleStoreIds) {
      if (storeId && !accessibleStoreIds.includes(String(storeId))) {
        throw new AppError('Not authorized to view this store', 403);
      }

      query.storeId = storeId ? String(storeId) : { $in: accessibleStoreIds };
    }

    const term = typeof search === 'string' ? search.trim().slice(0, 80) : '';
    if (term) {
      const pattern = { $regex: escapeRegex(term), $options: 'i' };
      query.$or = [
        { razorpayPaymentId: pattern },
        { razorpayOrderId: pattern },
        { orderId: pattern },
        { email: pattern },
      ];
    }

    const [transactions, total] = await Promise.all([
      Transaction.find(query)
        .limit(safeLimit)
        .skip((safePage - 1) * safeLimit)
        .sort({ createdAt: -1 }),
      Transaction.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        data: transactions,
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getTransactionById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      throw new AppError('Transaction not found', 404);
    }

    const accessibleStoreIds = await getAccessibleStoreIds(req);
    if (accessibleStoreIds && !accessibleStoreIds.includes(transaction.storeId)) {
      throw new AppError('Not authorized to view this transaction', 403);
    }

    res.json({ success: true, data: transaction });
  } catch (error) {
    next(error);
  }
};

export const getTransactionsByStore = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { storeId } = req.params;
    const { page = 1, limit = 20, status, search } = req.query;
    const safePage = Math.max(1, Math.floor(Number(page) || 1));
    const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit) || 20)));

    {
      const accessibleStoreIds = await getAccessibleStoreIds(req);
      if (!accessibleStoreIds?.includes(storeId)) {
        throw new AppError('Not authorized to view this store', 403);
      }
    }

    const query: any = { storeId };
    if (typeof status === 'string' && TRANSACTION_STATUSES.has(status)) query.status = status;

    const term = typeof search === 'string' ? search.trim().slice(0, 80) : '';
    if (term) {
      const pattern = { $regex: escapeRegex(term), $options: 'i' };
      query.$or = [
        { razorpayPaymentId: pattern },
        { razorpayOrderId: pattern },
        { orderId: pattern },
        { email: pattern },
      ];
    }

    const [transactions, total] = await Promise.all([
      Transaction.find(query)
        .limit(safeLimit)
        .skip((safePage - 1) * safeLimit)
        .sort({ createdAt: -1 }),
      Transaction.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        data: transactions,
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getTransactionByOrderId = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { orderId } = req.params;

    const transaction = await Transaction.findOne({ orderId });

    if (!transaction) {
      throw new AppError('Transaction not found', 404);
    }

    const accessibleStoreIds = await getAccessibleStoreIds(req);
    if (accessibleStoreIds && !accessibleStoreIds.includes(transaction.storeId)) {
      throw new AppError('Not authorized to view this transaction', 403);
    }

    res.json({ success: true, data: transaction });
  } catch (error) {
    next(error);
  }
};
