'use client';

import React, { useState, useMemo, useRef } from 'react';
import {
  Product,
  Branch,
  Employee,
  Currency,
  StockAuditItem,
  StockAuditRecord
} from '../types';
import { getProductStockForBranch, getTotalProductStock, getTotalProductSerials } from '../utils/productUtils';
import { formatNumberWithSpaces, formatUSDNumber } from '../utils/formatters';
import { NumericInput } from './NumericInput';
import {
  ClipboardCheck,
  Search,
  Barcode,
  CheckCircle2,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  History,
  Building2,
  RotateCcw
} from 'lucide-react';

interface InventoryAuditTabProps {
  products: Product[];
  branches: Branch[];
  currentBranch: Branch | null;
  currentUser: Employee | null;
  exchangeRate: number;
  baseCurrency: Currency;
  stockAudits: StockAuditRecord[];
  onCommitAudit: (updatedProducts: Product[], auditRecord: StockAuditRecord) => void;
}

export const InventoryAuditTab: React.FC<InventoryAuditTabProps> = ({
  products,
  branches,
  currentBranch,
  currentUser,
  exchangeRate,
  baseCurrency,
  stockAudits,
  onCommitAudit
}) => {
  const defaultBranchId = branches.find((b) => b.isMain)?.id || branches[0]?.id || 'branch-1';
  const [selectedAuditBranchId, setSelectedAuditBranchId] = useState<string>(() =>
    currentBranch && currentBranch.id !== 'all' ? currentBranch.id : defaultBranchId
  );

  const activeAuditBranch = branches.find((b) => b.id === selectedAuditBranchId) || branches[0];
  const physicalProducts = useMemo(() => products.filter((p) => !p.isService), [products]);

  // Map of productId -> actual counted quantity (undefined means matches systemQty)
  const [countsMap, setCountsMap] = useState<Record<string, number>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [scannerCode, setScannerCode] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'in_stock' | 'diff_only'>('all');
  const [auditNotes, setAuditNotes] = useState('');
  const [lastScannedMsg, setLastScannedMsg] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const scannerInputRef = useRef<HTMLInputElement>(null);

  const getSystemStock = (p: Product) =>
    getProductStockForBranch(p, selectedAuditBranchId, defaultBranchId);

  const getActualCount = (p: Product) =>
    countsMap[p.id] !== undefined ? countsMap[p.id] : getSystemStock(p);

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return physicalProducts
      .map((p) => {
        const sysQty = getSystemStock(p);
        const actQty = countsMap[p.id] !== undefined ? countsMap[p.id] : sysQty;
        const diffQty = actQty - sysQty;
        const costUSD = p.costPriceUSD || (p.costPrice > 0 ? p.costPrice / exchangeRate : 0);
        const costUZS = p.costPrice || Math.round(costUSD * exchangeRate);
        return {
          product: p,
          sysQty,
          actQty,
          diffQty,
          costUSD,
          costUZS,
          diffUSD: Number((diffQty * costUSD).toFixed(2)),
          diffUZS: Math.round(diffQty * costUZS)
        };
      })
      .filter((r) => {
        if (filterMode === 'in_stock' && r.sysQty <= 0 && r.actQty <= 0) return false;
        if (filterMode === 'diff_only' && r.diffQty === 0) return false;
        if (!q) return true;
        return (
          r.product.name.toLowerCase().includes(q) ||
          r.product.sku.toLowerCase().includes(q) ||
          r.product.barcode.toLowerCase().includes(q)
        );
      });
  }, [physicalProducts, countsMap, selectedAuditBranchId, searchQuery, filterMode, exchangeRate]);

  const summary = useMemo(() => {
    let shortageCount = 0;
    let surplusCount = 0;
    let totalDiffUSD = 0;
    let totalDiffUZS = 0;
    const changedItems: StockAuditItem[] = [];

    physicalProducts.forEach((p) => {
      const sysQty = getSystemStock(p);
      const actQty = countsMap[p.id] !== undefined ? countsMap[p.id] : sysQty;
      const diffQty = actQty - sysQty;
      if (diffQty !== 0) {
        const costUSD = p.costPriceUSD || (p.costPrice > 0 ? p.costPrice / exchangeRate : 0);
        const costUZS = p.costPrice || Math.round(costUSD * exchangeRate);
        const diffAmountUSD = Number((diffQty * costUSD).toFixed(2));
        const diffAmountUZS = Math.round(diffQty * costUZS);
        if (diffQty < 0) shortageCount++;
        else surplusCount++;
        totalDiffUSD += diffAmountUSD;
        totalDiffUZS += diffAmountUZS;
        changedItems.push({
          productId: p.id,
          productName: p.name,
          sku: p.sku,
          unit: p.unit || 'dona',
          systemQty: sysQty,
          actualQty: actQty,
          diffQty,
          costPriceUSD: Number(costUSD.toFixed(2)),
          costPriceUZS: costUZS,
          diffAmountUSD,
          diffAmountUZS
        });
      }
    });

    return {
      shortageCount,
      surplusCount,
      totalDiffUSD: Number(totalDiffUSD.toFixed(2)),
      totalDiffUZS,
      changedItems
    };
  }, [physicalProducts, countsMap, selectedAuditBranchId, exchangeRate]);

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = scannerCode.trim().toLowerCase();
    if (!code) return;

    const match = physicalProducts.find(
      (p) =>
        p.barcode.toLowerCase() === code ||
        p.sku.toLowerCase() === code ||
        p.name.toLowerCase() === code ||
        (p.serialNumbers && p.serialNumbers.some((sn) => sn.toLowerCase() === code))
    );

    if (!match) {
      setLastScannedMsg(`❌ "${scannerCode}" bo'yicha tovar topilmadi`);
      setScannerCode('');
      return;
    }

    const currentVal = countsMap[match.id] !== undefined ? countsMap[match.id] : 0;
    const nextVal = currentVal + 1;
    setCountsMap((prev) => ({ ...prev, [match.id]: nextVal }));
    setLastScannedMsg(`✓ ${match.name} → ${nextVal} ${match.unit}`);
    setScannerCode('');
  };

  const handleConfirmAudit = () => {
    if (summary.changedItems.length === 0) {
      alert("Hech qanday farq topilmadi. Qoldiqlar tizimdagi bilan bir xil.");
      return;
    }

    const branchLabel = activeAuditBranch?.name || selectedAuditBranchId;
    if (
      !window.confirm(
        `«${branchLabel}» filiali bo'yicha reviziyani tasdiqlaysizmi?\n\n` +
          `• O'zgaradigan tovarlar: ${summary.changedItems.length} xil\n` +
          `• Kamomad: ${summary.shortageCount} ta | Ortiqcha: ${summary.surplusCount} ta\n` +
          `• Summa farqi: ${summary.totalDiffUSD >= 0 ? '+' : ''}$${summary.totalDiffUSD} (${formatNumberWithSpaces(summary.totalDiffUZS)} so'm)\n\n` +
          `Faqat «${branchLabel}» filialining qoldig'i yangilanadi.`
      )
    ) {
      return;
    }

    const updatedProducts = products.map((p) => {
      if (p.isService) return p;
      const changed = summary.changedItems.find((c) => c.productId === p.id);
      if (!changed) return p;

      const nextBranchStocks = { ...(p.branchStocks || {}) };
      if (Object.keys(nextBranchStocks).length === 0 && (p.stockQuantity || 0) > 0) {
        nextBranchStocks[p.branchId || defaultBranchId] = p.stockQuantity || 0;
      }
      nextBranchStocks[selectedAuditBranchId] = Math.max(0, changed.actualQty);

      const updatedProd: Product = {
        ...p,
        branchStocks: nextBranchStocks
      };
      const totalStock = getTotalProductStock(updatedProd, defaultBranchId);
      const totalSerials = getTotalProductSerials(updatedProd);
      updatedProd.stockQuantity = Math.max(totalStock, totalSerials.length);
      return updatedProd;
    });

    const auditRecord: StockAuditRecord = {
      id: `audit-${Date.now()}`,
      auditNumber: `REV-${1000 + Math.floor(Math.random() * 9000)}`,
      branchId: selectedAuditBranchId,
      branchName: branchLabel,
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
      auditorName: currentUser?.fullName || 'Administrator',
      totalItemsChecked: physicalProducts.length,
      shortageCount: summary.shortageCount,
      surplusCount: summary.surplusCount,
      totalDiffUSD: summary.totalDiffUSD,
      totalDiffUZS: summary.totalDiffUZS,
      notes: auditNotes.trim() || undefined,
      items: summary.changedItems
    };

    onCommitAudit(updatedProducts, auditRecord);
    setCountsMap({});
    setAuditNotes('');
    setLastScannedMsg(`✓ Reviziya #${auditRecord.auditNumber} muvaffaqiyatli saqlandi!`);
  };

  return (
    <div className="space-y-4">
      {/* Top Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Ombor Reviziyasi (Inventarizatsiya)
              </h3>
              <p className="text-[11px] text-slate-500">
                Tanlangan filial qoldig&apos;ini haqiqiy sanoq bilan solishtirish va kamomad/ortiqchani qayd etish
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
              <Building2 className="w-3.5 h-3.5 text-indigo-500" />
              <select
                value={selectedAuditBranchId}
                onChange={(e) => {
                  setSelectedAuditBranchId(e.target.value);
                  setCountsMap({});
                }}
                className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 outline-none"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id} className="bg-white dark:bg-slate-900">
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
            >
              <History className="w-3.5 h-3.5" />
              <span>Reviziya Tarixi ({stockAudits.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (window.confirm("Barcha tovarlarning Haqiqiy sanoq maydonini 0 ga tushirib, boshidan sanashni boshlaysizmi?")) {
                  const zeroed: Record<string, number> = {};
                  physicalProducts.forEach((p) => {
                    zeroed[p.id] = 0;
                  });
                  setCountsMap(zeroed);
                  scannerInputRef.current?.focus();
                }
              }}
              className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-bold flex items-center gap-1.5"
              title="Noldan sanab chiqish uchun barcha haqiqiy sonlarni 0 ga tushirish"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>0 dan sanash</span>
            </button>
          </div>
        </div>

        {/* Scanner + Search + Filter */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <form onSubmit={handleScanSubmit} className="md:col-span-5 flex gap-1.5">
            <div className="relative flex-1">
              <Barcode className="w-4 h-4 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={scannerInputRef}
                type="text"
                value={scannerCode}
                onChange={(e) => setScannerCode(e.target.value)}
                placeholder="Skaner: Shtrix-kod / SKU / S/N (+1 qo'shadi)..."
                className="w-full bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shrink-0"
            >
              +1
            </button>
          </form>

          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ro'yxatdan qidirish..."
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white outline-none"
            />
          </div>

          <div className="md:col-span-3 flex items-center gap-1">
            {[
              { id: 'all', label: 'Barchasi' },
              { id: 'in_stock', label: 'Mavjud (>0)' },
              { id: 'diff_only', label: `Farq (${summary.changedItems.length})` }
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id as 'all' | 'in_stock' | 'diff_only')}
                className={`flex-1 py-2 px-2 rounded-xl text-[11px] font-bold transition ${
                  filterMode === f.id
                    ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {lastScannedMsg && (
          <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-3 py-1.5 rounded-lg">
            {lastScannedMsg}
          </div>
        )}
      </div>

      {/* Audit History Drawer */}
      {showHistory && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
            O&apos;tkazilgan Reviziya Aktlari
          </h4>
          {stockAudits.length === 0 ? (
            <p className="text-xs text-slate-400">Hozircha reviziya aktlari saqlanmagan.</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {stockAudits.map((a) => (
                <div
                  key={a.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{a.auditNumber}</span>
                    <span className="mx-2 text-slate-400">•</span>
                    <span className="font-bold text-slate-800 dark:text-slate-100">{a.branchName}</span>
                    <span className="mx-2 text-slate-400">•</span>
                    <span className="text-slate-500">{a.createdAt} ({a.auditorName})</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono font-bold">
                    <span className="text-rose-500">Kamomad: {a.shortageCount}</span>
                    <span className="text-emerald-500">Ortiqcha: {a.surplusCount}</span>
                    <span className={a.totalDiffUSD < 0 ? 'text-rose-600' : 'text-emerald-600'}>
                      {a.totalDiffUSD >= 0 ? '+' : ''}${a.totalDiffUSD}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Audit Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto max-h-[55vh] overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold text-slate-500 uppercase">
              <tr>
                <th className="py-2.5 px-4">Tovar / SKU</th>
                <th className="py-2.5 px-3 text-center">Tizimda</th>
                <th className="py-2.5 px-3 text-center">Haqiqiy (Fakt)</th>
                <th className="py-2.5 px-3 text-center">Farq</th>
                <th className="py-2.5 px-4 text-right">Summa Farqi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map(({ product, sysQty, actQty, diffQty, diffUSD, diffUZS }) => (
                <tr
                  key={product.id}
                  className={
                    diffQty < 0
                      ? 'bg-rose-50/40 dark:bg-rose-950/10'
                      : diffQty > 0
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/10'
                      : ''
                  }
                >
                  <td className="py-2.5 px-4">
                    <div className="font-bold text-slate-900 dark:text-white">{product.name}</div>
                    <div className="text-[10px] font-mono text-slate-400">
                      {product.sku} • {product.category}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-600 dark:text-slate-300">
                    {sysQty} {product.unit}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <NumericInput
                      min={0}
                      value={actQty}
                      onChange={(val) => setCountsMap((prev) => ({ ...prev, [product.id]: val }))}
                      className="w-20 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg py-1 px-2 text-center font-mono font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono font-black">
                    {diffQty === 0 ? (
                      <span className="text-slate-400">0</span>
                    ) : diffQty < 0 ? (
                      <span className="text-rose-600">{diffQty} {product.unit}</span>
                    ) : (
                      <span className="text-emerald-600">+{diffQty} {product.unit}</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold">
                    {diffQty === 0 ? (
                      <span className="text-slate-400">—</span>
                    ) : (
                      <span className={diffQty < 0 ? 'text-rose-600' : 'text-emerald-600'}>
                        {baseCurrency === 'USD'
                          ? `${diffUSD >= 0 ? '+' : ''}$${formatUSDNumber(diffUSD)}`
                          : `${diffUZS >= 0 ? '+' : ''}${formatNumberWithSpaces(diffUZS)} so'm`}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Bottom Summary & Commit Bar */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="flex items-center gap-1 font-bold text-rose-600">
              <TrendingDown className="w-4 h-4" />
              Kamomad: {summary.shortageCount} ta
            </span>
            <span className="flex items-center gap-1 font-bold text-emerald-600">
              <TrendingUp className="w-4 h-4" />
              Ortiqcha: {summary.surplusCount} ta
            </span>
            <span className="font-mono font-black text-slate-800 dark:text-slate-100">
              Jami farq: {summary.totalDiffUSD >= 0 ? '+' : ''}${formatUSDNumber(summary.totalDiffUSD)} ({formatNumberWithSpaces(summary.totalDiffUZS)} so&apos;m)
            </span>
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-md justify-end">
            <input
              type="text"
              value={auditNotes}
              onChange={(e) => setAuditNotes(e.target.value)}
              placeholder="Reviziya izohi (ixtiyoriy)..."
              className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs outline-none"
            />
            <button
              type="button"
              disabled={summary.changedItems.length === 0}
              onClick={handleConfirmAudit}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-indigo-600/20 shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Reviziyani Tasdiqlash ({summary.changedItems.length})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
