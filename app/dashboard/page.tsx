import { StatsCards } from "@/components/StatsCards";
import { ProductList } from "@/components/ProductList";
import { OrderForm } from "@/components/OrderForm";
import { ActivityFeed } from "@/components/ActivityFeed";
import { UserBar } from "@/components/UserBar";
import { AdminOnly } from "@/components/AdminOnly";

export default function DashboardPage() {
  return (
    <main className="min-h-screen text-black py-8 px-4 sm:px-6 lg:px-8">
    <div className="mx-auto my-4 max-w-6xl rounded-2xl bg-white p-6 shadow-sm">

        <header className="flex items-center justify-between border-b border-gray-200 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-sm text-gray-500">
              Məhsullar, sifarişlər və fəaliyyət tarixçəsi
            </p>
          </div>
          <UserBar />
        </header>

        <AdminOnly>
          <StatsCards />
        </AdminOnly>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-6">
            <ProductList />
          </div>

          <aside className="space-y-6">
            <OrderForm />
            <AdminOnly>
              <ActivityFeed />
            </AdminOnly>
          </aside>
        </div>
      </div>
    </main>
  );
}