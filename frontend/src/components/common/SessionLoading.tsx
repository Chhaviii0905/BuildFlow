import { LoaderCircle } from "lucide-react";

function SessionLoading() {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8f7ff]">
            <div className="flex flex-col items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#302b79] flex items-center justify-center shadow-lg">
                    <span className="text-white text-2xl font-bold">B</span>
                </div>

                <LoaderCircle className="w-7 h-7 text-[#4940a9] animate-spin" />

                <p className="text-sm text-gray-600">
                    Restoring your BuildFlow session...
                </p>
            </div>
        </div>
    );
}

export default SessionLoading;