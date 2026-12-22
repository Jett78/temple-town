import { Navbar } from "@/components/sections/navbar";

export default function CheckoutLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mt-16 flex-1">{children}</main>
    </div>
  );
}
