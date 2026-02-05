import { useEffect, useRef, useCallback, useState } from 'react';
import {
  createChart,
  IChartApi,
  ISeriesApi,
  CandlestickData,
  LineData,
  Time,
  CrosshairMode,
  ColorType,
} from 'lightweight-charts';
import { CHART_COLORS } from '@/lib/constants';
import type { OHLCV, TimeSeriesPoint } from '@/types/stock.types';

interface StockChartProps {
  candles: OHLCV[];
  smaData?: TimeSeriesPoint[];
  symbol: string;
  height?: number;
  showVolume?: boolean;
  showSMA?: boolean;
}

interface ChartLegendData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  sma?: number;
}

export function StockChart({
  candles,
  smaData,
  symbol,
  height = 500,
  showVolume = true,
  showSMA = true,
}: StockChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const smaSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  
  const [legendData, setLegendData] = useState<ChartLegendData | null>(null);

  // Convert OHLCV to lightweight-charts format
  const formatCandleData = useCallback((data: OHLCV[]): CandlestickData[] => {
    return data.map((candle) => ({
      time: candle.timestamp.split('T')[0] as Time,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
    }));
  }, []);

  // Convert volume data with colors
  const formatVolumeData = useCallback((data: OHLCV[]) => {
    return data.map((candle) => ({
      time: candle.timestamp.split('T')[0] as Time,
      value: candle.volume,
      color: candle.close >= candle.open 
        ? 'rgba(34, 197, 94, 0.5)'  // bullish - green
        : 'rgba(239, 68, 68, 0.5)', // bearish - red
    }));
  }, []);

  // Convert SMA data
  const formatSMAData = useCallback((data: TimeSeriesPoint[]): LineData[] => {
    return data.map((point) => ({
      time: point.timestamp.split('T')[0] as Time,
      value: point.value,
    }));
  }, []);

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Create chart with dark theme
    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: height,
      layout: {
        background: { type: ColorType.Solid, color: '#0f0f0f' },
        textColor: CHART_COLORS.text,
        fontFamily: "'JetBrains Mono', monospace",
      },
      grid: {
        vertLines: { color: '#1f1f1f' },
        horzLines: { color: '#1f1f1f' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: CHART_COLORS.crosshair,
          width: 1,
          style: 2,
          labelBackgroundColor: '#2d2d2d',
        },
        horzLine: {
          color: CHART_COLORS.crosshair,
          width: 1,
          style: 2,
          labelBackgroundColor: '#2d2d2d',
        },
      },
      timeScale: {
        borderColor: '#2d2d2d',
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: '#2d2d2d',
        scaleMargins: {
          top: 0.1,
          bottom: showVolume ? 0.2 : 0.1,
        },
      },
    });

    // Create candlestick series
    const candleSeries = chart.addCandlestickSeries({
      upColor: CHART_COLORS.bullish,
      downColor: CHART_COLORS.bearish,
      borderUpColor: CHART_COLORS.bullish,
      borderDownColor: CHART_COLORS.bearish,
      wickUpColor: CHART_COLORS.bullish,
      wickDownColor: CHART_COLORS.bearish,
    });

    // Create volume series if enabled
    let volumeSeries: ISeriesApi<'Histogram'> | null = null;
    if (showVolume) {
      volumeSeries = chart.addHistogramSeries({
        color: CHART_COLORS.volume,
        priceFormat: {
          type: 'volume',
        },
        priceScaleId: 'volume',
      });

      chart.priceScale('volume').applyOptions({
        scaleMargins: {
          top: 0.85,
          bottom: 0,
        },
      });
    }

    // Create SMA line series if enabled
    let smaSeries: ISeriesApi<'Line'> | null = null;
    if (showSMA) {
      smaSeries = chart.addLineSeries({
        color: CHART_COLORS.sma,
        lineWidth: 2,
        crosshairMarkerVisible: true,
        crosshairMarkerRadius: 4,
        title: 'SMA 20',
      });
    }

    // Handle crosshair move for legend
    chart.subscribeCrosshairMove((param) => {
      if (!param.time || !param.seriesData) {
        setLegendData(null);
        return;
      }

      const candleData = param.seriesData.get(candleSeries) as CandlestickData | undefined;
      const volumeData = volumeSeries 
        ? param.seriesData.get(volumeSeries) as { value: number } | undefined
        : undefined;
      const smaDataPoint = smaSeries
        ? param.seriesData.get(smaSeries) as LineData | undefined
        : undefined;

      if (candleData) {
        setLegendData({
          time: param.time as string,
          open: candleData.open,
          high: candleData.high,
          low: candleData.low,
          close: candleData.close,
          volume: volumeData?.value ?? 0,
          sma: smaDataPoint?.value,
        });
      }
    });

    // Store refs
    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;
    smaSeriesRef.current = smaSeries;

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };

    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      volumeSeriesRef.current = null;
      smaSeriesRef.current = null;
    };
  }, [height, showVolume, showSMA]);

  // Update data when candles change
  useEffect(() => {
    if (!candleSeriesRef.current || candles.length === 0) return;

    const formattedCandles = formatCandleData(candles);
    candleSeriesRef.current.setData(formattedCandles);

    if (volumeSeriesRef.current && showVolume) {
      const formattedVolume = formatVolumeData(candles);
      volumeSeriesRef.current.setData(formattedVolume);
    }

    // Fit content
    if (chartRef.current) {
      chartRef.current.timeScale().fitContent();
    }
  }, [candles, formatCandleData, formatVolumeData, showVolume]);

  // Update SMA data when it changes
  useEffect(() => {
    if (!smaSeriesRef.current || !smaData || !showSMA) return;

    const formattedSMA = formatSMAData(smaData);
    smaSeriesRef.current.setData(formattedSMA);
  }, [smaData, formatSMAData, showSMA]);

  // Format numbers for display
  const formatPrice = (value: number) => value.toFixed(2);
  const formatVolume = (value: number) => {
    if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(2)}K`;
    return value.toFixed(0);
  };

  return (
    <div className="relative w-full">
      {/* Chart Legend Overlay */}
      <div className="absolute top-2 left-2 z-10 font-mono text-xs">
        <div className="flex items-center gap-4 text-gray-400">
          <span className="text-amber-400 font-semibold">{symbol}</span>
          {legendData ? (
            <>
              <span>O <span className="text-white">{formatPrice(legendData.open)}</span></span>
              <span>H <span className="text-white">{formatPrice(legendData.high)}</span></span>
              <span>L <span className="text-white">{formatPrice(legendData.low)}</span></span>
              <span>C <span className={legendData.close >= legendData.open ? 'text-green-400' : 'text-red-400'}>
                {formatPrice(legendData.close)}
              </span></span>
              {legendData.volume > 0 && (
                <span>Vol <span className="text-indigo-400">{formatVolume(legendData.volume)}</span></span>
              )}
              {legendData.sma !== undefined && showSMA && (
                <span>SMA <span className="text-amber-400">{formatPrice(legendData.sma)}</span></span>
              )}
            </>
          ) : (
            <span className="text-gray-500">Hover over chart for details</span>
          )}
        </div>
      </div>

      {/* Chart Container */}
      <div ref={chartContainerRef} className="w-full" />

      {/* SMA Legend */}
      {showSMA && smaData && smaData.length > 0 && (
        <div className="absolute bottom-12 left-2 z-10">
          <div className="flex items-center gap-2 text-xs">
            <div className="w-3 h-0.5 bg-amber-500" />
            <span className="text-amber-500 font-mono">SMA 20</span>
          </div>
        </div>
      )}
    </div>
  );
}
