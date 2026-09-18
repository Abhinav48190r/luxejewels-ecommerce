import prisma from "../config/database.js";
import { generateUniqueSlug } from "../utils/slug.js";
import { getPagination, getPaginationMeta } from "../utils/pagination.js";
import { cache, cacheKeys } from "../utils/cache.js";

class ProductService {
  // ============================================
  // GET ALL PRODUCTS — optimized + cached
  // ============================================
  async getAllProducts(query) {
    const cacheKey = cacheKeys.productsList(query);

    // Return cached result if available
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const {
      search,
      category,
      collection,
      minPrice,
      maxPrice,
      metalType,
      metalPurity,
      stoneType,
      gender,
      size,
      certification,
      isFeatured,
      isBestSeller,
      isNewArrival,
      isActive = "true",
      sort = "newest",
      page = 1,
      limit = 20,
    } = query;

    const where = {};

    if (isActive === "true") where.isActive = true;
    if (isActive === "false") where.isActive = false;

    // ============================================
    // SEARCH — uses indexed columns
    // ============================================
    if (search) {
      const term = search.trim();
      where.OR = [
        { name: { contains: term, mode: "insensitive" } },
        { brand: { contains: term, mode: "insensitive" } },
        { metalType: { contains: term, mode: "insensitive" } },
        { stoneType: { contains: term, mode: "insensitive" } },
        { shortDescription: { contains: term, mode: "insensitive" } },
        {
          variants: { some: { sku: { contains: term, mode: "insensitive" } } },
        },
      ];
    }

    // Category filter — resolve once
    if (category) {
      const cat = await prisma.category.findUnique({
        where: { slug: category },
        select: { id: true },
      });
      if (cat) where.categoryId = cat.id;
    }

    // Collection filter
    if (collection) {
      where.collections = {
        some: { collection: { slug: collection } },
      };
    }

    // Price range
    if (minPrice || maxPrice) {
      where.basePrice = {};
      if (minPrice) where.basePrice.gte = parseFloat(minPrice);
      if (maxPrice) where.basePrice.lte = parseFloat(maxPrice);
    }

    // Attribute filters (indexed)
    if (metalType) where.metalType = metalType;
    if (metalPurity) where.metalPurity = metalPurity;
    if (stoneType) where.stoneType = stoneType;
    if (gender) where.gender = gender;
    if (certification) where.certification = certification;

    if (size) {
      where.variants = { some: { size, isActive: true } };
    }

    if (isFeatured === "true") where.isFeatured = true;
    if (isBestSeller === "true") where.isBestSeller = true;
    if (isNewArrival === "true") where.isNewArrival = true;

    // Sorting
    const orderBy = this._getOrderBy(sort);

    const { currentPage, currentLimit, skip, take } = getPagination(
      page,
      limit,
    );

    // ============================================
    // SINGLE QUERY with efficient includes
    // Count + fetch in parallel
    // ============================================
    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take,
        select: {
          id: true,
          name: true,
          slug: true,
          shortDescription: true,
          basePrice: true,
          compareAtPrice: true,
          discount: true,
          isFeatured: true,
          isBestSeller: true,
          isNewArrival: true,
          metalType: true,
          metalPurity: true,
          stoneType: true,
          gender: true,
          category: { select: { id: true, name: true, slug: true } },
          images: {
            where: { isPrimary: true },
            take: 1,
            select: { url: true, altText: true },
          },
          variants: {
            where: { isActive: true },
            take: 1,
            orderBy: { price: "asc" },
            select: {
              id: true,
              sku: true,
              price: true,
              stockQuantity: true,
              size: true,
            },
          },
          // Aggregate rating in single query — no N+1
          reviews: {
            select: { rating: true },
          },
          _count: { select: { reviews: true } },
        },
      }),
    ]);

    // Compute ratings in JS (already fetched, no extra queries)
    const productsWithRating = products.map((p) => {
      const reviews = p.reviews || [];
      const rating =
        reviews.length > 0
          ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          : 0;

      const { reviews: _r, _count, ...rest } = p;

      return {
        ...rest,
        rating: parseFloat(rating.toFixed(1)),
        reviewCount: _count?.reviews || 0,
      };
    });

    const result = {
      products: productsWithRating,
      meta: getPaginationMeta(total, page, limit),
    };

    // Cache for 60 seconds
    cache.set(cacheKey, result, 60);

    return result;
  }

  // ============================================
  // GET PRODUCT BY SLUG — cached
  // ============================================
  async getProductBySlug(slug) {
    const cacheKey = cacheKeys.productBySlug(slug);
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: {
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          select: {
            id: true,
            url: true,
            altText: true,
            isPrimary: true,
            sortOrder: true,
          },
        },
        variants: {
          where: { isActive: true },
          include: {
            inventory: {
              select: { stockQuantity: true, soldQuantity: true },
            },
          },
          orderBy: { price: "asc" },
        },
        collections: {
          include: {
            collection: { select: { id: true, name: true, slug: true } },
          },
        },
        reviews: {
          include: {
            user: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 20,
          select: {
            id: true,
            rating: true,
            title: true,
            comment: true,
            verifiedPurchase: true,
            createdAt: true,
            user: { select: { id: true, name: true } },
          },
        },
        _count: { select: { reviews: true } },
      },
    });

    if (!product) {
      throw new Error("Product not found");
    }

    const avgRating =
      product.reviews.length > 0
        ? product.reviews.reduce((sum, r) => sum + r.rating, 0) /
          product.reviews.length
        : 0;

    // Related products — single query
    const relatedProducts = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        isActive: true,
      },
      take: 4,
      select: {
        id: true,
        name: true,
        slug: true,
        basePrice: true,
        compareAtPrice: true,
        discount: true,
        isNewArrival: true,
        isBestSeller: true,
        category: { select: { name: true, slug: true } },
        images: { where: { isPrimary: true }, take: 1, select: { url: true } },
        variants: {
          where: { isActive: true },
          take: 1,
          orderBy: { price: "asc" },
        },
        reviews: { select: { rating: true } },
        _count: { select: { reviews: true } },
      },
    });

    const relatedWithRating = relatedProducts.map((p) => {
      const rating =
        p.reviews.length > 0
          ? parseFloat(
              (
                p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length
              ).toFixed(1),
            )
          : 0;
      const { reviews: _r, _count, ...rest } = p;
      return { ...rest, rating, reviewCount: _count.reviews };
    });

    const result = {
      ...product,
      rating: parseFloat(avgRating.toFixed(1)),
      reviewCount: product._count.reviews,
      relatedProducts: relatedWithRating,
    };

    // Cache for 5 minutes
    cache.set(cacheKey, result, 300);

    return result;
  }

  // ============================================
  // GET PRODUCT BY ID (Admin)
  // ============================================
  async getProductById(id) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        variants: { include: { inventory: true }, orderBy: { price: "asc" } },
        collections: { include: { collection: true } },
      },
    });

    if (!product) throw new Error("Product not found");
    return product;
  }

  // ============================================
  // FEATURED / NEW / BEST — with caching
  // ============================================
  async getFeaturedProducts(limit = 8) {
    const cached = cache.get(cacheKeys.featuredProducts);
    if (cached) return cached;

    const products = await this._getFlaggedProducts("isFeatured", limit);
    cache.set(cacheKeys.featuredProducts, products, 120);
    return products;
  }

  async getNewArrivals(limit = 8) {
    const cached = cache.get(cacheKeys.newArrivals);
    if (cached) return cached;

    const products = await this._getFlaggedProducts(
      "isNewArrival",
      limit,
      "createdAt",
    );
    cache.set(cacheKeys.newArrivals, products, 120);
    return products;
  }

  async getBestSellers(limit = 8) {
    const cached = cache.get(cacheKeys.bestSellers);
    if (cached) return cached;

    const products = await this._getFlaggedProducts("isBestSeller", limit);
    cache.set(cacheKeys.bestSellers, products, 120);
    return products;
  }

  async _getFlaggedProducts(flag, limit, orderBy = "createdAt") {
    const products = await prisma.product.findMany({
      where: { [flag]: true, isActive: true },
      take: limit,
      orderBy: { [orderBy]: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        basePrice: true,
        compareAtPrice: true,
        discount: true,
        isNewArrival: true,
        isBestSeller: true,
        isFeatured: true,
        metalType: true,
        stoneType: true,
        category: { select: { name: true, slug: true } },
        images: {
          where: { isPrimary: true },
          take: 1,
          select: { url: true, altText: true },
        },
        variants: {
          where: { isActive: true },
          take: 1,
          orderBy: { price: "asc" },
        },
        reviews: { select: { rating: true } },
        _count: { select: { reviews: true } },
      },
    });

    return products.map((p) => {
      const rating =
        p.reviews.length > 0
          ? parseFloat(
              (
                p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length
              ).toFixed(1),
            )
          : 0;
      const { reviews: _r, _count, ...rest } = p;
      return { ...rest, rating, reviewCount: _count.reviews };
    });
  }

  // ============================================
  // CREATE / UPDATE / DELETE
  // ============================================
  async createProduct(data) {
    const {
      variants = [],
      images = [],
      collectionIds = [],
      ...productFields
    } = data;

    const slug = await generateUniqueSlug(productFields.name, prisma.product);

    const category = await prisma.category.findUnique({
      where: { id: productFields.categoryId },
    });
    if (!category) throw new Error("Category not found");

    // Pre-validate SKUs
    if (variants.length > 0) {
      const skus = variants.map((v) => v.sku);
      const existing = await prisma.productVariant.findMany({
        where: { sku: { in: skus } },
        select: { sku: true },
      });
      if (existing.length > 0) {
        throw new Error(
          `SKU already exists: ${existing.map((e) => e.sku).join(", ")}`,
        );
      }
    }

    const product = await prisma.$transaction(async (tx) => {
      return await tx.product.create({
        data: {
          ...productFields,
          slug,
          variants:
            variants.length > 0
              ? {
                  create: variants.map((v) => ({
                    sku: v.sku,
                    price: parseFloat(v.price),
                    compareAtPrice: v.compareAtPrice
                      ? parseFloat(v.compareAtPrice)
                      : null,
                    stockQuantity: parseInt(v.stockQuantity) || 0,
                    size: v.size || null,
                    metalType: v.metalType || null,
                    metalPurity: v.metalPurity || null,
                    metalColor: v.metalColor || null,
                    weight: v.weight ? parseFloat(v.weight) : null,
                    isActive: v.isActive !== false,
                    inventory: {
                      create: {
                        stockQuantity: parseInt(v.stockQuantity) || 0,
                        reservedQuantity: 0,
                        soldQuantity: 0,
                        lowStockThreshold: 5,
                      },
                    },
                  })),
                }
              : undefined,
          images:
            images.length > 0
              ? {
                  create: images.map((img, idx) => ({
                    url: img.url,
                    publicId: img.publicId || null,
                    altText: img.altText || null,
                    sortOrder: img.sortOrder ?? idx,
                    isPrimary: img.isPrimary || idx === 0,
                  })),
                }
              : undefined,
          collections:
            collectionIds.length > 0
              ? {
                  create: collectionIds.map((cid) => ({
                    collection: { connect: { id: cid } },
                  })),
                }
              : undefined,
        },
        include: {
          category: true,
          variants: { include: { inventory: true } },
          images: true,
          collections: { include: { collection: true } },
        },
      });
    });

    // Invalidate product cache
    cache.invalidatePrefix("products:");

    return product;
  }

  async updateProduct(id, data) {
    const { variants, images, collectionIds, ...productFields } = data;

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) throw new Error("Product not found");

    let slug = existing.slug;
    if (productFields.name && productFields.name !== existing.name) {
      slug = await generateUniqueSlug(productFields.name, prisma.product, id);
    }

    const product = await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: { ...productFields, slug },
      });

      if (variants !== undefined) {
        // Delete existing variants (cascades to inventory)
        await tx.productVariant.deleteMany({ where: { productId: id } });

        // Create new variants
        for (const v of variants) {
          await tx.productVariant.create({
            data: {
              productId: id,
              sku: v.sku,
              price: parseFloat(v.price),
              compareAtPrice: v.compareAtPrice
                ? parseFloat(v.compareAtPrice)
                : null,
              stockQuantity: parseInt(v.stockQuantity) || 0,
              size: v.size || null,
              metalType: v.metalType || null,
              metalPurity: v.metalPurity || null,
              metalColor: v.metalColor || null,
              weight: v.weight ? parseFloat(v.weight) : null,
              isActive: v.isActive !== false,
              inventory: {
                create: {
                  stockQuantity: parseInt(v.stockQuantity) || 0,
                  reservedQuantity: 0,
                  soldQuantity: 0,
                  lowStockThreshold: 5,
                },
              },
            },
          });
        }
      }

      if (images !== undefined) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        if (images.length > 0) {
          await tx.productImage.createMany({
            data: images.map((img, idx) => ({
              productId: id,
              url: img.url,
              publicId: img.publicId || null,
              altText: img.altText || null,
              sortOrder: img.sortOrder ?? idx,
              isPrimary: img.isPrimary || idx === 0,
            })),
          });
        }
      }

      if (collectionIds !== undefined) {
        await tx.productCollection.deleteMany({ where: { productId: id } });
        if (collectionIds.length > 0) {
          await tx.productCollection.createMany({
            data: collectionIds.map((cid) => ({
              productId: id,
              collectionId: cid,
            })),
          });
        }
      }

      return await tx.product.findUnique({
        where: { id },
        include: {
          category: true,
          variants: { include: { inventory: true } },
          images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
          collections: { include: { collection: true } },
        },
      });
    });

    cache.invalidatePrefix("products:");
    return product;
  }

  async deleteProduct(id) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new Error("Product not found");

    const result = await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });

    cache.invalidatePrefix("products:");
    return result;
  }

  async hardDeleteProduct(id) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new Error("Product not found");

    const result = await prisma.product.delete({ where: { id } });
    cache.invalidatePrefix("products:");
    return result;
  }

  async toggleProductActive(id) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new Error("Product not found");

    const result = await prisma.product.update({
      where: { id },
      data: { isActive: !product.isActive },
    });

    cache.invalidatePrefix("products:");
    return result;
  }

  // ============================================
  // HELPERS
  // ============================================
  _getOrderBy(sort) {
    switch (sort) {
      case "oldest":
        return { createdAt: "asc" };
      case "price-asc":
        return { basePrice: "asc" };
      case "price-desc":
        return { basePrice: "desc" };
      case "name-asc":
        return { name: "asc" };
      case "name-desc":
        return { name: "desc" };
      case "popularity":
        return { orderItems: { _count: "desc" } };
      case "rating":
        return { reviews: { _count: "desc" } };
      default:
        return { createdAt: "desc" };
    }
  }
}

export default new ProductService();
