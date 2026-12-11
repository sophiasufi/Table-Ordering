// app/order/[tableId]/page.js
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import OrderClient from "./OrderClient";

export const metadata = { title: "Order coffee — Table Ordering" };

// useParams() is runtime data, so the client component must sit in Suspense.
export default function TableOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-accent" />
        </div>
      }
    >
      <OrderClient />
    </Suspense>
  );
}
