import React from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { GeneratedDocuments } from '@/hooks/useDocumentGenerator'
import {
  FileDown,
  FileText,
  FileCheck2,
  Download,
  RotateCcw,
  Sparkles,
  ShieldCheck,
} from 'lucide-react'

interface GenerationResultProps {
  generatedDocs: GeneratedDocuments
  onDownload: (url: string, filename: string) => void
  onReset: () => void
}

export function GenerationResult({ generatedDocs, onDownload, onReset }: GenerationResultProps) {
  const handleDownloadBoth = () => {
    if (generatedDocs.docxUrl) {
      onDownload(generatedDocs.docxUrl, generatedDocs.docxFileName)
    }
    setTimeout(() => {
      if (generatedDocs.pdfUrl) {
        onDownload(generatedDocs.pdfUrl, generatedDocs.pdfFileName)
      }
    }, 400)
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-3xl mx-auto">
      {/* Success banner */}
      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-500/30 rounded-2xl p-6 sm:p-8 text-center space-y-3 shadow-md">
        <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
          <FileCheck2 className="w-9 h-9 animate-fade-in" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-emerald-950 tracking-tight">
          Laudo Montado com Sucesso!
        </h2>
        <p className="text-sm sm:text-base text-emerald-800 max-w-lg mx-auto">
          Os documentos no formato <strong>Word (.docx)</strong> e <strong>PDF (.pdf)</strong> foram
          gerados mantendo rigorosamente o layout e a diagramação das imagens.
        </p>
      </div>

      {/* Files Download Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* DOCX Card */}
        <Card className="border-2 border-blue-200 hover:border-[#0D7C9E] bg-white transition-all shadow-sm hover:shadow-md">
          <CardContent className="p-6 space-y-4 flex flex-col justify-between h-full">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#0D7C9E] flex items-center justify-center font-bold">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded uppercase">
                  Documento Word
                </span>
                <h3
                  className="text-sm font-bold text-gray-900 mt-1 truncate"
                  title={generatedDocs.docxFileName}
                >
                  {generatedDocs.docxFileName}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Formato .DOCX editável com imagens diagramadas
                </p>
              </div>
            </div>

            <Button
              type="button"
              onClick={() =>
                generatedDocs.docxUrl &&
                onDownload(generatedDocs.docxUrl, generatedDocs.docxFileName)
              }
              className="w-full bg-[#0D7C9E] hover:bg-[#09607A] text-white font-semibold text-xs h-10 rounded-lg gap-2 shadow-sm"
            >
              <Download className="w-4 h-4" />
              Baixar Laudo Word (.docx)
            </Button>
          </CardContent>
        </Card>

        {/* PDF Card */}
        <Card className="border-2 border-red-200 hover:border-red-500 bg-white transition-all shadow-sm hover:shadow-md">
          <CardContent className="p-6 space-y-4 flex flex-col justify-between h-full">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
                <FileDown className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold tracking-wider text-red-600 bg-red-50 px-2 py-0.5 rounded uppercase">
                  Documento PDF
                </span>
                <h3
                  className="text-sm font-bold text-gray-900 mt-1 truncate"
                  title={generatedDocs.pdfFileName}
                >
                  {generatedDocs.pdfFileName}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Pronto para impressão direta ou envio digital
                </p>
              </div>
            </div>

            <Button
              type="button"
              onClick={() =>
                generatedDocs.pdfUrl && onDownload(generatedDocs.pdfUrl, generatedDocs.pdfFileName)
              }
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold text-xs h-10 rounded-lg gap-2 shadow-sm"
            >
              <Download className="w-4 h-4" />
              Baixar Laudo PDF (.pdf)
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
        <Button
          type="button"
          size="lg"
          onClick={handleDownloadBoth}
          className="w-full sm:w-auto px-8 h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md gap-2"
        >
          <Sparkles className="w-5 h-5" />
          Baixar Ambos os Arquivos (Word + PDF)
        </Button>

        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={onReset}
          className="w-full sm:w-auto px-6 h-12 rounded-xl text-gray-700 hover:bg-gray-100 font-semibold text-sm gap-2"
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
