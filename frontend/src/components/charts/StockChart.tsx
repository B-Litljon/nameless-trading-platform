import { useEffect, useRef } from 'react';
import { createChart, ColorType, IChartApi, ISeriesApi } from 'lightweight-charts';
import { OHLCV, TimeSeriesPoint } from '@/types/stock.types';

interface StockChartProps {
  data: OHLCV[];
  sma?: TimeSeriesPoint[];
  colors?: {
    backgroundColor?: string;
    textColor?: string;
    upColor?: string;
    downColor?: string;
  };
}

export function StockChart({ 
  data, 
  sma,
  colors = {
    backgroundColor: 'transparent',
    textColor: '#A1A1AA', // Tailwind zinc-400
    upColor: '#22c55e',   // Tailwind green-500
    downColor: '#ef4444', // Tailwind red-500
  } 
}: StockChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const smaSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    // 1. Initialize Chart
    const handleResize = () => {
      chartRef.current?.applyOptions({ width: chartContainerRef.current?.clientWidth });
    };

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: colors.backgroundColor },
        textColor: colors.textColor,
      },
      width: chartContainerRef.current.clientWidth,
      height: 400,
      grid: {
        vertLines: { color: 'rgba(42, 46, 57, 0.2)' },
        horzLines: { color: 'rgba(42, 46, 57, 0.2)' },
      },
      timeScale: {
        borderColor: 'rgba(197, 203, 206, 0.2)',
        timeVisible: true,
      },
      rightPriceScale: {
        borderColor: 'rgba(197, 203, 206, 0.2)',
      },
    });

    // 2. Add Candlestick Series
    const candlestickSeries = chart.addCandlestickSeries({
      upColor: colors.upColor,
      downColor: colors.downColor,
      borderVisible: false,
      wickUpColor: colors.upColor,
      wickDownColor: colors.downColor,
    });
    candlestickSeriesRef.current = candlestickSeries;

    // 3. Add SMA Line (Optional)
    const smaSeries = chart.addLineSeries({
      color: '#3b82f6', // Blue-500
      lineWidth: 2,
    });
    smaSeriesRef.current = smaSeries;

    chartRef.current = chart;

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, []); 

  // 4. Update Data
  useEffect(() => {
    if (!candlestickSeriesRef.current || !data.length) return;

    // Sort and format data for Lightweight Charts
    const chartData = [...data]
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .map((d) => ({
        time: d.timestamp.split('T')[0], // YYYY-MM-DD
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close,
      }));

    candlestickSeriesRef.current.setData(chartData as any);
    
    if (smaSeriesRef.current && sma) {
        const smaData = [...sma]
            .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
            .map(d => ({
                time: d.timestamp.split('T')[0],
                value: d.value
            }));
        smaSeriesRef.current.setData(smaData as any);
    }
    
    chartRef.current?.timeScale().fitContent();

  }, [data, sma]);

  return <div ref={chartContainerRef} className="w-full h-[400px]" />;
}