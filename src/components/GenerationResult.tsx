import React from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { GeneratedDocuments } from '@/hooks/useDocumentGenerator'
import { FileText, FileCheck2, Download, RotateCcw, ShieldCheck } from 'lucide-react'

interface GenerationResultProps {
  generatedDocs: GeneratedDocuments
  onDownload: (url: string, filename: string) => void
  onReset: () => void
}

export function GenerationResult({ generatedDocs, onDownload, onReset }: GenerationResultProps) {
  const handleDownloadDocx = () => {
    if (generatedDocs.docxUrl) {
      onDownload(generatedDocs.docxUrl, generatedDocs.docxFileName)
    }
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-2xl mx-auto">
      {/* Success banner */}
      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-500/30 rounded-2xl p-6 sm:p-8 text-center space-y-3 shadow-md">
        <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
          <FileCheck2 className="w-9 h-9 animate-fade-in" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-emerald-950 tracking-tight">
          Laudo Word Montado com Sucesso!
        </h2>
        <p className="text-sm sm:text-base text-emerald-800 max-w-lg mx-auto">
          O documento no formato <strong>Word (.docx)</strong> foi gerado mantendo rigorosamente o
          modelo clínico, cabeçalhos e a diagramação das imagens.
        </p>
      </div>

      {/* File Download Card */}
      <div>
        <Card className="border-2 border-[#0D7C9E]/40 hover:border-[#0D7C9E] bg-white transition-all shadow-md">
          <CardContent className="p-6 sm:p-8 space-y-6 flex flex-col justify-between">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#E1F0F5] text-[#0D7C9E] flex items-center justify-center font-bold shrink-0 shadow-inner">
                <FileText className="w-8 h-8" />
              </div>
              <div className="space-y-1 overflow-hidden">
                <span className="text-[11px] font-bold tracking-wider text-[#0D7C9E] bg-[#E1F0F5] px-2.5 py-0.5 rounded uppercase">
                  Documento Word (.docx)
                </span>
                <h3
                  className="text-base sm:text-lg font-bold text-gray-900 mt-1 truncate"
                  title={generatedDocs.docxFileName}
                >
                  {generatedDocs.docxFileName}
                </h3>
                <p className="text-xs sm:text-sm text-gray-500">
                  Documento pronto e editável com todas as fotos diagramadas no padrão de medidas.
                </p>
              </div>
            </div>

            <Button
              type="button"
              onClick={handleDownloadDocx}
              className="w-full bg-[#0D7C9E] hover:bg-[#09607A] text-white font-bold text-sm sm:text-base h-13 rounded-xl gap-2 shadow-lg shadow-[#0D7C9E]/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
            >
              <Download className="w-5 h-5" />
              Baixar Laudo Word (.docx)
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={onReset}
          className="w-full sm:w-auto px-8 h-12 rounded-xl text-gray-700 hover:bg-gray-100 font-semibold text-sm gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Montar Novo Laudo
        </Button>
      </div>

      {/* Privacy Guarantee Note */}
      <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 text-center text-xs text-gray-500 flex items-center justify-center gap-2">
        <ShieldCheck className="w-4 h-4 text-emerald-600" />
        <span>
          Geração 100% concluída no seu navegador. Os dados do paciente não foram transmitidos para
          a internet.
        </span>
      </div>
    </div>
  )
}
