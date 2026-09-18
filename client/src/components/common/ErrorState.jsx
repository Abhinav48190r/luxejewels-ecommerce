import { AlertCircle } from 'lucide-react';

const ErrorState = ({
  title = 'Something went wrong',
  message = 'Please try again later.',
  onRetry
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center">
      <div className="p-4 bg-red-50 rounded-full mb-4">
        <AlertCircle size={48} className="text-red-500" />
      </div>
      <h3 className="text-xl font-semibold text-charcoal-800 mb-2">{title}</h3>
      <p className="text-gray-600 mb-6 max-w-md">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-6 py-3 bg-charcoal-800 text-white rounded-lg hover:bg-charcoal-900 transition-colors"
        >
          Try Again
        </button>
      )}
    </div>
  );
};

export default ErrorState;