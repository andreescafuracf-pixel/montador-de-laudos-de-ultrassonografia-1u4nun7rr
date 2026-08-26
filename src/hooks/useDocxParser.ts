import { useState, useCallback } from 'react'
import { parseDocxFile, ExtractedDocxContent } from '@/utils/docxProcessor'
import { useToast } from '@/hooks/use-toast'

export function useDocxParser() {
  const [report, setReport] = useState<ExtractedDocxContent | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const parseFile = useCallback(
    async (file: File): Promise<ExtractedDocxContent | null> => {
      const isDocx =
        file.name.toLowerCase().endsWith('.docx') || file.type.includes('wordprocessingml')
      const isDoc = file.name.toLowerCase().endsWith('.doc')

      if (!isDocx && !isDoc) {
        toast({
          title: 'Formato não suportado',
          description: 'Por favor, selecione um arquivo Word (.docx ou .doc).',
          variant: 'destructive',
        })
        return null
      }

      if (isDoc && !isDocx) {
        toast({
          title: 'Formato .doc legado detectado',
          description: 'Para melhor fidelidade visual, recomendamos salvar como .docx no Word.',
          variant: 'default',
        })
      }

      setIsLoading(true)
      setError(null)

      try {
        const result = await parseDocxFile(file)
        setReport(result)
        toast({
          title: 'Laudo carregado com sucesso!',
          description: `Arquivo: ${file.name} (${result.paragraphs.length} parágrafos identificados)`,
        })
        return result
      } catch (err: any) {
        console.error('Erro ao ler .docx:', err)
        const errMsg =
          err.message || 'O arquivo Word não pôde ser lido. Verifique se o arquivo é válido.'
        setError(errMsg)
        toast({
          title: 'Erro ao processar laudo',
          description: errMsg,
          variant: 'destructive',
        })
        return null
      } finally {
        setIsLoading(false)
      }
    },
    [toast],
  )

  const clearReport = useCallback(() => {
    setReport(null)
    setError(null)
  }, [])

  const updatePatientData = useCallback((field: string, value: string) => {
    setReport((prev) => {
      if (!prev) return null
      return {
        ...prev,
        patientData: {
          ...prev.patientData,
          [field]: value,
        },
      }
    })
  }, [])

  return {
    report,
    isLoading,
    error,
    parseFile,
    clearReport,
    updatePatientData,
    setReport,
  }
}
