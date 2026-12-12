import { hasBlockingShipment } from '../services/shipment-state.service';
import { startSession } from '../config/database';
import { createHash } from 'node:crypto';
import { checkoutSchema } from '../validators/checkout.schema';
import { changeInventory } from '../services/inventory.service';
import {
  getShipping,
  DEFAULT_COMMERCE_SETTINGS,
  ORDER_TRANSITIONS,
  type OrderItem,
} from '@repo/types';
import { Request, Response, NextFunction } from 'express';
import { Order } from '../models/order.model';
import { Product } from '../models/product.model';
import { ProductVariant } from '../models/variant.model';
import { Store } from '../models/store.model';
import { AppError } from '../middleware/error-handler';
import { AuthRequest } from '../middleware/auth';
import { generateOrderNumber } from '@repo/utils';
import { mailService } from '../services/mail.service';

const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
] as const;

const cleanOptionalText = (value: unknown, maxLength: number) => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : undefined;
};

const userOwnsStore = async (userId: string, storeId: string) => {
  const store = await Store.findOne({ _id: storeId, owner: userId }).select('_id').lean();
  return Boolean(store);
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getAllOrders = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { page = 1, limit = 20, storeId, scope, status } = req.query;
    const safePage = Math.max(1, Math.floor(Number(page) || 1));
    const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit) || 20)));
    const query: any = {};

    if (typeof storeId === 'string' && storeId) query.storeId = storeId;
    if (typeof status === 'string' && ORDER_STATUSES.includes(status as any)) query.status = status;

    const buyerOnly = scope === 'customer' || req.user?.role === 'customer';

    if (req.user && buyerOnly) {
      query.$or = [
        { 'customer.userId': req.user.id },
        { 'customer.email': req.user.email.toLowerCase() },
      ];
    } else if (req.user && ['admin', 'store_owner'].includes(req.user.role)) {
      const stores = await Store.find({ owner: req.user.id }).select('_id').lean();
      const ids = stores.map((store) => String(store._id));
      if (storeId && !ids.includes(String(storeId)))
        throw new AppError('Not authorized to view this store', 403);
      query.storeId = storeId ? String(storeId) : { $in: ids };
    }

    const [orders, total] = await Promise.all([
      Order.find(query)
        .limit(safeLimit)
        .skip((safePage - 1) * safeLimit)
        .sort({ createdAt: -1 }),
      Order.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        data: orders,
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

export const getOrderById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    if (typeof req.query.storeId === 'string' && req.query.storeId && order.storeId !== req.query.storeId) {
      throw new AppError('Order not found', 404);
    }

    const isBuyer = Boolean(
      req.user &&
        (order.customer?.userId === req.user.id ||
          order.customer?.email?.toLowerCase() === req.user.email.toLowerCase())
    );
    const isStoreOwner = Boolean(
      req.user &&
        ['admin', 'store_owner'].includes(req.user.role) &&
        (await userOwnsStore(req.user.id, order.storeId))
    );

    if (!isBuyer && !isStoreOwner) {
      throw new AppError('Not authorized to view this order', 403);
    }

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

export const trackOrder = getOrderById;

export const getOrdersByStore = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { storeId } = req.params;
    const { page = 1, limit = 20, status, paymentStatus, search } = req.query;
    const safePage = Math.max(1, Math.floor(Number(page) || 1));
    const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit) || 20)));

    if (
      ['admin', 'store_owner'].includes(req.user!.role) &&
      !(await userOwnsStore(req.user!.id, storeId))
    ) {
      throw new AppError('Not authorized to view this store', 403);
    }

    const query: any = { storeId };
    if (typeof status === 'string' && ORDER_STATUSES.includes(status as any)) {
      query.status = status;
    }
    if (
      typeof paymentStatus === 'string' &&
      ['pending', 'paid', 'failed', 'refunded'].includes(paymentStatus)
    ) {
      query.paymentStatus = paymentStatus;
    }
    const term = typeof search === 'string' ? search.trim().slice(0, 80) : '';
    if (term) {
      const pattern = { $regex: escapeRegex(term), $options: 'i' };
      query.$or = [
        { orderNumber: pattern },
        { 'customer.name': pattern },
        { 'customer.email': pattern },
        { 'customer.phone': pattern },
        { razorpayOrderId: pattern },
      ];
    }

    const [orders, total] = await Promise.all([
      Order.find(query)
        .limit(safeLimit)
        .skip((safePage - 1) * safeLimit)
        .sort({ createdAt: -1 }),
      Order.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        data: orders,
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

export const createOrder = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success)
      throw new AppError(parsed.error.issues[0]?.message || 'Invalid checkout data', 400);
    const {
      storeId,
      items,
      customer,
      shippingAddress,
      billingAddress,
      paymentMethod,
      checkoutKey,
    } = parsed.data;
    if (customer.email !== req.user!.email.toLowerCase())
      throw new AppError('Verify the email used for this order.', 403);
    const fingerprint = createHash('sha256').update(JSON.stringify(parsed.data)).digest('hex');
    const previous = await Order.findOne({ checkoutKey }).select('+checkoutFingerprint');
    if (previous) {
      if (previous.customer.userId !== req.user!.id || previous.checkoutFingerprint !== fingerprint)
        throw new AppError('Checkout changed. Please start a new checkout.', 409);
      return res.json({ success: true, data: previous });
    }
    const store = await Store.findOne({
      _id: storeId,
      isActive: true,
      platformSuspended: false,
    }).lean();
    if (!store) throw new AppError('Store not found or inactive', 404);
    const settings = { ...DEFAULT_COMMERCE_SETTINGS, ...store.commerce };
    if (paymentMethod === 'razorpay' && settings.onlinePaymentsEnabled === false)
      throw new AppError('Online payments are unavailable for this store.', 400);
    if (paymentMethod === 'cod' && !settings.codEnabled)
      throw new AppError('Cash on delivery is unavailable for this store.', 400);
    const session = await startSession();
    let order: InstanceType<typeof Order> | undefined;
    try {
      await session.withTransaction(async () => {
        const orderItems: (OrderItem & { selectedAttributes?: Record<string, string> })[] = [];
        const quantities = new Map<string, number>();
        let subtotalPaise = 0;
        for (const item of items) {
          const key = `${item.productId}:${item.variantId || ''}`;
          const quantity = (quantities.get(key) || 0) + item.quantity;
          if (quantity > 20) throw new AppError('Maximum quantity is 20 per product option.', 400);
          quantities.set(key, quantity);
          const product = await Product.findOne({
            _id: item.productId,
            storeId,
            isActive: true,
          }).session(session);
          if (!product) throw new AppError('A product is no longer available.', 404);
          if (product.hasVariants !== Boolean(item.variantId))
            throw new AppError('Choose a valid product option.', 400);
          const variant = item.variantId
            ? await ProductVariant.findOne({
                _id: item.variantId,
                productId: item.productId,
                isActive: true,
              }).session(session)
            : null;
          if (item.variantId && !variant) throw new AppError('Product option is unavailable.', 400);
          if ((variant?.stock ?? product.stock) < quantity)
            throw new AppError(`Insufficient inventory for ${product.name}`, 409);
          const paise = Math.round((variant?.price ?? product.sellingPrice) * 100);
          if (!Number.isSafeInteger(paise) || paise < 100)
            throw new AppError('Product price is unavailable. Contact support.', 400);
          subtotalPaise += paise * item.quantity;
          orderItems.push({
            productId: String(product._id),
            variantId: item.variantId,
            name: variant ? `${product.name} (${variant.name})` : product.name,
            sku: variant?.sku || product.sku,
            quantity: item.quantity,
            price: paise / 100,
            total: (paise * item.quantity) / 100,
            image: variant?.images?.[variant.featuredImageIndex || 0] || product.featuredImage,
            selectedAttributes: variant
              ? Object.fromEntries(
                  Object.entries(
                    variant.attributes instanceof Map
                      ? Object.fromEntries(variant.attributes)
                      : variant.attributes
                  )
                )
              : undefined,
          });
        }
        const subtotal = subtotalPaise / 100;
        const shipping = getShipping(subtotal, settings);
        const initialStatus = paymentMethod === 'cod' ? 'confirmed' : 'pending';
        const convertAddress = (address: typeof shippingAddress) => ({
          ...address,
          address1: address.addressLine1,
          address2: address.addressLine2,
          postalCode: address.pincode,
          phone: customer.phone,
        });
        if (paymentMethod === 'cod') await changeInventory(orderItems, storeId, -1, session);
        [order] = await Order.create(
          [
            {
              storeId,
              checkoutKey,
              checkoutFingerprint: fingerprint,
              orderNumber: generateOrderNumber(),
              customer: {
                userId: req.user!.id,
                email: req.user!.email,
                name: `${customer.firstName} ${customer.lastName}`.trim(),
                phone: customer.phone,
              },
              items: orderItems,
              subtotal,
              shipping,
              total: (subtotalPaise + Math.round(shipping * 100)) / 100,
              status: initialStatus,
              paymentStatus: 'pending',
              paymentMethod,
              inventoryStatus: paymentMethod === 'cod' ? 'committed' : 'uncommitted',
              shippingAddress: convertAddress(shippingAddress),
              billingAddress: convertAddress(billingAddress),
              statusHistory: [
                {
                  status: initialStatus,
                  at: new Date(),
                  note:
                    paymentMethod === 'cod'
                      ? 'Order confirmed. Pay on delivery.'
                      : 'Awaiting online payment.',
                },
              ],
            },
          ],
          { session }
        );
      });
    } catch (error: any) {
      if (error.code === 11000) {
        const existing = await Order.findOne({
          checkoutKey,
          'customer.userId': req.user!.id,
        }).select('+checkoutFingerprint');
        if (existing?.checkoutFingerprint === fingerprint)
          return res.json({ success: true, data: existing });
      }
      throw error;
    } finally {
      await session.endSession();
    }
    if (order?.paymentMethod === 'cod') {
      try {
        await mailService.sendOrderConfirmation(order.customer.email, order);
      } catch {
        console.error('Order confirmation email failed', { orderId: String(order._id) });
      }
    }
    res.status(201).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { status, fulfillment: fulfillmentInput, note } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    if (
      ['admin', 'store_owner'].includes(req.user!.role) &&
      !(await userOwnsStore(req.user!.id, order.storeId))
    ) {
      throw new AppError('Not authorized to update this order', 403);
    }

    if (!ORDER_STATUSES.includes(status)) {
      throw new AppError('A valid order status is required', 400);
    }

    const previousStatus = order.status;
    if (status !== previousStatus && !ORDER_TRANSITIONS[previousStatus].includes(status))
      throw new AppError(
        'This order status transition is not allowed. Use the payment refund action for refunds.',
        409
      );
    if (
      ['confirmed', 'processing', 'shipped', 'delivered'].includes(status) &&
      (order.inventoryStatus === 'review' ||
        (order.paymentMethod !== 'cod' && order.paymentStatus !== 'paid'))
    )
      throw new AppError('Confirm payment and reconcile stock before fulfillment.', 409);
    if (
      status === 'shipped' &&
      !(fulfillmentInput?.carrier || order.fulfillment?.carrier || '')?.trim()
    )
      throw new AppError('Enter the shipping carrier before dispatch.', 400);
    if (
      status === 'shipped' &&
      !(fulfillmentInput?.trackingNumber || order.fulfillment?.trackingNumber || '')?.trim()
    )
      throw new AppError('Enter a tracking number before dispatch.', 400);
    const historyNote = cleanOptionalText(note, 500);
    const fulfillment =
      fulfillmentInput && typeof fulfillmentInput === 'object'
        ? {
            carrier: cleanOptionalText(fulfillmentInput.carrier, 120),
            trackingNumber: cleanOptionalText(fulfillmentInput.trackingNumber, 160),
            trackingUrl: cleanOptionalText(fulfillmentInput.trackingUrl, 500),
            estimatedDelivery: fulfillmentInput.estimatedDelivery
              ? new Date(fulfillmentInput.estimatedDelivery)
              : undefined,
          }
        : undefined;

    if (fulfillment?.estimatedDelivery && Number.isNaN(fulfillment.estimatedDelivery.getTime())) {
      throw new AppError('Estimated delivery must be a valid date', 400);
    }

    if (fulfillment?.trackingUrl && !/^https:\/\//i.test(fulfillment.trackingUrl))
      throw new AppError('Tracking URL must use HTTPS.', 400);
    order.status = status;
    if (fulfillment) {
      const currentFulfillment = order.fulfillment || {};
      order.fulfillment = {
        ...currentFulfillment,
        ...Object.fromEntries(
          Object.entries(fulfillment).filter(([, value]) => value !== undefined)
        ),
      };
    }

    if (status === 'shipped' && !order.fulfillment?.shippedAt) {
      order.fulfillment = { ...(order.fulfillment || {}), shippedAt: new Date() };
    }

    if (status === 'delivered' && !order.fulfillment?.deliveredAt) {
      order.fulfillment = { ...(order.fulfillment || {}), deliveredAt: new Date() };
    }

    if (previousStatus !== status || historyNote) {
      order.statusHistory = [
        ...(order.statusHistory || []),
        { status, at: new Date(), note: historyNote },
      ];
    }

    const session = await startSession();
    try {
      await session.withTransaction(async () => {
        const current = await Order.findOne({
          _id: order._id,
          status: previousStatus,
          updatedAt: order.updatedAt,
        }).session(session);
        if (!current) throw new AppError('Order changed. Refresh before saving.', 409);
        if (status === 'cancelled' && (await hasBlockingShipment(current._id, session)))
          throw new AppError(
            'Cancel and reconcile the Shiprocket shipment before cancelling this order.',
            409
          );
        if (status === 'cancelled' && current.inventoryStatus === 'committed') {
          await changeInventory(current.items, current.storeId, 1, session);
          order.inventoryStatus = 'released';
        } else if (status === 'cancelled' && current.inventoryStatus === 'review') {
          order.inventoryStatus = 'released';
        }
        if (status === 'delivered' && order.paymentMethod === 'cod') order.paymentStatus = 'paid';
        const saved = await Order.findOneAndUpdate(
          { _id: order._id },
          {
            $set: {
              status: order.status,
              paymentStatus: order.paymentStatus,
              inventoryStatus: order.inventoryStatus,
              fulfillment: order.fulfillment,
              statusHistory: order.statusHistory,
            },
          },
          { session, new: true, runValidators: true }
        );
        if (saved) Object.assign(order, saved);
      });
    } finally {
      await session.endSession();
    }

    if (previousStatus !== status || historyNote) {
      try {
        await mailService.sendOrderStatusUpdate(order.customer.email, order, previousStatus);
      } catch (error) {
        console.error('Error sending order status update email:', error);
      }
    }

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

export const reconcileOrderInventory = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      throw new AppError('Order not found', 404);
    }

    if (!(await userOwnsStore(req.user!.id, order.storeId))) {
      throw new AppError('Not authorized to reconcile this order', 403);
    }

    if (order.inventoryStatus !== 'review') {
      throw new AppError('This order does not need inventory reconciliation.', 409);
    }

    if (order.paymentStatus !== 'paid' || ['cancelled', 'refunded'].includes(order.status)) {
      throw new AppError('Only active paid orders can be reconciled for fulfillment.', 409);
    }

    const session = await startSession();
    let updated: InstanceType<typeof Order> | null = null;
    try {
      await session.withTransaction(async () => {
        const current = await Order.findOne({
          _id: order._id,
          inventoryStatus: 'review',
          paymentStatus: 'paid',
        }).session(session);
        if (!current) throw new AppError('Order changed. Refresh before retrying.', 409);
        await changeInventory(current.items, current.storeId, -1, session);
        const nextStatus = current.status === 'pending' ? 'confirmed' : current.status;
        updated = await Order.findOneAndUpdate(
          { _id: current._id },
          {
            $set: {
              inventoryStatus: 'committed',
              status: nextStatus,
            },
            $push: {
              statusHistory: {
                status: nextStatus,
                at: new Date(),
                note: 'Inventory reconciled and stock reserved for fulfillment.',
              },
            },
          },
          { session, new: true }
        );
      });
    } finally {
      await session.endSession();
    }

    res.json({ success: true, data: updated || order });
  } catch (error) {
    next(error);
  }
};
