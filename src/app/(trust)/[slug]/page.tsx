import { notFound } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { AppProvider } from "@/components/providers/app-provider";

const pages: Record<string, { title: string; content: React.ReactNode }> = {
  "terms": {
    title: "Terms of Service",
    content: (
      <>
        <h2 className="text-xl font-bold text-white mb-2">1. Acceptance of Terms</h2>
        <p className="mb-4">By accessing and using Blue Bag Casino, you accept and agree to be bound by the terms and provision of this agreement.</p>
        <h2 className="text-xl font-bold text-white mb-2">2. Eligibility</h2>
        <p className="mb-4">You must be at least 18 years of age or the legal age of majority in your jurisdiction to use this service.</p>
        <h2 className="text-xl font-bold text-white mb-2">3. Cryptocurrency</h2>
        <p className="mb-4">You understand that cryptocurrency values can fluctuate wildly and you accept the risk of such fluctuations.</p>
      </>
    )
  },
  "privacy": {
    title: "Privacy Policy",
    content: (
      <>
        <p className="mb-4">We respect your privacy and are committed to protecting your personal data.</p>
        <h2 className="text-xl font-bold text-white mb-2">Data Collection</h2>
        <p className="mb-4">We collect minimal information required to facilitate cryptocurrency transactions and gameplay. We do not sell your personal data.</p>
      </>
    )
  },
  "provably-fair": {
    title: "Provably Fair",
    content: (
      <>
        <p className="mb-4">Blue Bag Casino uses a cryptographic provably fair system that allows users to verify that their game results have not been altered or manipulated.</p>
        <h2 className="text-xl font-bold text-white mb-2">How it Works</h2>
        <p className="mb-4">We use a Server Seed, Client Seed, and a Nonce to generate outcomes. You can change your Client Seed at any time.</p>
      </>
    )
  },
  "gamble-aware": {
    title: "Gamble Aware",
    content: (
      <>
        <p className="mb-4">Gambling should be entertaining and not seen as a way of making money.</p>
        <h2 className="text-xl font-bold text-white mb-2">Responsible Gaming</h2>
        <p className="mb-4">If you feel you have a problem with gambling, please seek help. You can self-exclude from our platform at any time by contacting support.</p>
      </>
    )
  },
  "help": {
    title: "Help Center",
    content: (
      <>
        <p className="mb-4">Welcome to the Help Center. Most common issues can be resolved by reading our FAQs below.</p>
        <h2 className="text-xl font-bold text-white mb-2">Deposits and Withdrawals</h2>
        <p className="mb-4">Cryptocurrency deposits are credited after 1 network confirmation. Withdrawals are processed instantly.</p>
      </>
    )
  },
  "licenses": {
    title: "Licenses & Registration",
    content: (
      <>
        <p className="mb-4">Blue Bag Casino is an independent decentralized platform.</p>
        <p className="mb-4">All games are RNG certified by independent testing laboratories to ensure fairness and transparency.</p>
      </>
    )
  },
  "affiliates": {
    title: "Affiliate Program",
    content: (
      <>
        <p className="mb-4">Earn up to 40% commission on players you refer to Blue Bag Casino.</p>
        <p className="mb-4">Contact us at bluebagcasino@proton.me to set up your affiliate account.</p>
      </>
    )
  }
};

export default async function TrustPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const page = pages[resolvedParams.slug];

  if (!page) {
    notFound();
  }

  return (
    <AppProvider>
      <Header sidebarWidth={0} />
      <main className="min-h-screen pt-[var(--header-height)]">
        <div className="mx-auto max-w-[800px] p-6 sm:p-10 lg:p-12">
          <div className="rounded-xl border border-white/5 bg-panel/50 p-8 shadow-lg">
            <h1 className="text-3xl font-black text-white mb-6 tracking-tight">{page.title}</h1>
            <div className="text-muted leading-relaxed">
              {page.content}
            </div>
          </div>
        </div>
        <Footer />
      </main>
    </AppProvider>
  );
}
