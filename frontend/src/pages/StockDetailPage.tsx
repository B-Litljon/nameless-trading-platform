import { useParams } from 'react-router-dom';
import { Star, StarOff, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useStockData } from '@/hooks/useStockData';
import { useWatchlist } from '@/hooks/useWatchlist';
import { formatCurrency, formatPercent, formatCompactNumber, formatVolume, cn } from '@/lib/utils';
import { PERIODS, INDICATORS } from '@/lib/constants';
import { useStockStore } from '@/stores/stockStore';
import { StockChart } from '@/components/charts/StockChart';

export function StockDetailPage() {
  const { symbol } = useParams<{ symbol: string }>();
  const normalizedSymbol = symbol?.toUpperCase() ?? '';

  const {
    quote,
    history,
    fundamentals,
    technical,
    isLoading,
    errors,
    refresh,
  } = useStockData({
    symbol: normalizedSymbol,
    autoRefresh: true,
    fetchTechnical: true,
    fetchFundamentals: true,
  });

  const {
    isSymbolInWatchlist,
    addToWatchlist,
    removeFromWatchlist,
  } = useWatchlist();

  const {
    selectedPeriod,
    selectedIndicators,
    setPeriod,
    toggleIndicator,
  } = useStockStore();

  const isInWatchlist = isSymbolInWatchlist(normalizedSymbol);
  const isPositive = (quote?.changePercent ?? 0) >= 0;

  const handleWatchlistToggle = async () => {
    if (isInWatchlist) {
      await removeFromWatchlist(normalizedSymbol);
    } else {
      await addToWatchlist(normalizedSymbol);
    }
  };

  if (!symbol) {
    return <div>Invalid symbol</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold font-mono">{normalizedSymbol}</h1>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleWatchlistToggle}
              title={isInWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
            >
              {isInWatchlist ? (
                <Star className="h-5 w-5 fill-yellow-500 text-yellow-500" />
              ) : (
                <StarOff className="h-5 w-5" />
              )}
            </Button>
          </div>
          {fundamentals && (
            <p className="text-muted-foreground">{fundamentals.name}</p>
          )}
        </div>

        {/* Price */}
        <div className="text-right">
          {isLoading.quote ? (
            <div className="animate-pulse">
              <div className="h-8 w-32 bg-muted rounded mb-1" />
              <div className="h-5 w-24 bg-muted rounded" />
            </div>
          ) : quote ? (
            <>
              <div className="text-3xl font-bold font-tabular">
                {formatCurrency(quote.price)}
              </div>
              <div
                className={cn(
                  'text-lg font-tabular',
                  isPositive ? 'text-bullish' : 'text-bearish'
                )}
              >
                {isPositive ? '+' : ''}
                {formatCurrency(quote.change)} ({formatPercent(quote.changePercent)})
              </div>
            </>
          ) : errors.quote ? (
            <div className="text-destructive">{errors.quote}</div>
          ) : null}

          <Button
            variant="ghost"
            size="sm"
            onClick={refresh}
            className="mt-2"
            disabled={isLoading.quote}
          >
            <RefreshCw className={cn('h-4 w-4 mr-1', isLoading.quote && 'animate-spin')} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Period Selector */}
      <div className="flex items-center gap-2">
        {PERIODS.map((period) => (
          <Button
            key={period.value}
            variant={selectedPeriod === period.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setPeriod(period.value)}
          >
            {period.label}
          </Button>
        ))}
      </div>

      {/* Chart */}
      <Card>
        <CardContent className="p-4">
          {isLoading.history ? (
            <div className="h-96 flex items-center justify-center">
              <div className="animate-pulse text-muted-foreground">Loading chart data...</div>
            </div>
          ) : errors.history ? (
            <div className="h-96 flex items-center justify-center">
              <div className="text-destructive">{errors.history}</div>
            </div>
          ) : history?.candles && history.candles.length > 0 ? (
            <StockChart
              candles={history.candles}
              smaData={technical?.indicators?.sma?.series}
              symbol={normalizedSymbol}
              height={384}
              showVolume={true}
              showSMA={selectedIndicators.includes('sma')}
            />
          ) : (
            <div className="h-96 flex items-center justify-center">
              <div className="text-muted-foreground">No chart data available</div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Indicators Toggle */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-sm font-medium mr-2">Indicators:</span>
        {INDICATORS.map((indicator) => (
          <Button
            key={indicator.value}
            variant={selectedIndicators.includes(indicator.value) ? 'default' : 'outline'}
            size="sm"
            onClick={() => toggleIndicator(indicator.value)}
            title={indicator.description}
          >
            {indicator.label}
          </Button>
        ))}
      </div>

      {/* Data Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Technical Indicators */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Technical Indicators</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading.technical ? (
              <div className="animate-pulse space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-6 bg-muted rounded" />
                ))}
              </div>
            ) : technical?.indicators ? (
              <>
                {technical.indicators.rsi && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">RSI ({technical.indicators.rsi.period})</span>
                    <span className={cn(
                      'font-tabular font-medium',
                      technical.indicators.rsi.signal === 'OVERSOLD' && 'text-bullish',
                      technical.indicators.rsi.signal === 'OVERBOUGHT' && 'text-bearish'
                    )}>
                      {technical.indicators.rsi.current.toFixed(2)}
                      <span className="text-xs ml-1 text-muted-foreground">
                        ({technical.indicators.rsi.signal})
                      </span>
                    </span>
                  </div>
                )}
                {technical.indicators.macd && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">MACD</span>
                    <span className={cn(
                      'font-tabular font-medium',
                      technical.indicators.macd.trend === 'BULLISH' ? 'text-bullish' : 'text-bearish'
                    )}>
                      {technical.indicators.macd.current.histogram.toFixed(2)}
                      <span className="text-xs ml-1 text-muted-foreground">
                        ({technical.indicators.macd.trend})
                      </span>
                    </span>
                  </div>
                )}
                {technical.indicators.bollinger && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">BB Upper</span>
                      <span className="font-tabular">
                        {formatCurrency(technical.indicators.bollinger.current.upper)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">BB Lower</span>
                      <span className="font-tabular">
                        {formatCurrency(technical.indicators.bollinger.current.lower)}
                      </span>
                    </div>
                  </>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Select indicators above</p>
            )}
          </CardContent>
        </Card>

        {/* Fundamentals */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Key Statistics</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading.fundamentals ? (
              <div className="animate-pulse grid grid-cols-2 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-6 bg-muted rounded" />
                ))}
              </div>
            ) : fundamentals ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Market Cap</span>
                  <p className="font-tabular font-medium">
                    {formatCompactNumber(fundamentals.marketCap)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">P/E Ratio</span>
                  <p className="font-tabular font-medium">
                    {fundamentals.peRatio?.toFixed(2) ?? '-'}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">EPS</span>
                  <p className="font-tabular font-medium">
                    {fundamentals.eps ? formatCurrency(fundamentals.eps) : '-'}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">52W High</span>
                  <p className="font-tabular font-medium">
                    {formatCurrency(fundamentals.fiftyTwoWeekHigh)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">52W Low</span>
                  <p className="font-tabular font-medium">
                    {formatCurrency(fundamentals.fiftyTwoWeekLow)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Avg Volume</span>
                  <p className="font-tabular font-medium">
                    {formatVolume(fundamentals.averageVolume)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Dividend Yield</span>
                  <p className="font-tabular font-medium">
                    {fundamentals.dividendYield
                      ? formatPercent(fundamentals.dividendYield * 100)
                      : '-'}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Beta</span>
                  <p className="font-tabular font-medium">
                    {fundamentals.beta?.toFixed(2) ?? '-'}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Sector</span>
                  <p className="font-medium truncate" title={fundamentals.sector}>
                    {fundamentals.sector ?? '-'}
                  </p>
                </div>
              </div>
            ) : errors.fundamentals ? (
              <p className="text-sm text-destructive">{errors.fundamentals}</p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
