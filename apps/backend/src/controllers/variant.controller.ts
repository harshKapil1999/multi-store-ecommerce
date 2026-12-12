import { Request, Response, NextFunction } from 'express';
import { ProductVariant } from '../models/variant.model';
import { Product } from '../models/product.model';
import { Store } from '../models/store.model';
import { AppError } from '../middleware/error-handler';
import { AuthRequest } from '../middleware/auth';

async function assertCanManageProductVariants(req: AuthRequest, product: any) {
  const store = await Store.findOne({ _id: product.storeId, owner: req.user?.id })
    .select('_id')
    .lean();
  if (!store) {
    throw new AppError('Not authorized to manage variants for this product', 403);
  }
}

export const getVariantsByProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { productId } = req.params;

    const product = await Product.findById(productId);
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    const store = await Store.findById(product.storeId)
      .select('_id owner isActive platformSuspended')
      .lean();
    if (!store) {
      throw new AppError('Product not found', 404);
    }

    const user = (req as AuthRequest).user;
    const canManage = Boolean(user && String(store.owner) === user.id);
    if (!canManage && (!store.isActive || store.platformSuspended || !product.isActive)) {
      throw new AppError('Product not found', 404);
    }

    const variants = await ProductVariant.find({
      productId,
      ...(!canManage ? { isActive: true } : {}),
    });

    res.json({ success: true, data: variants });
  } catch (error) {
    next(error);
  }
};

export const getVariantById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const variant = await ProductVariant.findById(req.params.id);

    if (!variant) {
      throw new AppError('Variant not found', 404);
    }

    const product = await Product.findById(variant.productId);
    if (!product) {
      throw new AppError('Variant not found', 404);
    }

    const store = await Store.findById(product.storeId)
      .select('_id owner isActive platformSuspended')
      .lean();
    const user = (req as AuthRequest).user;
    const canManage = Boolean(user && store && String(store.owner) === user.id);
    if (
      !canManage &&
      (!variant.isActive || !product.isActive || !store?.isActive || store.platformSuspended)
    ) {
      throw new AppError('Variant not found', 404);
    }
    res.json({ success: true, data: variant });
  } catch (error) {
    next(error);
  }
};

export const createVariant = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { productId } = req.params;
    const {
      name,
      sku,
      price,
      compareAtPrice,
      stock,
      attributes,
      images,
      featuredImageIndex,
      isActive,
    } = req.body;

    // Verify product exists
    const product = await Product.findById(productId);
    if (!product) {
      throw new AppError('Product not found', 404);
    }
    await assertCanManageProductVariants(req, product);

    // Check if product has variants enabled
    if (!product.hasVariants) {
      throw new AppError('Product does not support variants', 400);
    }

    // Check if SKU already exists within this store
    const existingSku = await ProductVariant.findOne({ storeId: product.storeId, sku });
    if (existingSku) {
      throw new AppError('SKU already exists in this store', 409);
    }

    const variant = await ProductVariant.create({
      productId,
      storeId: product.storeId,
      name,
      sku,
      price,
      compareAtPrice,
      stock,
      attributes,
      images: images || [],
      featuredImageIndex: featuredImageIndex || 0,
      isActive: isActive !== undefined ? isActive : true,
    });

    res.status(201).json({ success: true, data: variant });
  } catch (error) {
    next(error);
  }
};

export const updateVariant = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const {
      name,
      sku,
      price,
      compareAtPrice,
      stock,
      attributes,
      images,
      featuredImageIndex,
      isActive,
    } = req.body;

    const variant = await ProductVariant.findById(req.params.id);
    if (!variant) {
      throw new AppError('Variant not found', 404);
    }

    const product = await Product.findById(variant.productId);
    if (!product) {
      throw new AppError('Product not found for this variant', 404);
    }
    await assertCanManageProductVariants(req, product);

    // Check if new SKU conflicts with existing in this store
    if (sku && sku !== variant.sku) {
      const existingSku = await ProductVariant.findOne({ storeId: product.storeId, sku });
      if (existingSku) {
        throw new AppError('SKU already exists in this store', 409);
      }
    }

    if (name !== undefined) variant.name = name;
    if (sku !== undefined) variant.sku = sku;
    if (price !== undefined) variant.price = price;
    if (compareAtPrice !== undefined) variant.compareAtPrice = compareAtPrice;
    if (stock !== undefined) variant.stock = stock;
    if (attributes !== undefined) variant.attributes = attributes;
    if (images !== undefined) variant.images = images;
    if (featuredImageIndex !== undefined) variant.featuredImageIndex = featuredImageIndex;
    if (isActive !== undefined) variant.isActive = isActive;

    await variant.save();

    res.json({ success: true, data: variant });
  } catch (error) {
    next(error);
  }
};

export const deleteVariant = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const variant = await ProductVariant.findById(req.params.id);
    if (!variant) {
      throw new AppError('Variant not found', 404);
    }

    const product = await Product.findById(variant.productId);
    if (!product) {
      throw new AppError('Product not found for this variant', 404);
    }
    await assertCanManageProductVariants(req, product);

    await variant.deleteOne();

    res.json({ success: true, message: 'Variant deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const updateVariantStock = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { stock } = req.body;

    if (!Number.isSafeInteger(stock) || stock < 0) {
      throw new AppError('Invalid stock value', 400);
    }

    const variant = await ProductVariant.findById(req.params.id);
    if (!variant) {
      throw new AppError('Variant not found', 404);
    }

    const product = await Product.findById(variant.productId);
    if (!product) {
      throw new AppError('Product not found for this variant', 404);
    }
    await assertCanManageProductVariants(req, product);

    variant.stock = stock;
    await variant.save();

    res.json({ success: true, data: variant });
  } catch (error) {
    next(error);
  }
};

export const bulkCreateVariants = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { productId } = req.params;
    const { variants } = req.body;

    if (!Array.isArray(variants) || variants.length === 0 || variants.length > 100) {
      throw new AppError('Variants array is required', 400);
    }

    // Verify product exists
    const product = await Product.findById(productId);
    if (!product) {
      throw new AppError('Product not found', 404);
    }
    await assertCanManageProductVariants(req, product);

    if (!product.hasVariants) {
      throw new AppError('Product does not support variants', 400);
    }

    // Check for duplicate SKUs
    const skus = variants.map((v: any) => v.sku);
    if (new Set(skus).size !== skus.length) {
      throw new AppError('Duplicate SKUs are not allowed in the same request', 400);
    }

    const existingSkus = await ProductVariant.find({
      storeId: product.storeId,
      sku: { $in: skus },
    });
    if (existingSkus.length > 0) {
      throw new AppError('One or more SKUs already exist in this store', 409);
    }

    const createdVariants = await ProductVariant.insertMany(
      variants.map((v: any) => ({
        ...v,
        productId,
        storeId: product.storeId,
        images: v.images || [],
        featuredImageIndex: v.featuredImageIndex || 0,
        compareAtPrice: v.compareAtPrice,
      }))
    );

    res.status(201).json({ success: true, data: createdVariants });
  } catch (error) {
    next(error);
  }
};
