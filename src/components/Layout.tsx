import { Outlet } from 'react-router-dom'
import { ShieldCheck, Activity, Stethoscope } from 'lucide-react'

export default function Layout() {
  return (
    <div className="flex flex-col min-h-screen bg-[#F5F7FA] text-[#1A1A2E] font-sans selection:bg-[#0D7C9E]/20">
      {/* Top Main Navigation Bar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0D7C9E] to-[#12A0CB] text-white flex items-center justify-center shadow-md shadow-[#0D7C9E]/20">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-gray-900 flex items-center gap-2">
                MONTADOR DE LAUDOS
                <span className="hidden sm:inline-block text-[11px] font-bold uppercase tracking-wider bg-[#E1F0F5] text-[#0D7C9E] px-2 py-0.5 rounded-md">
                  Ultrassonografia
                </span>
              </h1>
              <p className="text-xs text-gray-500 hidden sm:block">
                Diagramação Automática Word (.docx) com Padrão Visual e Biometria
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-semibold shadow-2xs">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span className="hidden sm:inline">Processamento 100% Local (LGPD)</span>
              <span className="sm:hidden">Local LGPD</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>

      {/* Fixed Informative Footer */}
      <footer className="bg-white border-t border-gray-200 py-4 px-4 sm:px-6 text-center text-xs text-gray-500 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-gray-600 font-medium">
            <ShieldCheck className="w-4 h-4 text-[#0D7C9E]" />
            <span>
              🔒 Processamento 100% local. Seus dados não são enviados para servidores externos.
              Adequado à LGPD.
            </span>
          </div>
          <div className="text-gray-400">
            Dimensões padrão: Imagens (8,50 × 4,94 cm) • Biometria Fetal (18,46 × 10,74 cm)
          </div>
        </div>
      </footer>
    </div>
  )
}
