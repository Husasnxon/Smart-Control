import { Product, Branch, PurchaseInvoice, SaleReceipt, ShipmentOrder, StockTransfer } from '../types';

/**
 * Retrive stock of a product for a specific branch.
 * If product is a service, returns 9999.
 * If branchStocks has an entry for branchId, returns it.
 * Otherwise, if product belongs to this branch (or defaults to defaultBranchId), returns product.stockQuantity;
 * otherwise returns 0.
 */
export function getProductStockForBranch(
  product: Product,
  branchId: string,
  defaultBranchId: string = 'branch-1'
): number {
  if (product.isService) return 9999;
  if (product.branchStocks && product.branchStocks[branchId] !== undefined) {
    return Math.max(0, product.branchStocks[branchId] || 0);
  }
  const assigned = product.branchId || defaultBranchId;
  if (assigned === branchId) {
    return Math.max(0, product.stockQuantity || 0);
  }
  return 0;
}

/**
 * Retrieve serial numbers for a specific branch.
 */
export function getProductSerialsForBranch(
  product: Product,
  branchId: string,
  defaultBranchId: string = 'branch-1'
): string[] {
  if (product.isService) return [];
  if (product.branchSerials && product.branchSerials[branchId] !== undefined) {
    return product.branchSerials[branchId] || [];
  }
  const assigned = product.branchId || defaultBranchId;
  if (assigned === branchId) {
    return product.serialNumbers || [];
  }
  return [];
}

/**
 * Retrieve total stock of a product across all branches.
 */
export function getTotalProductStock(
  product: Product,
  defaultBranchId: string = 'branch-1'
): number {
  if (product.isService) return 9999;
  if (product.branchStocks && Object.keys(product.branchStocks).length > 0) {
    return Object.values(product.branchStocks).reduce((sum, v) => sum + Math.max(0, v || 0), 0);
  }
  return Math.max(0, product.stockQuantity || 0);
}

/**
 * Retrieve all serial numbers of a product across all branches.
 */
export function getTotalProductSerials(product: Product): string[] {
  if (product.isService) return [];
  if (product.branchSerials && Object.keys(product.branchSerials).length > 0) {
    const set = new Set<string>();
    Object.values(product.branchSerials).forEach((arr) => {
      (arr || []).forEach((sn) => set.add(sn));
    });
    return Array.from(set);
  }
  return product.serialNumbers || [];
}

/**
 * Adjust product stock for a specific branch by delta (+ or -).
 */
export function adjustProductStockForBranch(
  product: Product,
  branchId: string,
  deltaQty: number,
  serialsToAdd: string[] = [],
  serialsToRemove: string[] = [],
  defaultBranchId: string = 'branch-1'
): Product {
  if (product.isService) return product;

  // Initialize branchStocks map if not present
  const branchStocks: Record<string, number> = { ...(product.branchStocks || {}) };
  if (Object.keys(branchStocks).length === 0) {
    const initBranch = product.branchId || defaultBranchId;
    branchStocks[initBranch] = Math.max(0, product.stockQuantity || 0);
  }

  const currentBranchStock = branchStocks[branchId] !== undefined
    ? branchStocks[branchId]
    : ((product.branchId || defaultBranchId) === branchId ? (product.stockQuantity || 0) : 0);

  const newBranchStock = Math.max(0, currentBranchStock + deltaQty);
  branchStocks[branchId] = newBranchStock;

  // Initialize branchSerials map if not present
  const branchSerials: Record<string, string[]> = { ...(product.branchSerials || {}) };
  if (Object.keys(branchSerials).length === 0 && product.serialNumbers && product.serialNumbers.length > 0) {
    const initBranch = product.branchId || defaultBranchId;
    branchSerials[initBranch] = [...product.serialNumbers];
  }

  let currentSerials = [
    ...(branchSerials[branchId] !== undefined
      ? branchSerials[branchId]
      : ((product.branchId || defaultBranchId) === branchId ? (product.serialNumbers || []) : []))
  ];

  if (serialsToRemove.length > 0) {
    const removeSet = new Set(serialsToRemove);
    currentSerials = currentSerials.filter((sn) => !removeSet.has(sn));
  }

  if (serialsToAdd.length > 0) {
    serialsToAdd.forEach((sn) => {
      if (!currentSerials.includes(sn)) currentSerials.push(sn);
    });
  }

  branchSerials[branchId] = currentSerials;

  const totalStock = Object.values(branchStocks).reduce((acc, v) => acc + Math.max(0, v || 0), 0);
  const totalSerialsSet = new Set<string>();
  Object.values(branchSerials).forEach((arr) => {
    (arr || []).forEach((sn) => totalSerialsSet.add(sn));
  });
  const totalSerials = Array.from(totalSerialsSet);

  return {
    ...product,
    branchStocks,
    branchSerials,
    stockQuantity: Math.max(totalStock, totalSerials.length),
    serialNumbers: totalSerials,
  };
}

/**
 * Transfer stock and serial numbers between two branches.
 */
export function transferProductStock(
  product: Product,
  fromBranchId: string,
  toBranchId: string,
  quantity: number,
  transferredSerials: string[] = [],
  defaultBranchId: string = 'branch-1'
): Product {
  if (product.isService) return product;

  // 1. Deduct from fromBranchId
  const afterDeduction = adjustProductStockForBranch(
    product,
    fromBranchId,
    -quantity,
    [],
    transferredSerials,
    defaultBranchId
  );

  // 2. Add to toBranchId
  const afterAddition = adjustProductStockForBranch(
    afterDeduction,
    toBranchId,
    quantity,
    transferredSerials,
    [],
    defaultBranchId
  );

  return afterAddition;
}

/**
 * Projects a master products array for the current active branch.
 * If currentBranchId === 'all', each product is projected with total combined stock.
 * If currentBranchId is a specific branch, each product has stockQuantity set to that branch's stock,
 * and serialNumbers set to that branch's serials.
 * Every product in the catalog is preserved — no duplicates!
 */
export function mapProductsForCurrentBranch(
  products: Product[],
  currentBranchId: string,
  defaultBranchId: string = 'branch-1'
): Product[] {
  const isBranchAll = currentBranchId === 'all';

  return products.map((prod) => {
    if (prod.isService) {
      return {
        ...prod,
        stockQuantity: 9999,
        branchId: isBranchAll ? 'all' : currentBranchId,
      };
    }

    if (isBranchAll) {
      const totalStock = getTotalProductStock(prod, defaultBranchId);
      const totalSerials = getTotalProductSerials(prod);
      return {
        ...prod,
        stockQuantity: totalStock,
        serialNumbers: totalSerials,
        branchId: 'all',
      };
    }

    const branchStock = getProductStockForBranch(prod, currentBranchId, defaultBranchId);
    const branchSerials = getProductSerialsForBranch(prod, currentBranchId, defaultBranchId);

    return {
      ...prod,
      stockQuantity: branchStock,
      serialNumbers: branchSerials,
      branchId: currentBranchId,
    };
  });
}

/**
 * Reconciles and recalculates accurate product stock across all branches
 * based on the master ledger of:
 * - Purchases (Prixod / Nakladnoy)
 * - Sales Receipts (Sotuv cheklari)
 * - Shipments (Otgruzka)
 * - Stock Transfers (Filiallararo peremesheniya)
 */
export function reconcileInventoryFromLedger(
  catalogProducts: Product[],
  purchases: PurchaseInvoice[] = [],
  receipts: SaleReceipt[] = [],
  shipments: ShipmentOrder[] = [],
  stockTransfers: StockTransfer[] = [],
  defaultBranchId: string = 'branch-1'
): { updatedProducts: Product[]; reconciledCount: number; totalUnitsRestored: number } {
  // Map of products by ID and by normalized name
  const productMap = new Map<string, Product>();
  const nameMap = new Map<string, string>(); // normalized name -> productId

  catalogProducts.forEach((p) => {
    productMap.set(p.id, { ...p });
    if (p.name) {
      nameMap.set(p.name.trim().toLowerCase(), p.id);
    }
  });

  // Track branch stocks and serials for each product
  // productId -> { [branchId]: quantity }
  const productBranchStocks: Record<string, Record<string, number>> = {};
  const productBranchSerials: Record<string, Record<string, string[]>> = {};

  // Initialize for all catalog products
  catalogProducts.forEach((p) => {
    productBranchStocks[p.id] = {};
    productBranchSerials[p.id] = {};
  });

  const getOrFindProductId = (item: { productId?: string; productName?: string; sku?: string }): string | null => {
    if (item.productId && productMap.has(item.productId)) {
      return item.productId;
    }
    if (item.productName) {
      const matchByName = nameMap.get(item.productName.trim().toLowerCase());
      if (matchByName) return matchByName;
    }
    if (item.sku) {
      const matchBySku = Array.from(productMap.values()).find(
        (p) => p.sku && p.sku.toLowerCase() === item.sku?.toLowerCase()
      );
      if (matchBySku) return matchBySku.id;
    }
    return null;
  };

  // 1. Process all received Purchases (Prixod / Nakladnoy)
  const activePurchases = purchases.filter((pu) => pu.status !== 'cancelled');
  activePurchases.forEach((purchase) => {
    const branchId = purchase.branchId || defaultBranchId;
    (purchase.items || []).forEach((item) => {
      let prodId = getOrFindProductId(item);
      if (!prodId) {
        // If product doesn't exist in catalog, create it!
        prodId = item.productId || `prod-auto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const newProd: Product = {
          id: prodId,
          name: item.productName || 'Nomsiz Mahsulot',
          category: item.category || 'Boshqa',
          sku: item.sku || `SKU-${Date.now().toString().slice(-4)}`,
          barcode: `BC-${Date.now().toString().slice(-6)}`,
          stockQuantity: 0,
          minStockAlert: 2,
          unit: item.unit || 'dona',
          costPrice: item.costPrice || 0,
          costPriceUSD: item.costPriceUSD || 0,
          retailPrice: item.retailPrice || 0,
          retailPriceUSD: item.retailPriceUSD || 0,
          hasSerialNumber: !!item.hasSerialNumber,
          isService: false,
          branchId: branchId,
          branchStocks: {},
          branchSerials: {},
          warrantyMonths: 12
        };
        productMap.set(prodId, newProd);
        if (newProd.name) nameMap.set(newProd.name.trim().toLowerCase(), prodId);
        productBranchStocks[prodId] = {};
        productBranchSerials[prodId] = {};
      }

      const pStocks = productBranchStocks[prodId] || (productBranchStocks[prodId] = {});
      const pSerials = productBranchSerials[prodId] || (productBranchSerials[prodId] = {});

      pStocks[branchId] = (pStocks[branchId] || 0) + (item.quantity || 0);

      if (item.serialNumbers && Array.isArray(item.serialNumbers) && item.serialNumbers.length > 0) {
        const existingSerials = pSerials[branchId] || [];
        const combined = Array.from(new Set([...existingSerials, ...item.serialNumbers.filter(Boolean)]));
        pSerials[branchId] = combined;
      }

      // Also update latest cost and retail prices from invoice if item has them
      const targetProd = productMap.get(prodId);
      if (targetProd) {
        if (item.costPrice && item.costPrice > 0) targetProd.costPrice = item.costPrice;
        if (item.costPriceUSD && item.costPriceUSD > 0) targetProd.costPriceUSD = item.costPriceUSD;
        if (item.retailPrice && item.retailPrice > 0) targetProd.retailPrice = item.retailPrice;
        if (item.retailPriceUSD && item.retailPriceUSD > 0) targetProd.retailPriceUSD = item.retailPriceUSD;
      }
    });
  });

  // 2. Deduct active sales (Receipts / Cheklar)
  const activeReceipts = receipts.filter((r) => r.status !== 'returned');
  activeReceipts.forEach((rcpt) => {
    const branchId = rcpt.branchId || defaultBranchId;
    (rcpt.items || []).forEach((it) => {
      if (it.product?.isService) return;
      const prodId = getOrFindProductId({ productId: it.product?.id, productName: it.product?.name, sku: it.product?.sku });
      if (!prodId) return;

      const pStocks = productBranchStocks[prodId];
      if (pStocks && pStocks[branchId] !== undefined) {
        pStocks[branchId] = Math.max(0, pStocks[branchId] - (it.quantity || 1));
      }

      const pSerials = productBranchSerials[prodId];
      if (pSerials && pSerials[branchId] && it.selectedSerialNumbers && it.selectedSerialNumbers.length > 0) {
        const soldSet = new Set(it.selectedSerialNumbers);
        pSerials[branchId] = pSerials[branchId].filter((sn) => !soldSet.has(sn));
      }
    });
  });

  // 3. Deduct active shipments (Otgruzkalar)
  const activeShipments = shipments.filter((s) => s.status === 'shipped');
  activeShipments.forEach((sh) => {
    const branchId = sh.branchId || defaultBranchId;
    (sh.items || []).forEach((it) => {
      const prodId = getOrFindProductId({ productId: it.productId, productName: it.productName });
      if (!prodId) return;

      const pStocks = productBranchStocks[prodId];
      if (pStocks && pStocks[branchId] !== undefined) {
        pStocks[branchId] = Math.max(0, pStocks[branchId] - (it.quantity || 1));
      }
    });
  });

  // 4. Move stock for completed transfers
  const activeTransfers = stockTransfers.filter((t) => t.status === 'completed');
  activeTransfers.forEach((tr) => {
    const fromB = tr.fromBranchId;
    const toB = tr.toBranchId;
    (tr.items || []).forEach((it) => {
      const prodId = getOrFindProductId({ productId: it.productId, productName: it.productName });
      if (!prodId) return;

      const pStocks = productBranchStocks[prodId];
      if (pStocks) {
        pStocks[fromB] = Math.max(0, (pStocks[fromB] || 0) - (it.quantity || 0));
        pStocks[toB] = (pStocks[toB] || 0) + (it.quantity || 0);
      }

      const pSerials = productBranchSerials[prodId];
      if (pSerials && it.serialNumbers && it.serialNumbers.length > 0) {
        const trSet = new Set(it.serialNumbers);
        if (pSerials[fromB]) {
          pSerials[fromB] = pSerials[fromB].filter((sn) => !trSet.has(sn));
        }
        pSerials[toB] = Array.from(new Set([...(pSerials[toB] || []), ...it.serialNumbers]));
      }
    });
  });

  // 5. Finalize reconciled products
  let reconciledCount = 0;
  let totalUnitsRestored = 0;

  const updatedProducts = Array.from(productMap.values()).map((p) => {
    if (p.isService) {
      return { ...p, stockQuantity: 9999 };
    }

    const bStocks = productBranchStocks[p.id] || {};
    const bSerials = productBranchSerials[p.id] || {};

    const hasAnyLedgerActivity = Object.keys(bStocks).length > 0;

    let finalBranchStocks: Record<string, number>;
    let finalBranchSerials: Record<string, string[]>;

    if (hasAnyLedgerActivity) {
      finalBranchStocks = { ...bStocks };
      finalBranchSerials = { ...bSerials };
    } else {
      // If product had no purchases in ledger, keep its original branch stocks or stockQuantity
      finalBranchStocks = { ...(p.branchStocks || {}) };
      finalBranchSerials = { ...(p.branchSerials || {}) };
      if (Object.keys(finalBranchStocks).length === 0 && (p.stockQuantity || 0) > 0) {
        finalBranchStocks[p.branchId || defaultBranchId] = p.stockQuantity || 0;
      }
      if (Object.keys(finalBranchSerials).length === 0 && p.serialNumbers && p.serialNumbers.length > 0) {
        finalBranchSerials[p.branchId || defaultBranchId] = [...p.serialNumbers];
      }
    }

    const totalStock = Object.values(finalBranchStocks).reduce((acc, v) => acc + Math.max(0, v || 0), 0);
    const allSerialsSet = new Set<string>();
    Object.values(finalBranchSerials).forEach((arr) => {
      (arr || []).forEach((sn) => allSerialsSet.add(sn));
    });
    const allSerials = Array.from(allSerialsSet);

    // Stock quantity is at least the physical units sum or serial count
    const finalStockQty = Math.max(totalStock, allSerials.length);

    if (finalStockQty > (p.stockQuantity || 0)) {
      reconciledCount++;
      totalUnitsRestored += (finalStockQty - (p.stockQuantity || 0));
    }

    return {
      ...p,
      stockQuantity: finalStockQty,
      serialNumbers: allSerials,
      branchStocks: finalBranchStocks,
      branchSerials: finalBranchSerials
    };
  });

  return {
    updatedProducts,
    reconciledCount,
    totalUnitsRestored
  };
}
