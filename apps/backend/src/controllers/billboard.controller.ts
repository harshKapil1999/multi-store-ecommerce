import { startSession } from '../config/database';
import { bannerPlacementContext, setBannerPlacements } from '../services/banner-placements.service';
import { pruneDeletedResource } from '../services/section-resources.service';
import { Category } from '../models/category.model';
import { canReadDrafts } from '../middleware/store-context';
import { Response, NextFunction } from 'express';
import { Billboard } from '../models/billboard.model';
import { AppError } from '../middleware/error-handler';
import { AuthRequest } from '../middleware/auth';
import {
  CreateBillboardInput,
  UpdateBillboardInput,
} from '../validators/billboard-category-product.schema';

export const listBillboards = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { storeId } = req.params;
    const { page = 1, limit = 20, categoryId } = req.query;

    const filter: any = { storeId, ...(!canReadDrafts(req) ? { isActive: true } : {}) };
    if (categoryId) {
      // If 'null' string is passed, filter for null categoryId (general billboards)
      filter.categoryId = categoryId === 'null' ? null : categoryId;
    }

    const safePage = Math.max(1, Math.floor(Number(page) || 1));
    const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit) || 20)));
    const includePlacements = canReadDrafts(req);

    const [billboards, total, placements] = await Promise.all([
      Billboard.find(filter)
        .sort({ order: 1 })
        .limit(safeLimit)
        .skip((safePage - 1) * safeLimit),
      Billboard.countDocuments(filter),
      includePlacements ? bannerPlacementContext(storeId) : Promise.resolve(undefined),
    ]);

    res.json({
      success: true,
      data: {
        data: billboards.map((banner) => ({
          ...banner.toObject(),
          ...(placements ? { placements: placements(banner._id) } : {}),
        })),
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

export const getBillboardById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { storeId } = req.params;
    const billboard = await Billboard.findOne({
      _id: id,
      storeId,
      ...(!canReadDrafts(req) ? { isActive: true } : {}),
    });

    if (!billboard) {
      throw new AppError('Billboard not found', 404);
    }

    const placements = canReadDrafts(req)
      ? (await bannerPlacementContext(storeId))(billboard._id)
      : undefined;
    res.json({
      success: true,
      data: { ...billboard.toObject(), ...(placements ? { placements } : {}) },
    });
  } catch (error) {
    next(error);
  }
};

export const createBillboard = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { storeId } = req.params;
    const input = req.body as CreateBillboardInput;

    if (input.categoryId && !(await Category.exists({ _id: input.categoryId, storeId })))
      throw new AppError('Category must belong to this store.', 400);
    const session = await startSession();
    let billboard;
    try {
      billboard = await session.withTransaction(async () => {
        const maxOrder = await Billboard.findOne({ storeId }).sort({ order: -1 }).session(session);
        const record = await Billboard.create(
          { ...input, storeId, order: (maxOrder?.order ?? -1) + 1 },
          { session }
        );
        if (input.placements)
          await setBannerPlacements(storeId, record._id, input.placements, session);
        return record;
      });
    } finally {
      await session.endSession();
    }
    res.status(201).json({ success: true, data: billboard });
  } catch (error) {
    next(error);
  }
};

export const updateBillboard = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id, storeId } = req.params;
    const input = req.body as UpdateBillboardInput;

    if (input.categoryId && !(await Category.exists({ _id: input.categoryId, storeId })))
      throw new AppError('Category must belong to this store.', 400);
    const session = await startSession();
    let updated;
    try {
      updated = await session.withTransaction(async () => {
        const current = await Billboard.findOne({ _id: id, storeId }).session(session);
        if (!current) throw new AppError('Billboard not found', 404);
        Object.assign(current, input);
        await current.save({ session });
        if (input.placements) await setBannerPlacements(storeId, id, input.placements, session);
        return current;
      });
    } finally {
      await session.endSession();
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteBillboard = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id, storeId } = req.params;

    const billboard = await Billboard.findOne({ _id: id, storeId }).select('_id').lean();
    if (!billboard) {
      throw new AppError('Billboard not found', 404);
    }

    const session = await startSession();
    try {
      await session.withTransaction(async () => {
        await pruneDeletedResource(storeId, 'billboard', id, session);
        await Billboard.deleteOne({ _id: id, storeId }, { session });
      });
    } finally {
      await session.endSession();
    }

    res.json({ success: true, message: 'Billboard deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const reorderBillboards = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { storeId } = req.params;
    const { billboards } = req.body;

    // Update all billboards in the order specified
    await Promise.all(
      billboards.map((item: { id: string; order: number }) =>
        Billboard.findOneAndUpdate({ _id: item.id, storeId }, { order: item.order }, { new: true })
      )
    );

    const updated = await Billboard.find({ storeId }).sort({ order: 1 });
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};
