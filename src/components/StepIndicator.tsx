import React from 'react'
import { FileText, Image as ImageIcon, CheckCircle2, Download, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface StepItem {
  number: number
  title: string
  subtitle: string
  icon: React.ReactNode
}

interface StepIndicatorProps {
  currentStep: number
  onStepClick?: (step: number) => void
  maxAccessibleStep: number
}

export const steps: StepItem[] = [
  {
    number: 1,
    title: 'Laudo Clínico',
    subtitle: 'Word (.docx) ou PDF',
    icon: <FileText className="w-5 h-5" />,
  },
  {
    number: 2,
    title: 'Imagens',
    subtitle: 'Organizar & Biometria',
    icon: <ImageIcon className="w-5 h-5" />,
  },
  {
    number: 3,
    title: 'Revisão',
    subtitle: 'Conferência prévia',
    icon: <CheckCircle2 className="w-5 h-5" />,
  },
  {
    number: 4,
    title: 'Download',
    subtitle: 'Laudo Word (.docx)',
    icon: <Download className="w-5 h-5" />,
  },
]

export function StepIndicator({ currentStep, onStepClick, maxAccessibleStep }: StepIndicatorProps) {
  return (
    <div className="w-full bg-white border-b border-gray-200 shadow-sm py-4 px-4 sticky top-16 z-30">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between relative">
          {/* Connector progress bar background */}
          <div className="absolute top-1/2 left-8 right-8 -translate-y-1/2 h-1 bg-gray-200 z-0 hidden sm:block" />

          {/* Active progress bar line */}
          <div
            className="absolute top-1/2 left-8 -translate-y-1/2 h-1 bg-[#0D7C9E] transition-all duration-500 z-0 hidden sm:block"
            style={{
              width: `${Math.min(100, Math.max(0, ((currentStep - 1) / (steps.length - 1)) * 100))}%`,
              maxWidth: 'calc(100% - 4rem)',
            }}
          />

          {steps.map((step) => {
            const isCompleted = step.number < currentStep
            const isCurrent = step.number === currentStep
            const isAccessible = step.number <= maxAccessibleStep

            return (
              <button
                key={step.number}
                type="button"
                onClick={() => isAccessible && onStepClick?.(step.number)}
                disabled={!isAccessible}
                className={cn(
                  'relative z-10 flex flex-col sm:flex-row items-center gap-2 group transition-all text-left',
                  isAccessible ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
                )}
                aria-label={`Ir para etapa ${step.number}: ${step.title}`}
              >
                <div
                  className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 shadow-sm',
                    isCurrent
                      ? 'bg-[#0D7C9E] text-white ring-4 ring-[#E1F0F5] scale-110 shadow-md'
                      : isCompleted
                        ? 'bg-[#2D9E6B] text-white'
                        : 'bg-gray-100 text-gray-500 border border-gray-300 group-hover:bg-gray-200',
                  )}
                >
                  {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : step.icon}
                </div>

                <div className="text-center sm:text-left">
                  <div className="flex items-center gap-1.5 justify-center sm:justify-start">
                    <span
                      className={cn(
                        'text-xs font-semibold uppercase tracking-wider',
                        isCurrent
                          ? 'text-[#0D7C9E]'
                          : isCompleted
                            ? 'text-[#2D9E6B]'
                            : 'text-gray-400',
                      )}
                    >
                      Etapa {step.number}
                    </span>
                  </div>
                  <p
                    className={cn(
                      'text-xs sm:text-sm font-semibold transition-colors',
                      isCurrent ? 'text-gray-900 font-bold' : 'text-gray-600',
                    )}
                  >
                    {step.title}
                  </p>
                  <p className="text-[11px] text-gray-400 hidden md:block">{step.subtitle}</p>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
