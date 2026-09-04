import React, { useRef, useState } from 'react'
import { UploadCloud, FileText, Image as ImageIcon, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DropZoneProps {
  title: string
  subtitle: string
  accept: string
  multiple?: boolean
  icon?: 'doc' | 'image'
  onFilesSelected: (files: FileList | File[]) => void
  className?: string
  disabled?: boolean
  badge?: string
}

export function DropZone({
  title,
  subtitle,
  accept,
  multiple = false,
  icon = 'doc',
  onFilesSelected,
  className,
  disabled = false,
  badge,
}: DropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled) setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
    if (disabled) return

    const droppedFiles = e.dataTransfer.files
    if (droppedFiles && droppedFiles.length > 0) {
      onFilesSelected(droppedFiles)
    }
  }

  const handleClick = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
      e.preventDefault()
      fileInputRef.current?.click()
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files)
      // Reset input value to allow re-uploading the same file if needed
      e.target.value = ''
    }
  }

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      aria-label={`${title} - ${subtitle}`}
      className={cn(
        'relative border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all duration-300 select-none outline-none',
        'focus-visible:ring-4 focus-visible:ring-[#0D7C9E]/30 focus-visible:border-[#0D7C9E]',
        isDragOver
          ? 'border-[#0D7C9E] bg-[#E1F0F5]/50 scale-[1.01] shadow-lg ring-4 ring-[#0D7C9E]/20'
          : 'border-gray-300 bg-white/70 hover:border-[#0D7C9E] hover:bg-[#F5F7FA] hover:shadow-md cursor-pointer',
        disabled &&
          'opacity-50 cursor-not-allowed hover:border-gray-300 hover:bg-white/70 hover:shadow-none',
        className,
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleInputChange}
        className="hidden"
        disabled={disabled}
      />

      {badge && (
        <span className="absolute top-4 right-4 bg-[#0D7C9E]/10 text-[#0D7C9E] text-xs font-semibold px-3 py-1 rounded-full border border-[#0D7C9E]/20">
          {badge}
        </span>
      )}

      {/* Informative formats supported pills */}
      {accept.includes('.pdf') && (
        <div className="absolute top-4 left-4 hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-gray-500">
          <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-md">
            DOCX
          </span>
          <span className="bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-md font-bold">
            PDF
          </span>
          <span className="bg-gray-100 text-gray-600 border border-gray-200 px-1.5 py-0.5 rounded-md">
            DOC
          </span>
        </div>
      )}
      <div className="flex flex-col items-center justify-center space-y-4">
        <div
          className={cn(
            'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center transition-transform duration-300 shadow-sm',
            isDragOver
              ? 'bg-[#0D7C9E] text-white scale-110'
              : 'bg-[#E1F0F5] text-[#0D7C9E] group-hover:scale-105',
          )}
        >
          {icon === 'doc' ? (
            <FileText className="w-8 h-8 sm:w-10 sm:h-10 animate-fade-in" />
          ) : (
            <ImageIcon className="w-8 h-8 sm:w-10 sm:h-10 animate-fade-in" />
          )}
        </div>

        <div className="space-y-1.5 max-w-lg">
          <h3 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">{title}</h3>
          <p className="text-sm sm:text-base text-gray-500 font-medium">{subtitle}</p>
        </div>

        <div className="pt-2 flex items-center justify-center gap-2 text-xs text-gray-400 font-medium">
          <UploadCloud className="w-4 h-4 text-[#0D7C9E]" />
          <span>Arraste e solte aqui ou clique para procurar no computador</span>
        </div>
      </div>
    </div>
  )
}
