import { Plus, MoreHorizontal, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWatchlist } from '@/hooks/useWatchlist';
import { useStockStore } from '@/stores/stockStore';
import { WatchlistItem } from './WatchlistItem';

export function WatchlistPanel() {
  const {
    watchlists,
    activeWatchlist,
    activeWatchlistId,
    symbols,
    isLoading,
    setActiveWatchlist,
    createWatchlist,
    deleteWatchlist,
  } = useWatchlist();

  const { quotes } = useStockStore();

  const handleCreateWatchlist = async () => {
    const name = prompt('Enter watchlist name:');
    if (name) {
      await createWatchlist(name);
    }
  };

  const handleDeleteWatchlist = async () => {
    if (!activeWatchlistId) return;
    if (confirm('Delete this watchlist?')) {
      await deleteWatchlist(activeWatchlistId);
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Watchlist</span>
          {watchlists.length > 1 && (
            <select
              value={activeWatchlistId ?? ''}
              onChange={(e) => setActiveWatchlist(e.target.value)}
              className="h-7 rounded border bg-background px-2 text-xs"
            >
              {watchlists.map((wl) => (
                <option key={wl.id} value={wl.id}>
                  {wl.name}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={handleCreateWatchlist}
            title="New Watchlist"
          >
            <Plus className="h-4 w-4" />
          </Button>
          {activeWatchlistId && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={handleDeleteWatchlist}
              title="Delete Watchlist"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-auto">
        {isLoading ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            Loading...
          </div>
        ) : symbols.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            No symbols in watchlist.
            <br />
            Search and add symbols to track.
          </div>
        ) : (
          <div className="divide-y">
            {symbols.map((symbol) => (
              <WatchlistItem
                key={symbol}
                symbol={symbol}
                quote={quotes.get(symbol)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
