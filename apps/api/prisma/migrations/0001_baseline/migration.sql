-- CreateEnum
CREATE TYPE "Role" AS ENUM ('CUSTOMER', 'ADMIN');

-- CreateEnum
CREATE TYPE "StoneCategory" AS ENUM ('MAIN', 'SIDE');

-- CreateEnum
CREATE TYPE "MakingChargeModel" AS ENUM ('FLAT_PER_GRAM', 'PERCENT_OF_METAL', 'PER_PRODUCT_TYPE', 'MATRIX', 'THRESHOLD_MULTIPLE', 'PER_DESIGN');

-- CreateEnum
CREATE TYPE "StonePricingBasis" AS ENUM ('PER_STONE', 'PER_PARCEL', 'PER_CARAT');

-- CreateEnum
CREATE TYPE "SizeWeightModel" AS ENUM ('FACTOR', 'MEASURED', 'FIXED_STEP', 'PERCENT_STEP', 'GROUP');

-- CreateEnum
CREATE TYPE "KitType" AS ENUM ('HATH_PHOOL', 'COUPLE_BANDS', 'RING_BRACELET_SET', 'NECKLACE_EARRING_SET', 'NECKLACE_SET', 'BRIDAL_SET', 'BANGLE_SET', 'ANKLET_SET', 'CUSTOM_BUNDLE');

-- CreateEnum
CREATE TYPE "ComponentRole" AS ENUM ('MEDALLION', 'BRACELET', 'RING', 'CHAIN', 'NECKLACE', 'PENDANT', 'EARRING', 'EAR_TOPS', 'EAR_DROPS', 'TIKKA', 'MAANG_TIKKA', 'MATHAPATTI', 'NOSE_PIN', 'BANGLE', 'KADA', 'ANKLET', 'MENS_BAND', 'WOMENS_BAND', 'ACCESSORY', 'COMPONENT');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('RAZORPAY', 'CARD', 'UPI', 'NET_BANKING', 'WALLET', 'COD');

-- CreateEnum
CREATE TYPE "OrderItemType" AS ENUM ('STANDALONE', 'KIT_PARENT', 'KIT_COMPONENT');

-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('PERCENTAGE', 'FIXED');

-- CreateEnum
CREATE TYPE "BannerPosition" AS ENUM ('HERO', 'PROMO', 'CATEGORY', 'NEWSLETTER');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "phone" TEXT,
    "role" "Role" NOT NULL DEFAULT 'CUSTOMER',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "passwordChangedAt" TIMESTAMP(3),
    "bagRemindersOff" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Address" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "addressLine1" TEXT NOT NULL,
    "addressLine2" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "postalCode" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Address_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PricingMaster" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "data" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PricingMaster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PricingRateLog" (
    "id" TEXT NOT NULL,
    "metal" TEXT NOT NULL,
    "purity" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "oldRate" DECIMAL(14,2) NOT NULL,
    "newRate" DECIMAL(14,2) NOT NULL,
    "source" TEXT NOT NULL,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PricingRateLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PricingConfig" (
    "id" TEXT NOT NULL,
    "metalType" TEXT NOT NULL,
    "purity" TEXT NOT NULL,
    "purityFactor" DECIMAL(5,3) NOT NULL,
    "ratePerGram" DECIMAL(10,2) NOT NULL,
    "jewellerMargin" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "defaultWastage" DOUBLE PRECISION NOT NULL DEFAULT 8.0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PricingConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "image" TEXT,
    "publicId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "parentId" TEXT,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Collection" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "image" TEXT,
    "publicId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Collection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "shortDescription" TEXT,
    "categoryId" TEXT NOT NULL,
    "brand" TEXT,
    "material" TEXT,
    "gender" TEXT,
    "basePrice" DECIMAL(10,2) NOT NULL,
    "compareAtPrice" DECIMAL(10,2),
    "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isBestSeller" BOOLEAN NOT NULL DEFAULT false,
    "isNewArrival" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isComponent" BOOLEAN NOT NULL DEFAULT false,
    "componentLabel" TEXT,
    "metalNetWeight" DECIMAL(10,3),
    "stoneWeight" DECIMAL(10,3),
    "otherWeight" DECIMAL(10,3),
    "grossWeight" DECIMAL(10,3),
    "makingChargeModel" "MakingChargeModel" NOT NULL DEFAULT 'PERCENT_OF_METAL',
    "makingChargeValue" DECIMAL(10,2),
    "makingChargeMin" DECIMAL(10,2),
    "makingChargeMax" DECIMAL(10,2),
    "wastagePercent" DOUBLE PRECISION NOT NULL DEFAULT 8.0,
    "isHallmarked" BOOLEAN NOT NULL DEFAULT true,
    "pricingSpec" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "metalType" TEXT,
    "metalPurity" TEXT,
    "metalKarat" TEXT,
    "metalColor" TEXT,
    "metalWeight" DECIMAL(10,3),
    "metalFinish" TEXT,
    "stoneType" TEXT,
    "stoneShape" TEXT,
    "stoneCut" TEXT,
    "stoneColor" TEXT,
    "stoneColorGrade" TEXT,
    "stoneClarity" TEXT,
    "stoneCarat" DECIMAL(10,2),
    "totalCaratWeight" DECIMAL(10,2),
    "stoneCount" INTEGER,
    "stoneSetting" TEXT,
    "stonePolish" TEXT,
    "stoneSymmetry" TEXT,
    "certification" TEXT,
    "certificationNo" TEXT,
    "certificationUrl" TEXT,
    "certificationDate" TIMESTAMP(3),
    "hallmark" TEXT,
    "dimensions" TEXT,
    "size" TEXT,
    "length" TEXT,
    "width" TEXT,
    "height" TEXT,
    "thickness" TEXT,
    "weight" DECIMAL(10,2),
    "careInstructions" TEXT,
    "warranty" TEXT,
    "madeIn" TEXT,
    "occasion" TEXT,
    "jewelleryTypeId" TEXT,
    "productStyleId" TEXT,
    "karigarId" TEXT,
    "returnPolicyId" TEXT,
    "materialColorId" TEXT,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductVariant" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "compareAtPrice" DECIMAL(10,2),
    "stockQuantity" INTEGER NOT NULL DEFAULT 0,
    "size" TEXT,
    "metalType" TEXT,
    "metalPurity" TEXT,
    "metalColor" TEXT,
    "weight" DECIMAL(10,2),
    "imageUrl" TEXT,
    "metalNetWeight" DECIMAL(10,3),
    "stoneWeight" DECIMAL(10,3),
    "otherWeight" DECIMAL(10,3),
    "grossWeight" DECIMAL(10,3),
    "makingChargeValue" DECIMAL(10,2),
    "wastagePercent" DOUBLE PRECISION,
    "makingChargeModel" "MakingChargeModel",
    "makingChargeMin" DECIMAL(10,2),
    "makingChargeMax" DECIMAL(10,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductStone" (
    "id" TEXT NOT NULL,
    "productId" TEXT,
    "variantId" TEXT,
    "kitId" TEXT,
    "kitComponentId" TEXT,
    "category" "StoneCategory" NOT NULL DEFAULT 'SIDE',
    "stoneType" TEXT NOT NULL,
    "shape" TEXT,
    "cut" TEXT,
    "colorGrade" TEXT,
    "clarity" TEXT,
    "origin" TEXT,
    "caratPerStone" DECIMAL(10,3),
    "stoneCount" INTEGER NOT NULL DEFAULT 1,
    "totalCarat" DECIMAL(10,3) NOT NULL,
    "ratePerCarat" DECIMAL(10,2),
    "pricingBasis" "StonePricingBasis" NOT NULL DEFAULT 'PER_CARAT',
    "rate" DECIMAL(12,2),
    "totalValue" DECIMAL(12,2),
    "isParcelPriced" BOOLEAN NOT NULL DEFAULT false,
    "certification" TEXT,
    "certificationNo" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductStone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductImage" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT,
    "altText" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductCollection" (
    "productId" TEXT NOT NULL,
    "collectionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductCollection_pkey" PRIMARY KEY ("productId","collectionId")
);

-- CreateTable
CREATE TABLE "ProductKit" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "shortDescription" TEXT,
    "kitType" "KitType" NOT NULL,
    "categoryId" TEXT,
    "brand" TEXT DEFAULT 'LuxeJewels',
    "basePrice" DECIMAL(10,2) NOT NULL,
    "compareAtPrice" DECIMAL(10,2),
    "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalWeightGrams" DECIMAL(10,3),
    "totalMetalWeight" DECIMAL(10,3),
    "totalCaratWeight" DECIMAL(10,2),
    "totalStoneCount" INTEGER,
    "metalNetWeight" DECIMAL(10,3),
    "stoneWeight" DECIMAL(10,3),
    "otherWeight" DECIMAL(10,3),
    "grossWeight" DECIMAL(10,3),
    "makingChargeModel" "MakingChargeModel" NOT NULL DEFAULT 'PERCENT_OF_METAL',
    "makingChargeValue" DECIMAL(10,2),
    "makingChargeMin" DECIMAL(10,2),
    "makingChargeMax" DECIMAL(10,2),
    "wastagePercent" DOUBLE PRECISION NOT NULL DEFAULT 8.0,
    "isHallmarked" BOOLEAN NOT NULL DEFAULT true,
    "ringCount" INTEGER,
    "chainCount" INTEGER,
    "isCustomizable" BOOLEAN NOT NULL DEFAULT false,
    "minRingCount" INTEGER,
    "maxRingCount" INTEGER,
    "metalType" TEXT,
    "metalPurity" TEXT,
    "metalKarat" TEXT,
    "metalColor" TEXT,
    "stoneType" TEXT,
    "stoneShape" TEXT,
    "stoneClarity" TEXT,
    "stoneColorGrade" TEXT,
    "certification" TEXT,
    "certificationNo" TEXT,
    "hallmark" TEXT,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isBestSeller" BOOLEAN NOT NULL DEFAULT false,
    "isNewArrival" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "occasion" TEXT,
    "careInstructions" TEXT,
    "warranty" TEXT,
    "madeIn" TEXT,
    "setSpec" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductKit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KitComponent" (
    "id" TEXT NOT NULL,
    "kitId" TEXT NOT NULL,
    "productId" TEXT,
    "variantId" TEXT,
    "componentName" TEXT,
    "componentSize" TEXT,
    "componentDescription" TEXT,
    "componentImageUrl" TEXT,
    "componentSku" TEXT,
    "componentPrice" DECIMAL(10,2),
    "componentWeight" DECIMAL(10,3),
    "metalNetWeight" DECIMAL(10,3),
    "stoneWeight" DECIMAL(10,3),
    "otherWeight" DECIMAL(10,3),
    "grossWeight" DECIMAL(10,3),
    "makingChargeValue" DECIMAL(10,2),
    "wastagePercent" DOUBLE PRECISION,
    "componentMetalPurity" TEXT,
    "componentMakingChargeModel" "MakingChargeModel",
    "componentMakingChargeMin" DECIMAL(10,2),
    "componentMakingChargeMax" DECIMAL(10,2),
    "componentIsHallmarked" BOOLEAN NOT NULL DEFAULT false,
    "componentMetalType" TEXT,
    "componentMetalKarat" TEXT,
    "componentMetalColor" TEXT,
    "componentStoneType" TEXT,
    "componentStoneCarat" DECIMAL(10,2),
    "componentStoneCount" INTEGER,
    "role" "ComponentRole" NOT NULL,
    "groupIdentifier" TEXT,
    "fingerSlot" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "displayLabel" TEXT,
    "notes" TEXT,
    "extraData" JSONB,
    "isOptional" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KitComponent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KitImage" (
    "id" TEXT NOT NULL,
    "kitId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT,
    "altText" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KitImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KitCollection" (
    "kitId" TEXT NOT NULL,
    "collectionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KitCollection_pkey" PRIMARY KEY ("kitId","collectionId")
);

-- CreateTable
CREATE TABLE "Inventory" (
    "id" TEXT NOT NULL,
    "productVariantId" TEXT NOT NULL,
    "stockQuantity" INTEGER NOT NULL DEFAULT 0,
    "reservedQuantity" INTEGER NOT NULL DEFAULT 0,
    "soldQuantity" INTEGER NOT NULL DEFAULT 0,
    "lowStockThreshold" INTEGER NOT NULL DEFAULT 10,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Inventory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CartItem" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT,
    "variantId" TEXT,
    "kitId" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "calculatedPrice" DECIMAL(10,2),
    "priceBreakdown" JSONB,
    "customConfiguration" JSONB,
    "configKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CartItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WishlistItem" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT,
    "kitId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WishlistItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "paymentMethod" "PaymentMethod",
    "trackingNumber" TEXT,
    "trackingCompany" TEXT,
    "estimatedDelivery" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "shippedAt" TIMESTAMP(3),
    "subtotal" DECIMAL(10,2) NOT NULL,
    "metalValue" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "makingCharges" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "stoneValue" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "hallmarkCharges" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "wastageValue" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "discount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "taxableValue" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "tax" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "shippingFee" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(10,2) NOT NULL,
    "customerNote" TEXT,
    "isGift" BOOLEAN NOT NULL DEFAULT false,
    "giftWrap" BOOLEAN NOT NULL DEFAULT false,
    "giftMessage" TEXT,
    "giftHidePrices" BOOLEAN NOT NULL DEFAULT false,
    "adminNote" TEXT,
    "shippingAddress" TEXT NOT NULL,
    "billingAddress" TEXT NOT NULL,
    "couponCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "itemType" "OrderItemType" NOT NULL DEFAULT 'STANDALONE',
    "productId" TEXT,
    "variantId" TEXT,
    "kitId" TEXT,
    "parentItemId" TEXT,
    "productName" TEXT NOT NULL,
    "variantSku" TEXT,
    "kitSnapshot" JSONB,
    "quantity" INTEGER NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "total" DECIMAL(10,2) NOT NULL,
    "priceBreakdown" JSONB,

    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderStatusHistory" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL,
    "changedBy" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShippingInfo" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "shippingMethod" TEXT NOT NULL,
    "trackingCompany" TEXT,
    "trackingNumber" TEXT,
    "trackingUrl" TEXT,
    "estimatedDays" INTEGER,
    "estimatedDelivery" TIMESTAMP(3),
    "shippedAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "carrierAddress" TEXT,

    CONSTRAINT "ShippingInfo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "method" TEXT NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "transactionId" TEXT,
    "paymentDetails" JSONB,
    "razorpayOrderId" TEXT,
    "razorpayPaymentId" TEXT,
    "razorpaySignature" TEXT,
    "refundId" TEXT,
    "refundReason" TEXT,
    "refundedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL DEFAULT 5,
    "title" TEXT,
    "comment" TEXT NOT NULL,
    "verifiedPurchase" BOOLEAN NOT NULL DEFAULT false,
    "photos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Coupon" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "discountType" "DiscountType" NOT NULL,
    "discountValue" DECIMAL(10,2) NOT NULL,
    "minimumOrderAmount" DECIMAL(10,2),
    "maximumDiscount" DECIMAL(10,2),
    "startDate" TIMESTAMP(3) NOT NULL,
    "expiryDate" TIMESTAMP(3) NOT NULL,
    "usageLimit" INTEGER NOT NULL DEFAULT 100,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Coupon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Banner" (
    "id" TEXT NOT NULL,
    "title" TEXT,
    "subtitle" TEXT,
    "description" TEXT,
    "image" TEXT NOT NULL,
    "publicId" TEXT,
    "link" TEXT,
    "buttonText" TEXT,
    "position" "BannerPosition" NOT NULL DEFAULT 'HERO',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Banner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatSession" (
    "id" TEXT NOT NULL,
    "tawkChatId" TEXT NOT NULL,
    "userId" TEXT,
    "visitorName" TEXT,
    "visitorEmail" TEXT,
    "visitorCity" TEXT,
    "visitorCountry" TEXT,
    "domain" TEXT,
    "referrer" TEXT,
    "startedAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatMessage" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "senderType" TEXT NOT NULL,
    "senderName" TEXT,
    "message" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3),
    "attachments" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JewelleryType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "image" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JewelleryType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MetalMaster" (
    "id" TEXT NOT NULL,
    "metalType" TEXT NOT NULL,
    "karat" TEXT NOT NULL,
    "purityLabel" TEXT,
    "purityFactor" DOUBLE PRECISION NOT NULL DEFAULT 0.999,
    "ratePerGram" DOUBLE PRECISION NOT NULL,
    "marginPerGram" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "defaultWastage" DOUBLE PRECISION NOT NULL DEFAULT 8.0,
    "isVisibleOnPDP" BOOLEAN NOT NULL DEFAULT true,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MetalMaster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MetalRateHistory" (
    "id" TEXT NOT NULL,
    "metalMasterId" TEXT NOT NULL,
    "ratePerGram" DOUBLE PRECISION NOT NULL,
    "marginPerGram" DOUBLE PRECISION NOT NULL,
    "changedBy" TEXT,
    "note" TEXT,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MetalRateHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaterialColor" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "hexCode" TEXT,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MaterialColor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MakingChargeMaster" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "appliesTo" TEXT NOT NULL,
    "model" TEXT NOT NULL DEFAULT 'FLAT_PER_GRAM',
    "valuePerGram" DOUBLE PRECISION NOT NULL,
    "minCharge" DOUBLE PRECISION,
    "maxCharge" DOUBLE PRECISION,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MakingChargeMaster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductStyle" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductStyle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StoneMaster" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Natural',
    "origin" TEXT,
    "defaultRatePerCarat" DOUBLE PRECISION,
    "defaultClarity" TEXT,
    "defaultColorGrade" TEXT,
    "defaultShape" TEXT,
    "certification" TEXT,
    "description" TEXT,
    "image" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoneMaster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StoneShape" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "icon" TEXT,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoneShape_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SizeMaster" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "displayValue" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SizeMaster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SizeWeightFactor" (
    "id" TEXT NOT NULL,
    "sizeType" TEXT NOT NULL,
    "sizeValue" TEXT NOT NULL,
    "metalType" TEXT NOT NULL,
    "weightFactor" DOUBLE PRECISION NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "model" "SizeWeightModel" NOT NULL DEFAULT 'FACTOR',
    "baseSize" TEXT,
    "baseWeight" DECIMAL(10,3),
    "stepValue" DOUBLE PRECISION,
    "groupId" TEXT,

    CONSTRAINT "SizeWeightFactor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OccasionMaster" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "icon" TEXT,
    "description" TEXT,
    "season" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OccasionMaster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReturnPolicy" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "returnDays" INTEGER NOT NULL,
    "conditions" TEXT,
    "refundType" TEXT NOT NULL DEFAULT 'FULL',
    "appliesTo" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReturnPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Karigar" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "location" TEXT,
    "expertise" TEXT,
    "bio" TEXT,
    "commissionPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Karigar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StoreSetting" (
    "id" TEXT NOT NULL DEFAULT 'store',
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoreSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "userName" TEXT,
    "type" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityId" TEXT,
    "summary" TEXT NOT NULL,
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PasswordReset" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordReset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmailLog" (
    "id" TEXT NOT NULL,
    "to" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "html" TEXT NOT NULL,
    "previewUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'sent',
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceAlert" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "userId" TEXT,
    "productId" TEXT NOT NULL,
    "selection" JSONB,
    "targetPrice" DECIMAL(12,2) NOT NULL,
    "priceAtCreate" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notifiedAt" TIMESTAMP(3),
    "notifiedPrice" DECIMAL(12,2),
    "cancelledAt" TIMESTAMP(3),

    CONSTRAINT "PriceAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CartReminder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "itemCount" INTEGER NOT NULL,
    "value" DECIMAL(12,2) NOT NULL,
    "auto" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CartReminder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefreshSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "replacedBy" TEXT,
    "userAgent" TEXT,

    CONSTRAINT "RefreshSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_lockedUntil_idx" ON "User"("lockedUntil");

-- CreateIndex
CREATE INDEX "User_role_createdAt_idx" ON "User"("role", "createdAt");

-- CreateIndex
CREATE INDEX "Address_userId_idx" ON "Address"("userId");

-- CreateIndex
CREATE INDEX "PricingRateLog_createdAt_idx" ON "PricingRateLog"("createdAt");

-- CreateIndex
CREATE INDEX "PricingConfig_metalType_purity_isActive_idx" ON "PricingConfig"("metalType", "purity", "isActive");

-- CreateIndex
CREATE INDEX "PricingConfig_effectiveFrom_idx" ON "PricingConfig"("effectiveFrom");

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");

-- CreateIndex
CREATE INDEX "Category_slug_idx" ON "Category"("slug");

-- CreateIndex
CREATE INDEX "Category_isActive_idx" ON "Category"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Collection_slug_key" ON "Collection"("slug");

-- CreateIndex
CREATE INDEX "Collection_slug_idx" ON "Collection"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");

-- CreateIndex
CREATE INDEX "Product_slug_idx" ON "Product"("slug");

-- CreateIndex
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");

-- CreateIndex
CREATE INDEX "Product_isActive_idx" ON "Product"("isActive");

-- CreateIndex
CREATE INDEX "Product_isFeatured_idx" ON "Product"("isFeatured");

-- CreateIndex
CREATE INDEX "Product_isBestSeller_idx" ON "Product"("isBestSeller");

-- CreateIndex
CREATE INDEX "Product_isNewArrival_idx" ON "Product"("isNewArrival");

-- CreateIndex
CREATE INDEX "Product_createdAt_idx" ON "Product"("createdAt");

-- CreateIndex
CREATE INDEX "Product_metalType_idx" ON "Product"("metalType");

-- CreateIndex
CREATE INDEX "Product_stoneType_idx" ON "Product"("stoneType");

-- CreateIndex
CREATE INDEX "Product_gender_idx" ON "Product"("gender");

-- CreateIndex
CREATE INDEX "Product_isComponent_idx" ON "Product"("isComponent");

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_sku_key" ON "ProductVariant"("sku");

-- CreateIndex
CREATE INDEX "ProductVariant_productId_idx" ON "ProductVariant"("productId");

-- CreateIndex
CREATE INDEX "ProductVariant_sku_idx" ON "ProductVariant"("sku");

-- CreateIndex
CREATE INDEX "ProductVariant_isActive_idx" ON "ProductVariant"("isActive");

-- CreateIndex
CREATE INDEX "ProductStone_productId_idx" ON "ProductStone"("productId");

-- CreateIndex
CREATE INDEX "ProductStone_variantId_idx" ON "ProductStone"("variantId");

-- CreateIndex
CREATE INDEX "ProductStone_kitId_idx" ON "ProductStone"("kitId");

-- CreateIndex
CREATE INDEX "ProductStone_kitComponentId_idx" ON "ProductStone"("kitComponentId");

-- CreateIndex
CREATE INDEX "ProductStone_category_idx" ON "ProductStone"("category");

-- CreateIndex
CREATE INDEX "ProductImage_productId_idx" ON "ProductImage"("productId");

-- CreateIndex
CREATE INDEX "ProductCollection_collectionId_idx" ON "ProductCollection"("collectionId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductKit_slug_key" ON "ProductKit"("slug");

-- CreateIndex
CREATE INDEX "ProductKit_slug_idx" ON "ProductKit"("slug");

-- CreateIndex
CREATE INDEX "ProductKit_kitType_idx" ON "ProductKit"("kitType");

-- CreateIndex
CREATE INDEX "ProductKit_categoryId_idx" ON "ProductKit"("categoryId");

-- CreateIndex
CREATE INDEX "ProductKit_isActive_idx" ON "ProductKit"("isActive");

-- CreateIndex
CREATE INDEX "ProductKit_isFeatured_idx" ON "ProductKit"("isFeatured");

-- CreateIndex
CREATE INDEX "ProductKit_isBestSeller_idx" ON "ProductKit"("isBestSeller");

-- CreateIndex
CREATE INDEX "ProductKit_isNewArrival_idx" ON "ProductKit"("isNewArrival");

-- CreateIndex
CREATE INDEX "ProductKit_ringCount_idx" ON "ProductKit"("ringCount");

-- CreateIndex
CREATE INDEX "ProductKit_createdAt_idx" ON "ProductKit"("createdAt");

-- CreateIndex
CREATE INDEX "KitComponent_kitId_idx" ON "KitComponent"("kitId");

-- CreateIndex
CREATE INDEX "KitComponent_productId_idx" ON "KitComponent"("productId");

-- CreateIndex
CREATE INDEX "KitComponent_role_idx" ON "KitComponent"("role");

-- CreateIndex
CREATE INDEX "KitComponent_groupIdentifier_idx" ON "KitComponent"("groupIdentifier");

-- CreateIndex
CREATE INDEX "KitComponent_fingerSlot_idx" ON "KitComponent"("fingerSlot");

-- CreateIndex
CREATE INDEX "KitImage_kitId_idx" ON "KitImage"("kitId");

-- CreateIndex
CREATE INDEX "KitCollection_collectionId_idx" ON "KitCollection"("collectionId");

-- CreateIndex
CREATE UNIQUE INDEX "Inventory_productVariantId_key" ON "Inventory"("productVariantId");

-- CreateIndex
CREATE INDEX "Inventory_productVariantId_idx" ON "Inventory"("productVariantId");

-- CreateIndex
CREATE INDEX "CartItem_userId_idx" ON "CartItem"("userId");

-- CreateIndex
CREATE INDEX "CartItem_productId_idx" ON "CartItem"("productId");

-- CreateIndex
CREATE INDEX "CartItem_kitId_idx" ON "CartItem"("kitId");

-- CreateIndex
CREATE UNIQUE INDEX "CartItem_userId_configKey_key" ON "CartItem"("userId", "configKey");

-- CreateIndex
CREATE INDEX "WishlistItem_userId_idx" ON "WishlistItem"("userId");

-- CreateIndex
CREATE INDEX "WishlistItem_productId_idx" ON "WishlistItem"("productId");

-- CreateIndex
CREATE INDEX "WishlistItem_kitId_idx" ON "WishlistItem"("kitId");

-- CreateIndex
CREATE UNIQUE INDEX "WishlistItem_userId_productId_key" ON "WishlistItem"("userId", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "WishlistItem_userId_kitId_key" ON "WishlistItem"("userId", "kitId");

-- CreateIndex
CREATE UNIQUE INDEX "Order_orderNumber_key" ON "Order"("orderNumber");

-- CreateIndex
CREATE INDEX "Order_userId_idx" ON "Order"("userId");

-- CreateIndex
CREATE INDEX "Order_status_idx" ON "Order"("status");

-- CreateIndex
CREATE INDEX "Order_orderNumber_idx" ON "Order"("orderNumber");

-- CreateIndex
CREATE INDEX "Order_createdAt_idx" ON "Order"("createdAt");

-- CreateIndex
CREATE INDEX "Order_trackingNumber_idx" ON "Order"("trackingNumber");

-- CreateIndex
CREATE INDEX "Order_paymentStatus_createdAt_idx" ON "Order"("paymentStatus", "createdAt");

-- CreateIndex
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");

-- CreateIndex
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");

-- CreateIndex
CREATE INDEX "OrderItem_productId_idx" ON "OrderItem"("productId");

-- CreateIndex
CREATE INDEX "OrderItem_kitId_idx" ON "OrderItem"("kitId");

-- CreateIndex
CREATE INDEX "OrderItem_parentItemId_idx" ON "OrderItem"("parentItemId");

-- CreateIndex
CREATE INDEX "OrderStatusHistory_orderId_idx" ON "OrderStatusHistory"("orderId");

-- CreateIndex
CREATE INDEX "OrderStatusHistory_createdAt_idx" ON "OrderStatusHistory"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ShippingInfo_orderId_key" ON "ShippingInfo"("orderId");

-- CreateIndex
CREATE INDEX "ShippingInfo_orderId_idx" ON "ShippingInfo"("orderId");

-- CreateIndex
CREATE INDEX "ShippingInfo_trackingNumber_idx" ON "ShippingInfo"("trackingNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_orderId_key" ON "Payment"("orderId");

-- CreateIndex
CREATE INDEX "Payment_orderId_idx" ON "Payment"("orderId");

-- CreateIndex
CREATE INDEX "Payment_status_idx" ON "Payment"("status");

-- CreateIndex
CREATE INDEX "Payment_razorpayOrderId_idx" ON "Payment"("razorpayOrderId");

-- CreateIndex
CREATE INDEX "Payment_razorpayPaymentId_idx" ON "Payment"("razorpayPaymentId");

-- CreateIndex
CREATE INDEX "Review_userId_idx" ON "Review"("userId");

-- CreateIndex
CREATE INDEX "Review_productId_idx" ON "Review"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "Review_userId_productId_key" ON "Review"("userId", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "Coupon_code_key" ON "Coupon"("code");

-- CreateIndex
CREATE INDEX "Coupon_code_idx" ON "Coupon"("code");

-- CreateIndex
CREATE INDEX "Coupon_isActive_idx" ON "Coupon"("isActive");

-- CreateIndex
CREATE INDEX "Coupon_expiryDate_idx" ON "Coupon"("expiryDate");

-- CreateIndex
CREATE INDEX "Banner_position_idx" ON "Banner"("position");

-- CreateIndex
CREATE INDEX "Banner_isActive_idx" ON "Banner"("isActive");

-- CreateIndex
CREATE INDEX "Banner_sortOrder_idx" ON "Banner"("sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ChatSession_tawkChatId_key" ON "ChatSession"("tawkChatId");

-- CreateIndex
CREATE INDEX "ChatSession_userId_idx" ON "ChatSession"("userId");

-- CreateIndex
CREATE INDEX "ChatSession_tawkChatId_idx" ON "ChatSession"("tawkChatId");

-- CreateIndex
CREATE INDEX "ChatSession_visitorEmail_idx" ON "ChatSession"("visitorEmail");

-- CreateIndex
CREATE INDEX "ChatSession_createdAt_idx" ON "ChatSession"("createdAt");

-- CreateIndex
CREATE INDEX "ChatMessage_sessionId_idx" ON "ChatMessage"("sessionId");

-- CreateIndex
CREATE INDEX "ChatMessage_sentAt_idx" ON "ChatMessage"("sentAt");

-- CreateIndex
CREATE UNIQUE INDEX "JewelleryType_name_key" ON "JewelleryType"("name");

-- CreateIndex
CREATE UNIQUE INDEX "JewelleryType_slug_key" ON "JewelleryType"("slug");

-- CreateIndex
CREATE INDEX "JewelleryType_slug_idx" ON "JewelleryType"("slug");

-- CreateIndex
CREATE INDEX "JewelleryType_isActive_idx" ON "JewelleryType"("isActive");

-- CreateIndex
CREATE INDEX "MetalMaster_metalType_isActive_idx" ON "MetalMaster"("metalType", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "MetalMaster_metalType_karat_key" ON "MetalMaster"("metalType", "karat");

-- CreateIndex
CREATE INDEX "MetalRateHistory_metalMasterId_idx" ON "MetalRateHistory"("metalMasterId");

-- CreateIndex
CREATE INDEX "MetalRateHistory_changedAt_idx" ON "MetalRateHistory"("changedAt");

-- CreateIndex
CREATE UNIQUE INDEX "MaterialColor_name_key" ON "MaterialColor"("name");

-- CreateIndex
CREATE INDEX "MaterialColor_isActive_idx" ON "MaterialColor"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "MakingChargeMaster_name_key" ON "MakingChargeMaster"("name");

-- CreateIndex
CREATE INDEX "MakingChargeMaster_appliesTo_isActive_idx" ON "MakingChargeMaster"("appliesTo", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ProductStyle_name_key" ON "ProductStyle"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ProductStyle_slug_key" ON "ProductStyle"("slug");

-- CreateIndex
CREATE INDEX "ProductStyle_slug_idx" ON "ProductStyle"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "StoneMaster_name_key" ON "StoneMaster"("name");

-- CreateIndex
CREATE UNIQUE INDEX "StoneMaster_slug_key" ON "StoneMaster"("slug");

-- CreateIndex
CREATE INDEX "StoneMaster_slug_idx" ON "StoneMaster"("slug");

-- CreateIndex
CREATE INDEX "StoneMaster_isActive_idx" ON "StoneMaster"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "StoneShape_name_key" ON "StoneShape"("name");

-- CreateIndex
CREATE UNIQUE INDEX "StoneShape_slug_key" ON "StoneShape"("slug");

-- CreateIndex
CREATE INDEX "SizeMaster_type_isActive_idx" ON "SizeMaster"("type", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "SizeMaster_type_value_key" ON "SizeMaster"("type", "value");

-- CreateIndex
CREATE UNIQUE INDEX "SizeWeightFactor_sizeType_sizeValue_metalType_key" ON "SizeWeightFactor"("sizeType", "sizeValue", "metalType");

-- CreateIndex
CREATE UNIQUE INDEX "OccasionMaster_name_key" ON "OccasionMaster"("name");

-- CreateIndex
CREATE UNIQUE INDEX "OccasionMaster_slug_key" ON "OccasionMaster"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "ReturnPolicy_name_key" ON "ReturnPolicy"("name");

-- CreateIndex
CREATE INDEX "Karigar_isActive_idx" ON "Karigar"("isActive");

-- CreateIndex
CREATE INDEX "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");

-- CreateIndex
CREATE INDEX "ActivityLog_type_idx" ON "ActivityLog"("type");

-- CreateIndex
CREATE INDEX "PasswordReset_userId_createdAt_idx" ON "PasswordReset"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "EmailLog_createdAt_idx" ON "EmailLog"("createdAt");

-- CreateIndex
CREATE INDEX "EmailLog_kind_idx" ON "EmailLog"("kind");

-- CreateIndex
CREATE INDEX "PriceAlert_productId_idx" ON "PriceAlert"("productId");

-- CreateIndex
CREATE INDEX "PriceAlert_email_idx" ON "PriceAlert"("email");

-- CreateIndex
CREATE INDEX "PriceAlert_userId_idx" ON "PriceAlert"("userId");

-- CreateIndex
CREATE INDEX "CartReminder_userId_sentAt_idx" ON "CartReminder"("userId", "sentAt");

-- CreateIndex
CREATE INDEX "RefreshSession_userId_idx" ON "RefreshSession"("userId");

-- AddForeignKey
ALTER TABLE "Address" ADD CONSTRAINT "Address_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_jewelleryTypeId_fkey" FOREIGN KEY ("jewelleryTypeId") REFERENCES "JewelleryType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_productStyleId_fkey" FOREIGN KEY ("productStyleId") REFERENCES "ProductStyle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_karigarId_fkey" FOREIGN KEY ("karigarId") REFERENCES "Karigar"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_returnPolicyId_fkey" FOREIGN KEY ("returnPolicyId") REFERENCES "ReturnPolicy"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_materialColorId_fkey" FOREIGN KEY ("materialColorId") REFERENCES "MaterialColor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductStone" ADD CONSTRAINT "ProductStone_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductStone" ADD CONSTRAINT "ProductStone_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductStone" ADD CONSTRAINT "ProductStone_kitId_fkey" FOREIGN KEY ("kitId") REFERENCES "ProductKit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductStone" ADD CONSTRAINT "ProductStone_kitComponentId_fkey" FOREIGN KEY ("kitComponentId") REFERENCES "KitComponent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductCollection" ADD CONSTRAINT "ProductCollection_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductCollection" ADD CONSTRAINT "ProductCollection_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductKit" ADD CONSTRAINT "ProductKit_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitComponent" ADD CONSTRAINT "KitComponent_kitId_fkey" FOREIGN KEY ("kitId") REFERENCES "ProductKit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitComponent" ADD CONSTRAINT "KitComponent_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitComponent" ADD CONSTRAINT "KitComponent_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitImage" ADD CONSTRAINT "KitImage_kitId_fkey" FOREIGN KEY ("kitId") REFERENCES "ProductKit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitCollection" ADD CONSTRAINT "KitCollection_kitId_fkey" FOREIGN KEY ("kitId") REFERENCES "ProductKit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitCollection" ADD CONSTRAINT "KitCollection_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inventory" ADD CONSTRAINT "Inventory_productVariantId_fkey" FOREIGN KEY ("productVariantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_kitId_fkey" FOREIGN KEY ("kitId") REFERENCES "ProductKit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WishlistItem" ADD CONSTRAINT "WishlistItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WishlistItem" ADD CONSTRAINT "WishlistItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WishlistItem" ADD CONSTRAINT "WishlistItem_kitId_fkey" FOREIGN KEY ("kitId") REFERENCES "ProductKit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_kitId_fkey" FOREIGN KEY ("kitId") REFERENCES "ProductKit"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_parentItemId_fkey" FOREIGN KEY ("parentItemId") REFERENCES "OrderItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderStatusHistory" ADD CONSTRAINT "OrderStatusHistory_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShippingInfo" ADD CONSTRAINT "ShippingInfo_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatSession" ADD CONSTRAINT "ChatSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "ChatSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MetalRateHistory" ADD CONSTRAINT "MetalRateHistory_metalMasterId_fkey" FOREIGN KEY ("metalMasterId") REFERENCES "MetalMaster"("id") ON DELETE CASCADE ON UPDATE CASCADE;

