import { useState, useMemo } from 'react';
import {
  Activity,
  BarChart3,
  Database,
  Download,
  Search,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import {
  AMAZON_FINANCIAL_METRICS,
  ECOMMERCE_COMPARISON_SUMMARY,
  FLIPKART_SAMPLE_PRODUCTS,
} from '../data/realEcommerceData';

export function EcommerceCompareView() {
  const [activeSubTab, setActiveSubTab] = useState<'scorecards' | 'financials' | 'inspector'>('scorecards');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDataset, setSelectedDataset] = useState<'amazon' | 'flipkart'>('amazon');

  const filteredAmazonMetrics = useMemo(() => {
    if (!searchTerm.trim()) return AMAZON_FINANCIAL_METRICS;
    const q = searchTerm.toLowerCase();
    return AMAZON_FINANCIAL_METRICS.filter((m) => m.metric.toLowerCase().includes(q));
  }, [searchTerm]);

  const filteredFlipkartProducts = useMemo(() => {
    if (!searchTerm.trim()) return FLIPKART_SAMPLE_PRODUCTS;
    const q = searchTerm.toLowerCase();
    return FLIPKART_SAMPLE_PRODUCTS.filter(
      (p) => p.productName.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q),
    );
  }, [searchTerm]);

  const handleExportCSV = () => {
    const csvContent =
      selectedDataset === 'amazon'
        ? 'Metric,2017 ($M),2018 ($M),2019 ($M),2020 ($M),2021 ($M)\n' +
          AMAZON_FINANCIAL_METRICS.map(
            (m) => `"${m.metric}",${m.y2017},${m.y2018},${m.y2019},${m.y2020},${m.y2021}`,
          ).join('\n')
        : 'Product Name,Price,Rating,Review Title,Summary\n' +
          FLIPKART_SAMPLE_PRODUCTS.map(
            (p) => `"${p.productName}","${p.price}",${p.rating},"${p.reviewTitle}","${p.summary}"`,
          ).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${selectedDataset}_metrics_export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Flipkart & Amazon 6-Month Competitive Case Study
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-world side-by-side financial balance sheet and market share intelligence
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setActiveSubTab('scorecards')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              activeSubTab === 'scorecards'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Executive Scorecards
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('financials')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              activeSubTab === 'financials'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Financial Comparison
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('inspector')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              activeSubTab === 'inspector'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            CSV Data Inspector
          </button>
        </div>
      </div>

      {/* Sub-Tab 1: Executive Summary Scorecards with Visual Growth Indicators */}
      {activeSubTab === 'scorecards' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Amazon Market Share</span>
                <TrendingUp className="w-4 h-4 text-amber-500" />
              </div>
              <div className="mt-2 text-2xl font-bold font-mono text-slate-900">
                {ECOMMERCE_COMPARISON_SUMMARY.marketShare.amazon}
              </div>
              <div className="mt-1 text-xs text-emerald-600 font-medium">
                {ECOMMERCE_COMPARISON_SUMMARY.sixMonthGrowth.amazon} growth
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Flipkart Market Share</span>
                <ShoppingBag className="w-4 h-4 text-blue-600" />
              </div>
              <div className="mt-2 text-2xl font-bold font-mono text-slate-900">
                {ECOMMERCE_COMPARISON_SUMMARY.marketShare.flipkart}
              </div>
              <div className="mt-1 text-xs text-emerald-600 font-medium">
                {ECOMMERCE_COMPARISON_SUMMARY.sixMonthGrowth.flipkart} growth
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Avg Fulfillment Speed</span>
                <Activity className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-lg font-bold font-mono text-slate-900">
                {ECOMMERCE_COMPARISON_SUMMARY.fulfillmentSpeed.amazon}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Flipkart: {ECOMMERCE_COMPARISON_SUMMARY.fulfillmentSpeed.flipkart}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Customer Rating Index</span>
                <BarChart3 className="w-4 h-4 text-blue-500" />
              </div>
              <div className="mt-2 text-lg font-bold font-mono text-slate-900">
                {ECOMMERCE_COMPARISON_SUMMARY.averageRating.amazon}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Flipkart: {ECOMMERCE_COMPARISON_SUMMARY.averageRating.flipkart}
              </div>
            </div>
          </div>

          {/* Detailed Narrative Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
                <h3 className="text-sm font-bold text-slate-900">Amazon 6-Month Strategic Positioning</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Backed by robust balance sheet growth (Total Assets expanding to $82.7B+ in 2021), Amazon continues to leverage Prime membership retention and multi-category fulfillment infrastructure across high-density urban corridors.
              </p>
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 space-y-1">
                <div className="font-semibold text-slate-900">Key Balance Sheet Strengths:</div>
                <div>· Cash and Short Term Investments: $9,254M</div>
                <div>· Total Inventory Reserves: $14,038M</div>
                <div>· Total Current Assets: $43,455M</div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-blue-600 inline-block" />
                <h3 className="text-sm font-bold text-slate-900">Flipkart 6-Month Catalog & Market Traction</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Flipkart dominates regional Tier-2 and Tier-3 value segments with competitive festival pricing, aggressive EMI options, and rapid delivery scaling. Catalog analysis indicates high review volume in home appliances and personal electronics.
              </p>
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 space-y-1">
                <div className="font-semibold text-slate-900">Product Dataset Insights:</div>
                <div>· Sample Average Rating: 4.4 / 5.0</div>
                <div>· Top Performing Category: Cooling & Home Appliances</div>
                <div>· Price Accessibility: High concentration under ₹5,000</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 2: Financial Comparison Table */}
      {activeSubTab === 'financials' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 overflow-x-auto">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Amazon Balance Sheet & Financial Growth Metrics (2017–2021)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Exact side-by-side figures parsed from official Amazon financial records
            </p>
          </div>

          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 font-semibold">
                <th className="py-3 pr-4">Balance Sheet Metric</th>
                <th className="py-3 px-3 text-right">2017</th>
                <th className="py-3 px-3 text-right">2018</th>
                <th className="py-3 px-3 text-right">2019</th>
                <th className="py-3 px-3 text-right">2020</th>
                <th className="py-3 px-3 text-right">2021</th>
                <th className="py-3 pl-4">Unit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-mono">
              {AMAZON_FINANCIAL_METRICS.map((row) => (
                <tr key={row.metric} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 pr-4 font-sans font-medium text-slate-800">{row.metric}</td>
                  <td className="py-3 px-3 text-right text-slate-700">${row.y2017.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right text-slate-700">${row.y2018.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right text-slate-700">${row.y2019.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right text-slate-700">${row.y2020.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right font-semibold text-blue-700">${row.y2021.toLocaleString()}</td>
                  <td className="py-3 pl-4 font-sans text-slate-500">{row.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Sub-Tab 3: Raw CSV Data Viewer & Query Inspector */}
      {activeSubTab === 'inspector' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Raw CSV Data Inspector</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Search, filter, and export underlying dataset records
              </p>
            </div>

            <div className="flex items-center gap-3">
              <select
                aria-label="Select dataset for inspection"
                value={selectedDataset}
                onChange={(e) => setSelectedDataset(e.target.value as 'amazon' | 'flipkart')}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 font-medium text-slate-800"
              >
                <option value="amazon">Amazon Balance Sheet CSV</option>
                <option value="flipkart">Flipkart Product CSV</option>
              </select>

              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Search ${selectedDataset === 'amazon' ? 'balance sheet metrics' : 'Flipkart products'}...`}
              className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {selectedDataset === 'amazon' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 font-semibold">
                    <th className="py-3 pr-4">Metric Name</th>
                    <th className="py-3 px-3 text-right">2017</th>
                    <th className="py-3 px-3 text-right">2018</th>
                    <th className="py-3 px-3 text-right">2019</th>
                    <th className="py-3 px-3 text-right">2020</th>
                    <th className="py-3 px-3 text-right">2021</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-mono">
                  {filteredAmazonMetrics.map((m) => (
                    <tr key={m.metric} className="hover:bg-slate-50/60">
                      <td className="py-3 pr-4 font-sans font-medium text-slate-800">{m.metric}</td>
                      <td className="py-3 px-3 text-right text-slate-600">{m.y2017}</td>
                      <td className="py-3 px-3 text-right text-slate-600">{m.y2018}</td>
                      <td className="py-3 px-3 text-right text-slate-600">{m.y2019}</td>
                      <td className="py-3 px-3 text-right text-slate-600">{m.y2020}</td>
                      <td className="py-3 px-3 text-right font-semibold text-slate-900">{m.y2021}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 font-semibold">
                    <th className="py-3 pr-4">Product Name</th>
                    <th className="py-3 px-3">Price</th>
                    <th className="py-3 px-3">Rating</th>
                    <th className="py-3 px-3">Review Title</th>
                    <th className="py-3 px-3">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredFlipkartProducts.map((p, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60">
                      <td className="py-3 pr-4 font-medium text-slate-900 max-w-xs truncate">
                        {p.productName}
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold text-blue-700">{p.price}</td>
                      <td className="py-3 px-3 font-mono">{p.rating} / 5</td>
                      <td className="py-3 px-3 text-slate-700 font-medium">{p.reviewTitle}</td>
                      <td className="py-3 px-3 text-slate-500 max-w-sm truncate">{p.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
