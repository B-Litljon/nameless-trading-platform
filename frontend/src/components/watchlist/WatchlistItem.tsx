import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatPercent, cn } from '@/lib/utils';
import { useWatchlist } from '@/hooks/useWatchlist';
import type { Quote } from '@/types/stock.types';

interface WatchlistItemProps {
  symbol: string;
  quote?: Quote;
}

export function WatchlistItem({ symbol, quote }: WatchlistItemProps) {
  const { removeFromWatchlist } = useWatchlist();

  const handleRemove = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await removeFromWatchlist(symbol);
  };

  const isPositive = (quote?.changePercent ?? 0) >= 0;

  return (
    <Link
      to={`/stock/${symbol}`}
      className="group flex items-center justify-between px-3 py-2 hover:bg-secondary/50 transition-colors"
    >
      <div className="flex flex-col">
        <span className="font-mono font-semibold text-sm">{symbol}</span>
        {quote && (
          <span className="text-xs text-muted-foreground">
            {formatCurrency(quote.price)}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {quote && (
          <div className="flex flex-col items-end">
            <span
              className={cn(
                'text-sm font-medium font-tabular',
                isPositive ? 'text-bullish' : 'text-bearish'
              )}
            >
              {isPositive ? '+' : ''}
              {formatPercent(quote.changePercent)}
            </span>
            <span
              className={cn(
                'text-xs font-tabular',
                isPositive ? 'text-bullish' : 'text-bearish'
              )}
            >
              {isPositive ? '+' : ''}
              {formatCurrency(quote.change)}
            </span>
          </div>
        )}

        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={handleRemove}
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
    </Link>
  );
}
