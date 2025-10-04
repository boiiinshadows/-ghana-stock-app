import { useState } from "react";
import { TrendingUp, TrendingDown, Star, Wifi, WifiOff } from "lucide-react";
import { useStocks, useHealthCheck, useAuth } from "@/hooks/useApi";
import StockCard from "@/components/StockCard";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorDisplay from "@/components/ErrorDisplay";
import AuthModal from "@/components/AuthModal";

type StockStatus = "good" | "caution" | "bad";

interface Stock {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  status: StockStatus;
}

const mockStocks: Stock[] = [
  {
    id: "1",
    symbol: "MTN",
    name: "MTN Ghana",
    price: 0.85,
    change: 0.05,
    changePercent: 6.25,
    status: "good",
  },
  {
    id: "2",
    symbol: "GCB",
    name: "GCB Bank",
    price: 4.20,
    change: -0.10,
    changePercent: -2.33,
    status: "caution",
  },
  {
    id: "3",
    symbol: "CAL",
    name: "CAL Bank",
    price: 0.65,
    change: -0.15,
    changePercent: -18.75,
    status: "bad",
  },
];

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

const Index = () => {
  const [favorites, setFavorites] = useState<number[]>([]);
  const [useApiData, setUseApiData] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // API hooks
  const { data: stocksData, isLoading: stocksLoading, error: stocksError, refetch: refetchStocks } = useStocks();
  const { data: healthData, isLoading: healthLoading } = useHealthCheck();
  const { isAuthenticated, logout } = useAuth();

  const toggleFavorite = (stockId: number) => {
    setFavorites((prev) =>
      prev.includes(stockId) ? prev.filter((fav) => fav !== stockId) : [...prev, stockId]
    );
  };

  const toggleDataSource = () => {
    setUseApiData(!useApiData);
  };

  // Use API data if available and enabled, otherwise use mock data
  const stocks = useApiData && stocksData?.data?.stocks ? stocksData.data.stocks : mockStocks;
  const isLoading = useApiData && stocksLoading;
  const error = useApiData && stocksError;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-600 to-green-600 text-white py-12 px-4">
        <div className="container mx-auto text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-4">
            Ghana Stock Game! 🎮
          </h1>
          <p className="text-lg md:text-xl opacity-90 mb-6">
            See if stocks are going UP ⬆️ or DOWN ⬇️
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <button 
              className="bg-white text-blue-600 px-6 py-3 rounded-lg font-bold text-lg hover:bg-gray-100"
              onClick={() => isAuthenticated ? null : setShowAuthModal(true)}
            >
              My Favorites ⭐ ({favorites.length})
            </button>
            <button 
              className="bg-transparent border-2 border-white text-white px-6 py-3 rounded-lg font-bold text-lg hover:bg-white hover:text-blue-600"
              onClick={toggleDataSource}
            >
              {useApiData ? (
                <>
                  <Wifi className="h-5 w-5 inline mr-2" />
                  Live Data
                </>
              ) : (
                <>
                  <WifiOff className="h-5 w-5 inline mr-2" />
                  Demo Data
                </>
              )}
            </button>
            {isAuthenticated ? (
              <button 
                className="bg-transparent border-2 border-white text-white px-6 py-3 rounded-lg font-bold text-lg hover:bg-white hover:text-blue-600"
                onClick={logout}
              >
                Logout 👋
              </button>
            ) : (
              <button 
                className="bg-transparent border-2 border-white text-white px-6 py-3 rounded-lg font-bold text-lg hover:bg-white hover:text-blue-600"
                onClick={() => setShowAuthModal(true)}
              >
                Sign In 🔐
              </button>
            )}
          </div>
        </div>
      </div>

      {/* API Status */}
      {useApiData && (
        <div className="container mx-auto px-4 mb-6">
          <div className="bg-white shadow-lg rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {healthLoading ? (
                  <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
                ) : healthData?.success ? (
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                ) : (
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                )}
                <span className="font-semibold">
                  {healthLoading ? "Checking API..." : healthData?.success ? "API Connected ✅" : "API Disconnected ❌"}
                </span>
              </div>
              <button 
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                onClick={() => refetchStocks()}
                disabled={stocksLoading}
              >
                {stocksLoading ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stock Cards */}
      <div className="container mx-auto px-4 pb-12">
        {isLoading ? (
          <LoadingSpinner text="Loading Ghana stocks from API..." />
        ) : error ? (
          <ErrorDisplay 
            error={error as Error} 
            onRetry={() => refetchStocks()}
            title="Failed to load stocks"
            description="We couldn't connect to the Ghana Stock API. You can switch to demo data or try again."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {useApiData ? (
              // Render API stocks
              stocks.map((stock) => (
                <StockCard
                  key={stock.stock_id}
                  stock={stock}
                  onToggleFavorite={toggleFavorite}
                  isFavorite={favorites.includes(stock.stock_id)}
                />
              ))
            ) : (
              // Render mock stocks
              mockStocks.map((stock) => (
                <div
                  key={stock.id}
                  className="bg-white shadow-lg rounded-lg overflow-hidden hover:shadow-xl transition-all duration-300 hover:scale-105 relative"
                >
                  {/* Status Indicator Strip */}
                  <div
                    className={`absolute top-0 left-0 right-0 h-2 ${
                      stock.status === "good"
                        ? "bg-green-500"
                        : stock.status === "caution"
                        ? "bg-yellow-500"
                        : "bg-red-500"
                    }`}
                  ></div>

                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-2xl font-bold flex items-center gap-2">
                          {stock.symbol}
                          <span className="text-3xl">{getStatusEmoji(stock.status)}</span>
                        </h3>
                        <p className="text-gray-600 mt-1">
                          {stock.name}
                        </p>
                      </div>
                      <button
                        onClick={() => toggleFavorite(parseInt(stock.id))}
                        className="hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            favorites.includes(parseInt(stock.id))
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-gray-400"
                          }`}
                        />
                      </button>
                    </div>

                    <div className="space-y-4">
                      {/* Price */}
                      <div>
                        <div className="text-3xl font-bold">GH₵ {stock.price.toFixed(2)}</div>
                      </div>

                      {/* Change */}
                      <div
                        className={`flex items-center gap-2 p-3 rounded-lg ${
                          stock.change >= 0 ? "bg-green-100" : "bg-red-100"
                        }`}
                      >
                        {stock.change >= 0 ? (
                          <TrendingUp className="h-6 w-6 text-green-600" />
                        ) : (
                          <TrendingDown className="h-6 w-6 text-red-600" />
                        )}
                        <div className="flex-1">
                          <div
                            className={`text-lg font-bold ${
                              stock.change >= 0 ? "text-green-600" : "text-red-600"
                            }`}
                          >
                            {stock.change >= 0 ? "+" : ""}
                            {stock.changePercent.toFixed(2)}%
                          </div>
                          <div className="text-sm text-gray-600">
                            {stock.change >= 0 ? "Going Up!" : "Going Down!"}
                          </div>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div
                        className={`w-full text-center py-2 text-base font-bold rounded-lg ${
                          stock.status === "good"
                            ? "bg-green-500 text-white"
                            : stock.status === "caution"
                            ? "bg-yellow-500 text-white"
                            : "bg-red-500 text-white"
                        }`}
                      >
                        {getStatusText(stock.status)}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="bg-gray-100 py-8 mt-12">
        <div className="container mx-auto px-4 text-center">
          <p className="text-lg text-gray-600">
            Keep checking your stocks every day! 🌟
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Made simple for everyone • Ghana Stock Market
          </p>
          {useApiData && (
            <p className="text-xs text-gray-500 mt-2">
              Powered by Ghana Stock API • {isAuthenticated ? "Logged in" : "Guest mode"}
            </p>
          )}
        </div>
      </div>

      {/* Auth Modal */}
      <AuthModal 
        isOpen={showAuthModal} 
        onClose={() => setShowAuthModal(false)} 
      />
    </div>
  );
};

export default Index;