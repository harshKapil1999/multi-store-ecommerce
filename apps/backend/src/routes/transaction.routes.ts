import { Router } from 'express';
import * as transactionController from '../controllers/transaction.controller';
import { authenticate, authorize } from '../middleware/auth';

const router: Router = Router();

// All routes protected
router.use(authenticate);

router.get('/', authorize('admin', 'store_owner'), transactionController.getAllTransactions);
router.get(
  '/store/:storeId',
  authorize('admin', 'store_owner'),
  transactionController.getTransactionsByStore
);
router.get('/order/:orderId', authorize('admin', 'store_owner'), transactionController.getTransactionByOrderId);
router.get('/:id', authorize('admin', 'store_owner'), transactionController.getTransactionById);

export default router;
