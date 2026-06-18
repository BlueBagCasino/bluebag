import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-white/5 bg-panel/30 pt-12 pb-24 lg:pb-12 text-sm text-muted">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
          {/* Brand & Social */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex items-center justify-center size-[76px] sm:size-10 overflow-hidden shrink-0">
                <Image 
                  src="/bluebaglogo-processed.png" 
                  alt="BlueBag Logo" 
                  width={76} 
                  height={76} 
                  className="object-contain w-full h-full" 
                />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                BLUE<span className="text-brand">BAG</span>
              </span>
            </div>
            <p className="text-xs mb-6 max-w-xs leading-relaxed">
              The premier decentralized casino platform. 
              Provably fair games, instant cryptocurrency deposits and withdrawals, and a premium gaming experience.
              <br/><br/>
              Support: <a href="mailto:bluebagcasino@proton.me" className="text-white hover:text-brand transition">bluebagcasino@proton.me</a>
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-white font-bold mb-4 uppercase tracking-wider text-xs">Casino</h3>
            <ul className="space-y-3">
              <li><Link href="/" className="hover:text-white transition">Originals</Link></li>
              <li><Link href="/slots" className="hover:text-white transition">Slots</Link></li>
              <li><Link href="/live-casino" className="hover:text-white transition">Live Casino</Link></li>
              <li><Link href="/markets" className="hover:text-white transition">Prediction Markets</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-bold mb-4 uppercase tracking-wider text-xs">Support</h3>
            <ul className="space-y-3">
              <li><Link href="/support" className="hover:text-white transition">Live Support</Link></li>
              <li><Link href="/help" className="hover:text-white transition">Help Center</Link></li>
              <li><Link href="/gamble-aware" className="hover:text-white transition">Gamble Aware</Link></li>
              <li><Link href="/provably-fair" className="hover:text-white transition">Provably Fair</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-bold mb-4 uppercase tracking-wider text-xs">About</h3>
            <ul className="space-y-3">
              <li><Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition">Terms of Service</Link></li>
              <li><Link href="/licenses" className="hover:text-white transition">Licenses</Link></li>
              <li><Link href="/affiliates" className="hover:text-white transition">Affiliates</Link></li>
            </ul>
          </div>
        </div>

        {/* Trust Badges & Payments */}
        <div className="flex flex-col md:flex-row items-center justify-between py-6 border-t border-white/5 gap-6">
          <div className="flex items-center gap-4 opacity-50 grayscale hover:grayscale-0 transition duration-500">
            {/* Payment Method Badges (Using simple text/divs to simulate crypto badges) */}
            <div className="flex items-center gap-1 font-bold text-xs bg-white/5 px-2 py-1 rounded">
              ₿ BTC
            </div>
            <div className="flex items-center gap-1 font-bold text-xs bg-white/5 px-2 py-1 rounded">
              ♦ ETH
            </div>
            <div className="flex items-center gap-1 font-bold text-xs bg-white/5 px-2 py-1 rounded">
              ₮ USDT
            </div>
            <div className="flex items-center gap-1 font-bold text-xs bg-white/5 px-2 py-1 rounded">
              ⟠ SOL
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-8 h-8 rounded-full border border-white/20 text-xs font-bold text-white/50">
              18+
            </div>
            <div className="text-[10px] uppercase font-bold tracking-widest border border-white/20 px-2 py-1 rounded text-white/50">
              RNG Certified
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="text-center text-xs mt-6 opacity-40">
          <p>© {new Date().getFullYear()} Blue Bag Casino. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
