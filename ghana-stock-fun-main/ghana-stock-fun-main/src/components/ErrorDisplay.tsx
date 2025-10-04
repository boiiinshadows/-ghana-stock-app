import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorDisplayProps {
  error: Error | null;
  onRetry?: () => void;
  title?: string;
  description?: string;
}

const ErrorDisplay = ({ 
  error, 
  onRetry, 
  title = "Something went wrong", 
  description = "We encountered an error while loading the data." 
}: ErrorDisplayProps) => {
  return (
    <div className="bg-white border border-red-200 rounded-lg p-6">
      <div className="flex items-center gap-2 text-red-600 mb-2">
        <AlertCircle className="h-5 w-5" />
        <h3 className="font-bold text-lg">{title}</h3>
      </div>
      <p className="text-gray-600 mb-4">{description}</p>
      
      {error && (
        <div className="mb-4 p-3 bg-red-50 rounded-md">
          <p className="text-sm text-red-600 font-mono">
            {error.message}
          </p>
        </div>
      )}
      
      {onRetry && (
        <button 
          onClick={onRetry} 
          className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 flex items-center justify-center gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Try Again
        </button>
      )}
    </div>
  );
};

export default ErrorDisplay;