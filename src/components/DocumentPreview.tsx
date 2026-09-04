import React, { useState } from 'react'
import { ExtractedDocxContent } from '@/utils/docxProcessor'
import { ExamImage } from '@/utils/imageUtils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  FileText,
  ChevronLeft,
  ChevronRight,
  User,
  Calendar,
  Stethoscope,
  Ruler,
  AlertTriangle,
  Layers,
  Sparkles,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface DocumentPreviewProps {
  report: ExtractedDocxContent
  images: ExamImage[]
}

export function DocumentPreview({ report, images }: DocumentPreviewProps) {
  const [currentPage, setCurrentPage] = useState<number>(1)

  // Group images into preview pages:
  // Standard images: 2 per line, up to 4 per page
  // Biometry image: 1 full page or full width block
  const imagePages: ExamImage[][] = []
  let currentPageImages: ExamImage[] = []
  let pageScore = 0 // standard = 1, biometry = 2.5, max per page = 4

  for (const img of images) {
    const cost = img.isBiometry ? 2.5 : 1
    if (pageScore + cost > 4 && currentPageImages.length > 0) {
      imagePages.push(currentPageImages)
      currentPageImages = [img]
      pageScore = cost
    } else {
      currentPageImages.push(img)
      pageScore += cost
    }
  }
  if (currentPageImages.length > 0) {
    imagePages.push(currentPageImages)
  }

  const isPdf = Boolean(
    report.isPdfSource ||
    (report.pdfPages && report.pdfPages.length > 0) ||
    report.originalFileName.toLowerCase().endsWith('.pdf'),
  )

  const pdfPagesList = report.pdfPages || []
  const reportPagesCount = isPdf && pdfPagesList.length > 0 ? pdfPagesList.length : 1
  const totalPages = reportPagesCount + imagePages.length
  const biometryImage = images.find((i) => i.isBiometry)

  return (
    <div className="space-y-6">
      {/* Top summary bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#E1F0F5] text-[#0D7C9E] flex items-center justify-center font-bold">
            <User className="w-5 h-5" />
          </div>
          <div className="overflow-hidden">
            <p className="text-xs text-gray-400 font-medium">Paciente</p>
            <p className="text-sm font-bold text-gray-900 truncate">
              {report.patientData.patientName || 'Não informado'}
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#E1F0F5] text-[#0D7C9E] flex items-center justify-center font-bold">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">Data do Exame</p>
            <p className="text-sm font-bold text-gray-900">
              {report.patientData.examDate || 'Hoje'}
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#E1F0F5] text-[#0D7C9E] flex items-center justify-center font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">Estrutura do Documento</p>
            <p className="text-sm font-bold text-gray-900">
              {reportPagesCount} {reportPagesCount === 1 ? 'folha' : 'folhas'} de laudo +{' '}
              {images.length} fotos ({totalPages} págs.)
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#FFFDF5] text-[#D4A843] border border-[#D4A843]/30 flex items-center justify-center font-bold">
            <Ruler className="w-5 h-5" />
          </div>
          <div className="overflow-hidden">
            <p className="text-xs text-gray-400 font-medium">Imagem de Medidas</p>
            <p className="text-sm font-bold text-[#D4A843] truncate">
              {biometryImage ? biometryImage.name : 'Nenhuma definida'}
            </p>
          </div>
        </div>
      </div>

      {isPdf && (
        <div className="flex items-center gap-3 p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-900">
          <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <strong>Preservação visual 100% ativa:</strong> O documento Word gerado conterá as{' '}
            <strong>{reportPagesCount} folhas originais do PDF</strong> reproduzidas exatamente como
            estão no início, seguidas das páginas de fotos do exame.
          </div>
        </div>
      )}

      {!biometryImage && images.length > 0 && (
        <div className="flex items-center gap-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <strong>Atenção:</strong> Nenhuma imagem foi marcada como{' '}
            <em>"Imagem de Medidas / Biometria"</em>. Ela será formatada no tamanho padrão. Você
            pode voltar à etapa 2 se desejar destacar uma foto em tamanho expandido.
          </div>
        </div>
      )}

      {/* Main visual sheet preview */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Page thumbnails selector */}
        <div className="w-full lg:w-48 flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 shrink-0">
          {Array.from({ length: totalPages }).map((_, idx) => {
            const pageNum = idx + 1
            const isSelected = currentPage === pageNum
            const isReportPage = pageNum <= reportPagesCount
            const imagePageIndex = pageNum - reportPagesCount - 1

            return (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                className={cn(
                  'flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all w-full min-w-[140px] lg:min-w-0',
                  isSelected
                    ? 'border-[#0D7C9E] bg-[#E1F0F5]/60 ring-2 ring-[#0D7C9E]/30 font-bold text-[#0D7C9E]'
                    : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700',
                )}
              >
                <div
                  className={cn(
                    'w-7 h-9 rounded border flex items-center justify-center text-xs font-semibold shrink-0',
                    isSelected
                      ? 'bg-[#0D7C9E] text-white border-[#0D7C9E]'
                      : 'bg-gray-100 text-gray-500 border-gray-300',
                  )}
                >
                  {pageNum}
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold truncate">
                    {isReportPage
                      ? `Pág. ${pageNum}: Laudo${reportPagesCount > 1 ? ` (${pageNum}/${reportPagesCount})` : ''}`
                      : `Pág. ${pageNum}: Fotos`}
                  </p>
                  <p className="text-[10px] text-gray-400">
                    {isReportPage
                      ? isPdf
                        ? 'Folha original'
                        : 'Texto médico'
                      : `${imagePages[imagePageIndex]?.length || 0} fotos`}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        {/* Paper Container (Simulating A4 Page) */}
        <div className="flex-1 w-full flex flex-col items-center">
          {/* Pagination header */}
          <div className="w-full max-w-[700px] flex items-center justify-between mb-3 text-xs text-gray-500">
            <span className="font-semibold text-gray-700">
              Visualização da Página {currentPage} de {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-3.5 h-3.5 mr-1" /> Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                Próxima <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </div>

          {/* Paper sheet */}
          <div className="w-full max-w-[700px] min-h-[850px] bg-white rounded-lg shadow-xl border border-gray-200 p-8 sm:p-12 relative flex flex-col justify-between">
            {/* Simulation Header */}
            <div>
              <div className="border-b-2 border-[#0D7C9E] pb-3 mb-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-lg font-bold text-[#0D7C9E] tracking-tight uppercase">
                      Centro de Diagnóstico por Imagem
                    </h2>
                    <p className="text-xs text-gray-500">
                      Ultrassonografia Geral e Obstétrica de Alta Resolução
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px] font-mono text-gray-400">
                    A4 • 210 × 297 mm
                  </Badge>
                </div>
              </div>

              {/* REPORT PAGES CONTENT (PDF OR DOCX TEXT) */}
              {currentPage <= reportPagesCount && (
                <div className="space-y-4">
                  {isPdf && pdfPagesList[currentPage - 1] ? (
                    <div className="flex flex-col items-center">
                      <div className="w-full flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-[#0D7C9E] bg-[#E1F0F5] px-2.5 py-1 rounded-md">
                          Folha {currentPage} de {reportPagesCount} do PDF Original
                        </span>
                        <span className="text-[11px] text-gray-400">Layout 100% preservado</span>
                      </div>
                      <div className="w-full border border-gray-200 rounded-lg overflow-hidden shadow-xs bg-gray-50 flex items-center justify-center">
                        <img
                          src={pdfPagesList[currentPage - 1].dataUrl}
                          alt={`Folha ${currentPage} do laudo`}
                          className="w-full h-auto object-contain"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Patient mini box */}
                      <div className="bg-gray-50 rounded-lg p-3 border border-gray-200 text-xs text-gray-700 grid grid-cols-2 gap-2">
                        <div>
                          <span className="font-bold text-gray-900">Paciente: </span>
                          {report.patientData.patientName || '—'}
                        </div>
                        <div>
                          <span className="font-bold text-gray-900">Data: </span>
                          {report.patientData.examDate || '—'}
                        </div>
                        <div>
                          <span className="font-bold text-gray-900">Exame: </span>
                          {report.patientData.examType || '—'}
                        </div>
                        <div>
                          <span className="font-bold text-gray-900">Médico: </span>
                          {report.patientData.doctorName || '—'}{' '}
                          {report.patientData.crm ? `(${report.patientData.crm})` : ''}
                        </div>
                      </div>

                      <h3 className="text-center text-sm font-bold text-[#0D7C9E] my-4 uppercase tracking-wider">
                        Laudo do Exame
                      </h3>

                      {/* Render paragraphs or HTML */}
                      <div className="space-y-2 text-xs text-gray-800 leading-relaxed max-h-[500px] overflow-y-auto pr-2">
                        {report.paragraphs.length > 0 ? (
                          report.paragraphs.map((para, i) => (
                            <p key={i} className="my-1">
                              {para}
                            </p>
                          ))
                        ) : (
                          <div dangerouslySetInnerHTML={{ __html: report.htmlContent }} />
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* IMAGE PAGES CONTENT */}
              {currentPage > reportPagesCount && (
                <div className="space-y-4">
                  <h3 className="text-center text-sm font-bold text-[#0D7C9E] mb-4 uppercase tracking-wider">
                    Documentação Fotográfica do Exame
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {imagePages[currentPage - reportPagesCount - 1]?.map((img) => {
                      const isBiometry = img.isBiometry
                      return (
                        <div
                          key={img.id}
                          className={cn(
                            'relative rounded-lg border overflow-hidden p-1 flex flex-col items-center bg-gray-50',
                            isBiometry
                              ? 'col-span-1 sm:col-span-2 border-[#D4A843] bg-amber-50/40'
                              : 'border-gray-300',
                          )}
                        >
                          {isBiometry && (
                            <span className="absolute top-2 left-2 bg-[#D4A843] text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-xs z-10">
                              BIOMETRIA FETAL (18,46 × 10,74 cm)
                            </span>
                          )}
                          <div
                            className={cn(
                              'w-full flex items-center justify-center p-1',
                              isBiometry ? 'h-64' : 'h-36',
                            )}
                          >
                            <img
                              src={img.url}
                              alt={img.name}
                              className="max-h-full max-w-full object-contain rounded"
                              style={{ transform: `rotate(${img.rotation}deg)` }}
                            />
                          </div>
                          <p className="text-[10px] text-gray-500 text-center truncate max-w-full px-2 mt-1">
                            {img.name}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Simulation Footer */}
            <div className="border-t border-gray-200 pt-3 mt-8 flex justify-between items-center text-[10px] text-gray-400">
              <span>Laudo Eletrônico • Processamento 100% Local</span>
              <span>
                Página {currentPage} de {totalPages}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
