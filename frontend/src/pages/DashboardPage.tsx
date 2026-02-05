import { useState, useEffect, useCallback } from 'react';
import { Search, TrendingUp, TrendingDown, RefreshCw, Clock, Activity } from 'lucide-react';
import { StockChart } from '@/components/charts/StockChart';
import { useChartData } from '@/hooks/useChartData';
import { stockService } from '@/services/stock.service';
import { cn } from '@/lib/utils';
import type { Period, Interval } from '@/types/stock.types';

// Default symbol to load on startup
const DEFAULT_SYMBOL = 'NVDA';

interface SearchResult {
  symbol: string;
  name: string;
}

export function DashboardPage() {
  // Current symbol state
  const [symbol, setSymbol] = useState(DEFAULT_SYMBOL);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  
  // Chart options
  const [period, setPeriod] = useState<Period>('1y');
  const [interval, setInterval] = useState<Interval>('1d');

  // Fetch chart data using custom hook
  const { data, isLoading, error, refetch } = useChartData(symbol, {
    period,
    interval,
    smaPeriod: 20,
  });

  // Search handler with debounce
  const handleSearch = useCallback(async (query: string) => {
    if (query.length < 1) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const result = await stockService.search(query);
      if (result.success) {
        setSearchResults(result.data);
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      handleSearch(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, handleSearch]);

  // Select symbol from search
  const selectSymbol = (selected: SearchResult) => {
    setSymbol(selected.symbol);
    setSearchQuery('');
    setSearchResults([]);
    setShowResults(false);
  };

  // Period selector options
  const periodOptions: { value: Period; label: string }[] = [
    { value: '1mo', label: '1M' },
    { value: '3mo', label: '3M' },
    { value: '6mo', label: '6M' },
    { value: '1y', label: '1Y' },
    { value: '2y', label: '2Y' },
    { value: '5y', label: '5Y' },
  ];

  // Format helpers
  const formatPrice = (price: number) => price.toFixed(2);
  const formatPercent = (pct: number) => `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
  const formatVolume = (vol: number) => {
    if (vol >= 1e9) return `${(vol / 1e9).toFixed(2)}B`;
    if (vol >= 1e6) return `${(vol / 1e6).toFixed(2)}M`;
    if (vol >= 1e3) return `${(vol / 1e3).toFixed(1)}K`;
    return vol.toString();
  };

  const quote = data.quote;
  const isPositive = quote ? quote.change >= 0 : true;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-100">
      {/* Top Header Bar */}
      <header className="border-b border-gray-800 bg-[#0f0f0f]">
        <div className="flex items-center justify-between px-4 py-3">
          {/* Logo / Title */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Activity className="h-6 w-6 text-amber-500" />
              <span className="text-lg font-bold tracking-tight">NEXUS</span>
            </div>
            <span className="text-xs text-gray-500 font-mono">TERMINAL</span>
          </div>

          {/* Search Bar */}
          <div className="relative w-96">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowResults(true);
                }}
                onFocus={() => setShowResults(true)}
                placeholder="Search symbol (e.g., AAPL, MSFT)..."
                className="w-full bg-[#1a1a1a] border border-gray-700 rounded-md py-2 pl-10 pr-4 text-sm font-mono focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/50 placeholder:text-gray-600"
              />
              {isSearching && (
                <RefreshCw className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 animate-spin" />
              )}
            </div>

            {/* Search Results Dropdown */}
            {showResults && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-[#1a1a1a] border border-gray-700 rounded-md shadow-xl z-50 max-h-64 overflow-auto">
                {searchResults.map((result) => (
                  <button
                    key={result.symbol}
                    onClick={() => selectSymbol(result)}
                    className="w-full px-4 py-2 text-left hover:bg-gray-800 flex items-center justify-between group"
                  >
                    <div>
                      <span className="font-mono font-semibold text-amber-400">{result.symbol}</span>
                      <span className="ml-2 text-sm text-gray-400 truncate">{result.name}</span>
                    </div>
                    <span className="text-xs text-gray-600 group-hover:text-gray-400">Enter to select</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Time / Status */}
          <div className="flex items-center gap-4 text-xs text-gray-500 font-mono">
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>{new Date().toLocaleTimeString()}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span>LIVE</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex">
        {/* Sidebar - Watchlist Area */}
        <aside className="w-64 border-r border-gray-800 bg-[#0f0f0f] min-h-[calc(100vh-57px)]">
          <div className="p-4">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Watchlist
            </h3>
            {/* Watchlist items would go here */}
            <div className="space-y-1">
              {['NVDA', 'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA'].map((sym) => (
                <button
                  key={sym}
                  onClick={() => setSymbol(sym)}
                  className={cn(
                    "w-full px-3 py-2 rounded text-left font-mono text-sm flex items-center justify-between transition-colors",
                    symbol === sym 
                      ? "bg-amber-500/10 text-amber-400 border border-amber-500/30" 
                      : "hover:bg-gray-800 text-gray-300"
                  )}
                >
                  <span>{sym}</span>
                  {symbol === sym && <Activity className="h-3 w-3" />}
                </button>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-gray-800">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Quick Actions
              </h3>
              <div className="space-y-2 text-xs text-gray-400">
                <p className="flex items-center gap-2">
                  <kbd className="px-1.5 py-0.5 bg-gray-800 rounded text-gray-300">/</kbd>
                  <span>Search</span>
                </p>
                <p className="flex items-center gap-2">
                  <kbd className="px-1.5 py-0.5 bg-gray-800 rounded text-gray-300">R</kbd>
                  <span>Refresh</span>
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Chart Area */}
        <main className="flex-1 p-4">
          {/* Symbol Header */}
          <div className="mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                {/* Symbol & Price */}
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-3xl font-bold font-mono text-amber-400">{symbol}</h1>
                    {quote && (
                      <>
                        <span className="text-3xl font-bold font-mono">
                          ${formatPrice(quote.price)}
                        </span>
                        <div className={cn(
                          "flex items-center gap-1 px-2 py-1 rounded font-mono text-sm",
                          isPositive ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"
                        )}>
                          {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                          <span>{formatPercent(quote.changePercent)}</span>
                        </div>
                      </>
                    )}
                  </div>
                  {quote && (
                    <div className="flex items-center gap-4 mt-1 text-xs text-gray-500 font-mono">
                      <span>Open: ${formatPrice(quote.open)}</span>
                      <span>High: ${formatPrice(quote.high)}</span>
                      <span>Low: ${formatPrice(quote.low)}</span>
                      <span>Vol: {formatVolume(quote.volume)}</span>
                      <span className={cn(
                        "px-1.5 py-0.5 rounded text-[10px]",
                        quote.marketState === 'REGULAR' ? "bg-green-500/20 text-green-400" :
                        quote.marketState === 'PRE' ? "bg-yellow-500/20 text-yellow-400" :
                        quote.marketState === 'POST' ? "bg-blue-500/20 text-blue-400" :
                        "bg-gray-500/20 text-gray-400"
                      )}>
                        {quote.marketState}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Period Selector & Refresh */}
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-[#1a1a1a] rounded-md border border-gray-700 p-0.5">
                  {periodOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setPeriod(opt.value)}
                      className={cn(
                        "px-3 py-1.5 text-xs font-mono rounded transition-colors",
                        period === opt.value
                          ? "bg-amber-500 text-black font-semibold"
                          : "text-gray-400 hover:text-white"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={refetch}
                  disabled={isLoading}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-md transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
                </button>
              </div>
            </div>
          </div>

          {/* Chart Container */}
          <div className="bg-[#0f0f0f] border border-gray-800 rounded-lg overflow-hidden">
            {isLoading && data.candles.length === 0 ? (
              <div className="h-[500px] flex items-center justify-center">
                <div className="text-center">
                  <RefreshCw className="h-8 w-8 text-amber-500 animate-spin mx-auto mb-3" />
                  <p className="text-gray-500 font-mono text-sm">Loading {symbol} data...</p>
                </div>
              </div>
            ) : error ? (
              <div className="h-[500px] flex items-center justify-center">
                <div className="text-center">
                  <p className="text-red-400 font-mono mb-2">Error loading chart</p>
                  <p className="text-gray-500 text-sm">{error}</p>
                  <button
                    onClick={refetch}
                    className="mt-4 px-4 py-2 bg-amber-500 text-black rounded font-semibold text-sm hover:bg-amber-400"
                  >
                    Retry
                  </button>
                </div>
              </div>
            ) : (
              <StockChart
                candles={data.candles}
                smaData={data.sma}
                symbol={symbol}
                height={500}
                showVolume={true}
                showSMA={true}
              />
            )}
          </div>

          {/* Bottom Stats Panel */}
          {quote && (
            <div className="mt-4 grid grid-cols-4 gap-4">
              <div className="bg-[#0f0f0f] border border-gray-800 rounded-lg p-4">
                <p className="text-xs text-gray-500 font-mono uppercase">Prev Close</p>
                <p className="text-lg font-mono font-semibold">${formatPrice(quote.previousClose)}</p>
              </div>
              <div className="bg-[#0f0f0f] border border-gray-800 rounded-lg p-4">
                <p className="text-xs text-gray-500 font-mono uppercase">Day Range</p>
                <p className="text-lg font-mono font-semibold">
                  ${formatPrice(quote.low)} - ${formatPrice(quote.high)}
                </p>
              </div>
              <div className="bg-[#0f0f0f] border border-gray-800 rounded-lg p-4">
                <p className="text-xs text-gray-500 font-mono uppercase">Volume</p>
                <p className="text-lg font-mono font-semibold">{formatVolume(quote.volume)}</p>
              </div>
              <div className="bg-[#0f0f0f] border border-gray-800 rounded-lg p-4">
                <p className="text-xs text-gray-500 font-mono uppercase">Change</p>
                <p className={cn(
                  "text-lg font-mono font-semibold",
                  isPositive ? "text-green-400" : "text-red-400"
                )}>
                  {quote.change >= 0 ? '+' : ''}${formatPrice(quote.change)}
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
