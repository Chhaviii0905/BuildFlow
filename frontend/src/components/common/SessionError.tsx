import { RefreshCw, WifiOff } from "lucide-react";

interface SessionErrorProps {
  message: string;
  onRetry: () => void;
}


function SessionError({ message, onRetry }: SessionErrorProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f7ff] px-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-gray-200 shadow-lg p-8 text-center">
        <div className="w-14 h-14 mx-auto rounded-full bg-red-50 flex items-center justify-center">
          <WifiOff className="w-7 h-7 text-red-500" />
        </div>

        <h2 className="mt-5 text-xl font-semibold text-gray-800">
          Connection unavailable
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          {message}
        </p>

        <button
          type="button"
          onClick={onRetry}
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-[#302b79] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#4940a9]"
        >
          <RefreshCw className="w-4 h-4" />
          Try again
        </button>
      </div>
    </div>
  );
}

export default SessionError;
