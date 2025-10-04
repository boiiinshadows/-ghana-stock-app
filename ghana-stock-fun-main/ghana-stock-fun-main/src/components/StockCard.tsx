import { useState } from "react";
import { TrendingUp, TrendingDown, Star, AlertCircle } from "lucide-react";
import { Stock } from "@/lib/api";

interface StockCardProps {
  stock: Stock;
  onToggleFavorite?: (stockId: number) => void;
  isFavorite?: boolean;
}

type StockStatus = "good" | "caution" | "bad";

const StockCard = ({ stock, onToggleFavorite, isFavorite = false }: StockCardProps) => {
  const [isLoading, setIsLoading] = useState(false);

  // Calculate stock status based on price change (mock logic for now)
  const getStockStatus = (): StockStatus => {
    const price = stock.current_price || stock.last_price || 0;
    
    if (price > 3) return "good";
    if (price > 1) return "caution";
    return "bad";
  };

  const status = getStockStatus();

  const getStatusEmoji = (status: StockStatus) => {
    switch (status) {
      case "good":
        return "😊";
      case "caution":
        return "😐";
      case "bad":
        return "😢";
    }
  };

  const getStatusText = (status: StockStatus) => {
    switch (status) {
      case "good":
        return "Safe to Buy! 🎉";
      case "caution":
        return "Watch Carefully 👀";
      case "bad":
        return "Be Careful! ⚠️";
    }
  };

  const handleToggleFavorite = async () => {
    if (onToggleFavorite) {
      setIsLoading(true);
      try {
        await onToggleFavorite(stock.stock_id);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const price = stock.current_price || stock.last_price || 0;
  const change = 0; // Mock change for now
  const changePercent = 0; // Mock change percent for now

  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden hover:shadow-xl transition-all duration-300 hover:scale-105 relative">
      {/* Status Indicator Strip */}
      <div
        className={`absolute top-0 left-0 right-0 h-2 ${
          status === "good"
            ? "bg-green-500"
            : status === "caution"
            ? "bg-yellow-500"
            : "bg-red-500"
        }`}
      ></div>

      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h3 className="text-2xl font-bold flex items-center gap-2">
              {stock.ticker}
              <span className="text-3xl">{getStatusEmoji(status)}</span>
            </h3>
            <p className="text-gray-600 mt-1">
              {stock.company_name}
            </p>
            {stock.sector && (
              <span className="inline-block bg-gray-200 text-gray-700 px-2 py-1 rounded text-sm mt-2">
                {stock.sector}
              </span>
            )}
          </div>
          <button
            onClick={handleToggleFavorite}
            disabled={isLoading}
            className="hover:scale-110 transition-transform"
          >
            <Star
              className={`h-5 w-5 ${
                isFavorite
                  ? "fill-yellow-400 text-yellow-400"
                  : "text-gray-400"
              }`}
            />
          </button>
        </div>

        <div className="space-y-4">
          {/* Price */}
          <div>
            <div className="text-3xl font-bold">GH₵ {price.toFixed(2)}</div>
            {stock.listed_date && (
              <div className="text-sm text-gray-500">
                Listed: {new Date(stock.listed_date).toLocaleDateString()}
              </div>
            )}
          </div>

          {/* Change (Mock for now) */}
          <div
            className={`flex items-center gap-2 p-3 rounded-lg ${
              change >= 0 ? "bg-green-100" : "bg-red-100"
            }`}
          >
            {change >= 0 ? (
              <TrendingUp className="h-6 w-6 text-green-600" />
            ) : (
              <TrendingDown className="h-6 w-6 text-red-600" />
            )}
            <div className="flex-1">
              <div
                className={`text-lg font-bold ${
                  change >= 0 ? "text-green-600" : "text-red-600"
                }`}
              >
                {change >= 0 ? "+" : ""}
                {changePercent.toFixed(2)}%
              </div>
              <div className="text-sm text-gray-600">
                {change >= 0 ? "Going Up!" : "Going Down!"}
              </div>
            </div>
          </div>

          {/* Status Badge */}
          <div
            className={`w-full text-center py-2 text-base font-bold rounded-lg ${
              status === "good"
                ? "bg-green-500 text-white"
                : status === "caution"
                ? "bg-yellow-500 text-white"
                : "bg-red-500 text-white"
            }`}
          >
            {getStatusText(status)}
          </div>

          {/* API Data Indicator */}
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <AlertCircle className="h-3 w-3" />
            <span>Live from Ghana Stock API</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StockCard;