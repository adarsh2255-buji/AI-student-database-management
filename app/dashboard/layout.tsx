import AiAssistant from '@/app/components/AiAssistant';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen">
      {/* Your existing navigation/sidebar would go here */}
      
      <main>
        {children}
      </main>

      {/* 🚀 DROP THE AI RIGHT HERE */}
      <AiAssistant />
    </div>
  );
}