import Link from "next/link";
import NoData from "@/components/no-data";
import { getOrderByIdServer } from "@/actions/order-action";
import OrderEditForm from "@/components/dashboard/order-edit-form";
import type { Order, OrderItem } from "@/types/order";

type OrderDetail = Order & { items: OrderItem[] };

export default async function EditOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = (await getOrderByIdServer(id)) as OrderDetail | null;

  if (!order) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900">Edit order</h1>
        <NoData title="Order" />
      </div>
    );
  }

  if (order.status === "cancelled") {
    return (
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
          Edit order #{order.orderId.slice(-8)}
        </h1>
        <div className="rounded-2xl border border-zinc-200 bg-white p-6">
          <p className="text-sm text-zinc-600">
            This order has been cancelled, so it can no longer be edited.{" "}
            <Link href={`/dashboard/orders/${order.id}`} className="font-medium text-zinc-900 underline underline-offset-2">
              Back to the order
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return <OrderEditForm order={order} />;
}
