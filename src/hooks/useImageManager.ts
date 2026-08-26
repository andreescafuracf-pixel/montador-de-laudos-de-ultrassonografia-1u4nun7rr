import { useState, useCallback } from 'react'
import { ExamImage, processImageFile } from '@/utils/imageUtils'
import { useToast } from '@/hooks/use-toast'

export function useImageManager() {
  const [images, setImages] = useState<ExamImage[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const { toast } = useToast()

  const addFiles = useCallback(
    async (fileList: FileList | File[]) => {
      setIsProcessing(true)
      const newFiles = Array.from(fileList).filter((f) => {
        const validExt = /\.(jpe?g|png|webp)$/i.test(f.name)
        const validType = f.type.startsWith('image/')
        return validExt || validType
      })

      if (newFiles.length === 0) {
        toast({
          title: 'Nenhuma imagem válida encontrada',
          description: 'Selecione arquivos nos formatos JPG, JPEG, PNG ou WEBP.',
          variant: 'destructive',
        })
        setIsProcessing(false)
        return
      }

      try {
        const processedList: ExamImage[] = []
        let lowResWarning = false
        let foundSuggestedBiometry = false

        for (const file of newFiles) {
          const processed = await processImageFile(file)
          if (
            processed.width &&
            (processed.width < 200 || (processed.height && processed.height < 200))
          ) {
            lowResWarning = true
          }
          if (processed.suggestedBiometry) {
            foundSuggestedBiometry = true
          }
          processedList.push(processed)
        }

        setImages((prev) => {
          // If no biometry image was explicitly chosen yet, we can pre-select the first suggested biometry
          const alreadyHasBiometry = prev.some((img) => img.isBiometry)
          let updated = [...prev, ...processedList]

          if (!alreadyHasBiometry && foundSuggestedBiometry) {
            const firstSuggestedIndex = updated.findIndex((img) => img.suggestedBiometry)
            if (firstSuggestedIndex !== -1) {
              updated = updated.map((img, idx) => ({
                ...img,
                isBiometry: idx === firstSuggestedIndex,
              }))
            }
          }

          return updated
        })

        toast({
          title: `${processedList.length} imagem(ns) adicionada(s)`,
          description: foundSuggestedBiometry
            ? 'Detectamos sugestão automática para a Imagem de Medidas / Biometria!'
            : undefined,
        })

        if (lowResWarning) {
          toast({
            title: 'Aviso de resolução',
            description:
              'Uma ou mais imagens possuem resolução baixa (< 200px). O resultado final pode ter menor nitidez.',
            variant: 'default',
          })
        }
      } catch (err: any) {
        console.error('Erro ao processar imagens:', err)
        toast({
          title: 'Erro ao processar imagens',
          description: 'Houve uma falha ao ler as imagens fornecidas.',
          variant: 'destructive',
        })
      } finally {
        setIsProcessing(false)
      }
    },
    [toast],
  )

  const rotateImage = useCallback((id: string) => {
    setImages((prev) =>
      prev.map((img) => {
        if (img.id === id) {
          return {
            ...img,
            rotation: (img.rotation + 90) % 360,
          }
        }
        return img
      }),
    )
  }, [])

  const removeImage = useCallback((id: string) => {
    setImages((prev) => {
      const target = prev.find((img) => img.id === id)
      if (target?.url) {
        URL.revokeObjectURL(target.url)
      }
      return prev.filter((img) => img.id !== id)
    })
  }, [])

  const toggleBiometry = useCallback((id: string) => {
    setImages((prev) =>
      prev.map((img) => {
        if (img.id === id) {
          return {
            ...img,
            isBiometry: !img.isBiometry,
          }
        }
        // Only one biometry can be active or unselect if same
        return {
          ...img,
          isBiometry: false,
        }
      }),
    )
  }, [])

  const moveImage = useCallback((fromIndex: number, toIndex: number) => {
    setImages((prev) => {
      if (fromIndex < 0 || fromIndex >= prev.length || toIndex < 0 || toIndex >= prev.length) {
        return prev
      }
      const updated = [...prev]
      const [moved] = updated.splice(fromIndex, 1)
      updated.splice(toIndex, 0, moved)
      return updated
    })
  }, [])

  const clearImages = useCallback(() => {
    images.forEach((img) => {
      if (img.url) URL.revokeObjectURL(img.url)
    })
    setImages([])
  }, [images])

  return {
    images,
    isProcessing,
    addFiles,
    rotateImage,
    removeImage,
    toggleBiometry,
    moveImage,
    clearImages,
    setImages,
  }
}
