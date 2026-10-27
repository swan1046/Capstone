import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  DollarSign,
  Package,
  Search,
  Truck,
  Wrench,
} from 'lucide-react';
import { parts } from '../services/diagnosticEngine.ts';
import { DeviceModel, PartItem } from '../types/index.ts';

export const PartsCatalogView: React.FC = () => {
  const [search, setSearch] = useState<string>('');
  const [modelFilter, setModelFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const categories = useMemo(() => {
    const set = new Set<string>();
    parts.forEach((p) => set.add(p.category));
    return Array.from(set).sort();
  }, []);

  const filteredParts = useMemo(() => {
    return parts.filter((p) => {
      if (modelFilter !== 'all' && p.device_model !== modelFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesNum = p.part_number.toLowerCase().includes(q);
        const matchesDesc = p.description.toLowerCase().includes(q);
        return matchesNum || matchesDesc;
      }
      return true;
    });
  }, [search, modelFilter, categoryFilter]);

  const totalValue = useMemo(() => {
    return parts.reduce((acc, p) => acc + p.unit_cost_usd * p.in_stock_qty, 0);
  }, []);

  const outOfStockCount = useMemo(() => {
    return parts.filter((p) => p.in_stock_qty === 0).length;
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Title & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            BMET Spare Parts & Inventory Catalog
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Verified synthetic spare parts catalog for LVP-X1 and SYR-X1 infusion pump maintenance
          </p>
        </div>

        {/* Inventory KPI Badges */}
        <div className="flex items-center gap-3 text-xs font-mono bg-white p-2 border border-slate-200 rounded-lg shadow-xs">
          <div className="text-slate-600">
            Catalog Items: <strong className="text-slate-900">{parts.length}</strong>
          </div>
          <span className="text-slate-300" aria-hidden="true">|</span>
          <div className="text-slate-600">
            Stock Valuation: <strong className="text-emerald-700">${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
          </div>
          <span className="text-slate-300" aria-hidden="true">|</span>
          <div className="text-red-600 font-bold flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Out of Stock: {outOfStockCount}</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {/* Search */}
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by part # (e.g. SYN-LV-2101) or description..."
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-md pl-9 pr-3 py-2 text-slate-900 focus:outline-emerald-500"
            />
          </div>

          {/* Model Filter */}
          <div className="sm:col-span-3">
            <select
              value={modelFilter}
              onChange={(e) => setModelFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-md p-2 text-slate-900 focus:outline-emerald-500"
            >
              <option value="all">All Models</option>
              <option value="LVP-X1">LVP-X1 (16 parts)</option>
              <option value="SYR-X1">SYR-X1 (14 parts)</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="sm:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-md p-2 text-slate-900 focus:outline-emerald-500"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Parts Table */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        <div className="max-h-[600px] overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-700 sticky top-0 border-b border-slate-200 font-medium">
              <tr>
                <th className="p-3">Part Number</th>
                <th className="p-3">Model</th>
                <th className="p-3">Category</th>
                <th className="p-3">Description</th>
                <th className="p-3 text-right">Unit Cost</th>
                <th className="p-3 text-right">Stock Level</th>
                <th className="p-3 text-right">Lead Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono">
              {filteredParts.length > 0 ? (
                filteredParts.map((part) => {
                  const isOut = part.in_stock_qty === 0;
                  const isLow = part.in_stock_qty > 0 && part.in_stock_qty < 3;

                  return (
                    <tr
                      key={part.part_number}
                      className={`hover:bg-slate-50 transition-colors ${
                        isOut ? 'bg-red-50/20' : ''
                      }`}
                    >
                      <td className="p-3 font-bold text-emerald-800">
                        {part.part_number}
                      </td>
                      <td className="p-3 font-semibold text-slate-700 font-sans">
                        {part.device_model}
                      </td>
                      <td className="p-3 font-sans">
                        <span className="px-2 py-0.5 rounded text-2xs bg-slate-100 text-slate-700 border border-slate-200">
                          {part.category}
                        </span>
                      </td>
                      <td className="p-3 font-sans text-slate-900 font-medium">
                        {part.description}
                      </td>
                      <td className="p-3 text-right tabular-nums font-bold text-slate-900">
                        ${part.unit_cost_usd.toFixed(2)}
                      </td>
                      <td className="p-3 text-right tabular-nums">
                        {isOut ? (
                          <span className="px-2 py-0.5 rounded text-2xs font-bold bg-red-100 text-red-700 border border-red-300">
                            0 (OUT OF STOCK)
                          </span>
                        ) : isLow ? (
                          <span className="px-2 py-0.5 rounded text-2xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            {part.in_stock_qty} (LOW STOCK)
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-semibold">
                            {part.in_stock_qty} units
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right tabular-nums text-slate-600">
                        {part.lead_time_days} days
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500 font-sans">
                    No parts match search query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
