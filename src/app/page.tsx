'use client';

import { useRouter } from 'next/navigation';
import { Grid3X3, ArrowRight, Zap, Users, Shield, Cpu } from 'lucide-react';

export default function Home() {
  const router = useRouter();

  const features = [
    { icon: Zap, title: "Lightning Fast", desc: "Built with Next.js & Turbopack for blazingly fast spreadsheet rendering." },
    { icon: Users, title: "Real-time Collaboration", desc: "See where your team is working with live presence cursors and instant sync." },
    { icon: Cpu, title: "Formula Engine", desc: "A robust engine supporting ranges, deep references, and automatic dependency graphing." },
    { icon: Shield, title: "Secure by Design", desc: "Protected interactions combined with strict TypeScript safety and Firebase." }
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0a0c] text-zinc-900 dark:text-zinc-50 font-sans selection:bg-emerald-500/30 overflow-hidden relative">
      {/* Background Gradients */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-[30%] -left-[10%] w-[70%] h-[70%] rounded-full bg-emerald-500/10 blur-[120px]" />
        <div className="absolute top-[20%] -right-[20%] w-[60%] h-[60%] rounded-full bg-teal-500/10 blur-[120px]" />
      </div>

      <main className="relative z-10 mx-auto max-w-6xl px-6 pt-32 pb-24 sm:pt-48 lg:px-8">
        <div className="text-center">
          <div className="flex justify-center mb-8">
            <div className="p-4 bg-emerald-50 dark:bg-emerald-500/10 rounded-3xl shadow-xl shadow-emerald-500/10 ring-1 ring-emerald-500/20">
              <Grid3X3 className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
          <h1 className="mt-4 text-5xl font-extrabold tracking-tight sm:text-7xl">
            The next-gen <br className="hidden sm:block"/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-400">
              collaborative spreadsheet.
            </span>
          </h1>
          <p className="mt-6 text-lg leading-8 text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto">
            Experience real-time editing, powerful formulas, and a gorgeous minimalist UI. Everything you need to manage your data, wrapped in an elegant workspace.
          </p>
          <div className="mt-10 flex items-center justify-center gap-x-6">
            <button
              onClick={() => router.push('/dashboard')}
              className="group flex items-center gap-2 rounded-full bg-emerald-600 px-8 py-4 text-base font-bold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-500 hover:shadow-emerald-600/40 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-[#0a0a0c] transition-all active:scale-95"
            >
              Start Editing Now
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </button>

          </div>
        </div>

        <div className="mt-32 mx-auto max-w-5xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {features.map((feature, idx) => (
              <div key={idx} className="relative p-8 rounded-[2rem] border border-zinc-200 dark:border-zinc-800/50 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-xl hover:bg-white dark:hover:bg-zinc-800/80 transition-colors group">
                <div className="h-12 w-12 flex items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-6 group-hover:scale-110 transition-transform">
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-zinc-900 dark:text-white mb-2">{feature.title}</h3>
                <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
