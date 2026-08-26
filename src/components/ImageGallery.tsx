import React, { useRef } from 'react'
import { ExamImage } from '@/utils/imageUtils'
import { ImageCard } from './ImageCard'
import { Button } from '@/components/ui/button'
import { PlusCircle, Trash2, Sparkles, Layers, Info } from 'lucide-react'

interface ImageGalleryProps {
  images: ExamImage[]
  onAddImages: (files: FileList | File[]) => void
  onRotate: (id: string) => void
  onRemove: (id: string) => void
  onToggleBiometry: (id: string) => void
  onMoveImage: (fromIndex: number, toIndex: number) => void
  onClearAll: () => void
}

export function ImageGallery({
  images,
  onAddImages,
  onRotate,
  onRemove,
  onToggleBiometry,
  onMoveImage,
  onClearAll,
}: ImageGalleryProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const biometryCount = images.filter((img) => img.isBiometry).length
  const standardCount = images.length - biometryCount

  return (
    <div className="space-y-6">
      {/* Gallery Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-white rounded-xl border border-gray-200 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#E1F0F5] text-[#0D7C9E] flex items-center justify-center font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-base font-bold text-gray-900">
              Galeria de Imagens do Exame ({images.length})
            </h4>
            <p className="text-xs text-gray-500">
              {standardCount} imagens comuns (8,50 × 4,94 cm) •{' '}
              <span className="font-semibold text-[#D4A843]">
                {biometryCount} imagem de biometria (18,46 × 10,74 cm)
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) onAddImages(e.target.files)
              e.target.value = ''
            }}
          />

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="text-xs font-semibold h-9 rounded-lg border-[#0D7C9E] text-[#0D7C9E] hover:bg-[#E1F0F5]"
          >
            <PlusCircle className="w-4 h-4 mr-1.5" />+ Adicionar mais fotos
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearAll}
            className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50 h-9 rounded-lg"
          >
            <Trash2 className="w-4 h-4 mr-1.5" />
            Limpar todas
          </Button>
        </div>
      </div>

      {/* Helpful Hint */}
      <div className="flex items-start gap-2.5 p-3.5 bg-blue-50/70 border border-blue-100 rounded-xl text-xs text-blue-900">
        <Info className="w-4 h-4 text-[#0D7C9E] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Dica de diagramação:</span> Use as setas para definir a
          ordem em que as fotos aparecerão no documento. A imagem marcada como{' '}
          <strong className="text-amber-800">Biometria</strong> ocupará a largura completa da página
          (18,46 × 10,74 cm), ideal para tabelas de crescimento, DBP, CC, CA e CF.
        </div>
      </div>

      {/* Image Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
        {images.map((image, index) => (
          <ImageCard
            key={image.id}
            image={image}
            index={index}
            totalImages={images.length}
            onRotate={onRotate}
            onRemove={onRemove}
            onToggleBiometry={onToggleBiometry}
            onMoveLeft={() => onMoveImage(index, index - 1)}
            onMoveRight={() => onMoveImage(index, index + 1)}
          />
        ))}
      </div>
    </div>
  )
}
