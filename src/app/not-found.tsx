import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-28 text-center">
        <p className="font-display text-7xl font-extrabold text-coral">404</p>
        <h1 className="mt-4 font-display text-3xl font-extrabold">Ova stranica je ispjevala svoje</h1>
        <p className="mt-3 text-ink-soft">Stranicu koju tražiš ne možemo pronaći.</p>
        <Link href="/" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-coral px-7 font-semibold text-white hover:bg-coral-dark">
          Natrag na početnu
        </Link>
      </main>
      <Footer />
    </>
  );
}
