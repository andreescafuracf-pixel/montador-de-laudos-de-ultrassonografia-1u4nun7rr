import React from 'react'
import { RotateCw, Trash2, Ruler, Sparkles, ArrowLeft, ArrowRight } from 'lucide-react'
import { ExamImage } from '@/utils/imageUtils'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

interface ImageCardProps {
  image: ExamImage
  index: number
  totalImages: number
  onRotate: (id: string) => void
  onRemove: (id: string) => void
  onToggleBiometry: (id: string) => void
  onMoveLeft?: () => void
  onMoveRight?: () => void
}

export function ImageCard({
  image,
  index,
  totalImages,
  onRotate,
  onRemove,
  onToggleBiometry,
  onMoveLeft,
  onMoveRight,
}: ImageCardProps) {
  const isBiometry = image.isBiometry
  const isSuggested = image.suggestedBiometry && !image.isBiometry

  return (
    <div
      className={cn(
        'group relative bg-white rounded-xl border-2 transition-all duration-200 overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md',
        isBiometry
          ? 'border-[#D4A843] ring-2 ring-[#D4A843]/30 bg-[#FFFDF5]'
          : 'border-gray-200 hover:border-[#0D7C9E]/50',
      )}
    >
      {/* Top badges & numbering */}
      <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10 pointer-events-none">
        <span
          className={cn(
            'px-2 py-0.5 rounded-md text-xs font-bold tracking-wider shadow-sm',
            isBiometry ? 'bg-[#D4A843] text-white' : 'bg-black/70 text-white backdrop-blur-sm',
          )}
        >
          #{(index + 1).toString().padStart(2, '0')}
        </span>

        <div className="flex items-center gap-1 pointer-events-auto">
          {isBiometry && (
            <Badge className="bg-[#D4A843] text-white hover:bg-[#C09638] text-[10px] font-bold px-2 py-0.5 gap-1 shadow-sm border-0">
              <Ruler className="w-3 h-3" />
              BIOMETRIA
            </Badge>
          )}

          {isSuggested && (
            <Badge
              variant="outline"
              className="bg-amber-50 text-amber-700 border-amber-300 text-[10px] font-semibold px-1.5 py-0.5 gap-1 shadow-xs cursor-pointer hover:bg-amber-100"
              onClick={() => onToggleBiometry(image.id)}
              title="Clique para confirmar como imagem de biometria"
            >
              <Sparkles className="w-2.5 h-2.5 text-amber-500" />
              Sugerida
            </Badge>
          )}
        </div>
      </div>

      {/* Image preview area */}
      <div className="relative bg-black/5 h-44 sm:h-48 flex items-center justify-center overflow-hidden p-2">
        <img
          src={image.url}
          alt={image.name}
          className="max-h-full max-w-full object-contain transition-transform duration-300 rounded"
          style={{
            transform: `rotate(${image.rotation}deg)`,
          }}
          loading="lazy"
        />

        {/* Quick hover action overlay */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-2 backdrop-blur-[1px]">
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="h-8 w-8 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow-md"
            onClick={(e) => {
              e.stopPropagation()
              onRotate(image.id)
            }}
            title="Girar 90°"
            aria-label={`Girar imagem ${image.name}`}
          >
            <RotateCw className="w-4 h-4 text-gray-700" />
          </Button>

          <Button
            type="button"
            size="icon"
            variant="destructive"
            className="h-8 w-8 rounded-full shadow-md"
            onClick={(e) => {
              e.stopPropagation()
              onRemove(image.id)
            }}
            title="Excluir imagem"
            aria-label={`Excluir imagem ${image.name}`}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Info and Actions Bar */}
      <div className="p-3 bg-white border-t border-gray-100 space-y-2.5 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-800 truncate" title={image.name}>
            {image.name}
          </p>
          <div className="flex items-center justify-between text-[11px] text-gray-400 mt-0.5">
            <span>
              {image.width && image.height
                ? `${image.width} × ${image.height}px`
                : 'Proporção original'}
            </span>
            <span>{(image.sizeBytes / 1024).toFixed(0)} KB</span>
          </div>
        </div>

        <div className="space-y-2">
          {/* Biometry toggle button */}
          <Button
            type="button"
            size="sm"
            variant={isBiometry ? 'default' : 'outline'}
            onClick={() => onToggleBiometry(image.id)}
            className={cn(
              'w-full text-xs font-semibold h-8 rounded-lg transition-all',
              isBiometry
                ? 'bg-[#D4A843] hover:bg-[#C09638] text-white shadow-sm border-0'
                : 'border-gray-200 text-gray-700 hover:border-[#D4A843] hover:text-[#B58A2D] hover:bg-[#FFFDF5]',
            )}
          >
            <Ruler className="w-3.5 h-3.5 mr-1.5" />
            {isBiometry ? 'Imagem de Medidas ✓' : 'Definir como Medidas'}
          </Button>

          {/* Reordering and quick actions */}
          <div className="flex items-center justify-between gap-1 pt-1 border-t border-gray-100">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-gray-500 hover:text-gray-900"
                disabled={index === 0}
                onClick={onMoveLeft}
                title="Mover para esquerda/cima"
                aria-label="Mover imagem para esquerda"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-gray-500 hover:text-gray-900"
                disabled={index === totalImages - 1}
                onClick={onMoveRight}
                title="Mover para direita/baixo"
                aria-label="Mover imagem para direita"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-gray-500 hover:text-gray-900"
                onClick={() => onRotate(image.id)}
                title="Girar 90°"
                aria-label="Girar imagem"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50"
                onClick={() => onRemove(image.id)}
                title="Excluir"
                aria-label="Excluir imagem"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
