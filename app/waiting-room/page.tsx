export default function WaitingRoom() {
  return (
    <div className="min-h-screen bg-blue-50 flex flex-col items-center justify-center p-4 text-center">
      <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md">
        <div className="w-16 h-16 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">⏳</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-800">Application Pending</h1>
        <p className="text-gray-600 mt-3">
          Your registration has been sent to the center. You will receive a WhatsApp message once the admin approves your account.
        </p>
        <button className="mt-6 text-blue-600 font-medium hover:underline">
          Contact Support
        </button>
      </div>
    </div>
  );
}