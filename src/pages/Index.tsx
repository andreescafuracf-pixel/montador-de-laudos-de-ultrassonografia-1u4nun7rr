import React, { useState } from 'react'
import { useDocxParser } from '@/hooks/useDocxParser'
import { useImageManager } from '@/hooks/useImageManager'
import { useDocumentGenerator } from '@/hooks/useDocumentGenerator'
import { StepIndicator } from '@/components/StepIndicator'
import { DropZone } from '@/components/DropZone'
import { PatientDataCard } from '@/components/PatientDataCard'
import { ImageGallery } from '@/components/ImageGallery'
import { DocumentPreview } from '@/components/DocumentPreview'
import { GenerationResult } from '@/components/GenerationResult'
import { createDemoReportAndImages } from '@/utils/demoData'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  FileText,
  Image as ImageIcon,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Trash2,
  ShieldCheck,
  FileCheck,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

export default function Index() {
  const [currentStep, setCurrentStep] = useState<number>(1)
  const [maxAccessibleStep, setMaxAccessibleStep] = useState<number>(1)
  const [isLoadingDemo, setIsLoadingDemo] = useState(false)

  const {
    report,
    isLoading: isParsingDocx,
    parseFile,
    clearReport,
    updatePatientData,
    setReport,
  } = useDocxParser()

  const {
    images,
    isProcessing: isProcessingImages,
    addFiles,
    rotateImage,
    removeImage,
    toggleBiometry,
    moveImage,
    clearImages,
    setImages,
  } = useImageManager()

  const { isGenerating, progressStage, generatedDocs, generate, downloadFile, clearGenerated } =
    useDocumentGenerator()

  const { toast } = useToast()

  // Step advancement helpers
  const goToStep = (step: number) => {
    setCurrentStep(step)
    if (step > maxAccessibleStep) {
      setMaxAccessibleStep(step)
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDocxUploaded = async (files: FileList | File[]) => {
    if (files.length === 0) return
    const result = await parseFile(files[0])
    if (result) {
      goToStep(2)
    }
  }

  const handleLoadDemo = async () => {
    setIsLoadingDemo(true)
    try {
      const demo = await createDemoReportAndImages()
      setReport(demo.report)
      setImages(demo.images)
      goToStep(3)
      toast({
        title: 'Modo Demonstração Carregado!',
        description:
          'Laudo de exemplo com 6 imagens do ultrassom (incluindo biometria) pronto para testes.',
      })
    } catch (err) {
      console.error(err)
      toast({
        title: 'Erro ao carregar dados de teste',
        variant: 'destructive',
      })
    } finally {
      setIsLoadingDemo(false)
    }
  }

  const handleResetAll = () => {
    clearReport()
    clearImages()
    clearGenerated()
    setCurrentStep(1)
    setMaxAccessibleStep(1)
    toast({
      title: 'Sistema reiniciado',
      description: 'Todos os arquivos da sessão foram removidos com segurança da memória.',
    })
  }

  const handleGenerateDocuments = async () => {
    const success = await generate(report, images)
    if (success) {
      goToStep(4)
    }
  }

  const hasBiometry = images.some((img) => img.isBiometry)

  return (
    <div className="flex-1 flex flex-col">
      {/* Step Progress Bar */}
      <StepIndicator
        currentStep={currentStep}
        onStepClick={goToStep}
        maxAccessibleStep={maxAccessibleStep}
      />

      {/* Main Flow Body */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Quick Demo & Reset Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white/60 p-3.5 rounded-2xl border border-gray-200/80 backdrop-blur-xs">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-medium">Fluxo atual:</span>
            <Badge
              variant="outline"
              className="bg-[#0D7C9E]/10 text-[#0D7C9E] border-[#0D7C9E]/30 font-semibold text-xs"
            >
              Etapa {currentStep} de 4
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleLoadDemo}
              disabled={isLoadingDemo || isGenerating}
              className="h-8 text-xs font-semibold text-[#0D7C9E] border-[#0D7C9E]/30 hover:bg-[#E1F0F5] rounded-lg gap-1.5"
            >
              {isLoadingDemo ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              )}
              Testar com Exemplo Completo
            </Button>

            {(report || images.length > 0) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetAll}
                className="h-8 text-xs text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg gap-1"
                title="Limpar memória e começar de novo"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpar Sessão
              </Button>
            )}
          </div>
        </div>

        {/* ========================================================= */}
        {/* ETAPA 1: UPLOAD DO LAUDO WORD                            */}
        {/* ========================================================= */}
        {currentStep === 1 && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center space-y-2 max-w-2xl mx-auto">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                Importação do Laudo Word
              </h2>
              <p className="text-sm text-gray-500 leading-relaxed">
                Envie o arquivo Word (.docx) contendo o laudo clínico original. O sistema preservará
                o modelo visual, cabeçalho e tipografia sem alterar o conteúdo médico.
              </p>
            </div>

            {!report ? (
              <DropZone
                title="📄 ARRASTE O LAUDO WORD AQUI"
                subtitle="Formatos aceitos: .DOCX · .DOC (Processamento local)"
                accept=".docx,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
                icon="doc"
                badge="Etapa 1 de 4"
                onFilesSelected={handleDocxUploaded}
                disabled={isParsingDocx}
              />
            ) : (
              <div className="space-y-6">
                {/* Uploaded Card summary */}
                <div className="bg-emerald-50/80 border-2 border-emerald-500/40 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-md shadow-emerald-600/20">
                      <FileCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded uppercase">
                          Laudo Carregado
                        </span>
                        <span className="text-xs text-gray-500">
                          {report.paragraphs.length} parágrafos identificados
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-gray-900 mt-0.5">
                        {report.originalFileName}
                      </h4>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => clearReport()}
                      className="text-xs text-gray-600 hover:text-red-600 hover:bg-red-50"
                    >
                      Trocar Arquivo Word
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => goToStep(2)}
                      className="bg-[#0D7C9E] hover:bg-[#09607A] text-white text-xs font-semibold gap-1.5 shadow-sm"
                    >
                      Avançar para Imagens <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Patient data card extracted */}
                <PatientDataCard
                  patientData={report.patientData}
                  onUpdateField={updatePatientData}
                  fileName={report.originalFileName}
                />
              </div>
            )}

            {/* Bottom Actions for Step 1 */}
            {report && (
              <div className="flex justify-end pt-4">
                <Button
                  type="button"
                  size="lg"
                  onClick={() => goToStep(2)}
                  className="bg-[#0D7C9E] hover:bg-[#09607A] text-white font-bold text-sm px-8 h-12 rounded-xl shadow-md gap-2"
                >
                  Continuar para as Imagens
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* ETAPA 2: UPLOAD E ORGANIZAÇÃO DAS IMAGENS                */}
        {/* ========================================================= */}
        {currentStep === 2 && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center space-y-2 max-w-2xl mx-auto">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                Imagens do Exame de Ultrassom
              </h2>
              <p className="text-sm text-gray-500 leading-relaxed">
                Arraste as fotos do exame. Organize a ordem, gire se necessário e selecione qual é a{' '}
                <strong>Imagem de Medidas / Biometria</strong>.
              </p>
            </div>

            {images.length === 0 ? (
              <DropZone
                title="🖼️ ARRASTE AS IMAGENS DO EXAME AQUI"
                subtitle="Formatos: JPG · JPEG · PNG · WEBP (Seleção múltipla permitida)"
                accept="image/jpeg,image/png,image/webp"
                multiple
                icon="image"
                badge="Etapa 2 de 4"
                onFilesSelected={addFiles}
                disabled={isProcessingImages}
              />
            ) : (
              <ImageGallery
                images={images}
                onAddImages={addFiles}
                onRotate={rotateImage}
                onRemove={removeImage}
                onToggleBiometry={toggleBiometry}
                onMoveImage={moveImage}
                onClearAll={clearImages}
              />
            )}

            {/* Navigation buttons for Step 2 */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 border-t border-gray-200">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => goToStep(1)}
                className="w-full sm:w-auto text-gray-700 h-12 px-6 rounded-xl gap-2 font-semibold"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar ao Laudo
              </Button>

              <Button
                type="button"
                size="lg"
                disabled={images.length === 0}
                onClick={() => goToStep(3)}
                className="w-full sm:w-auto bg-[#0D7C9E] hover:bg-[#09607A] text-white font-bold text-sm px-8 h-12 rounded-xl shadow-md gap-2"
              >
                Continuar para Revisão
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* ETAPA 3: REVISÃO E PRÉ-VISUALIZAÇÃO                      */}
        {/* ========================================================= */}
        {currentStep === 3 && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center space-y-2 max-w-2xl mx-auto">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                Revisão do Laudo e Diagramação
              </h2>
              <p className="text-sm text-gray-500 leading-relaxed">
                Confira a disposição do laudo e das imagens nas páginas antes de exportar os
                arquivos finais.
              </p>
            </div>

            {report ? (
              <DocumentPreview report={report} images={images} />
            ) : (
              <div className="text-center p-8 bg-white rounded-2xl border border-gray-200 space-y-3">
                <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
                <p className="text-sm font-semibold text-gray-700">
                  Nenhum laudo Word foi carregado ainda.
                </p>
                <Button onClick={() => goToStep(1)} className="bg-[#0D7C9E] text-white text-xs">
                  Voltar à Etapa 1
                </Button>
              </div>
            )}

            {/* Step 3 Action Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-200">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => goToStep(2)}
                className="w-full sm:w-auto text-gray-700 h-12 px-6 rounded-xl gap-2 font-semibold"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar às Imagens
              </Button>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <Button
                  type="button"
                  size="lg"
                  disabled={!report || images.length === 0 || isGenerating}
                  onClick={handleGenerateDocuments}
                  className="w-full sm:w-auto bg-[#0D7C9E] hover:bg-[#09607A] text-white font-extrabold text-base px-10 h-14 rounded-2xl shadow-lg shadow-[#0D7C9E]/25 gap-2.5 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>{progressStage || 'Montando Documentos...'}</span>
                    </>
                  ) : (
                    <>
                      <FileText className="w-5 h-5" />
                      <span>GERAR DOCUMENTOS (Word + PDF)</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* ETAPA 4: DOWNLOAD DOS DOCUMENTOS GERADOS                 */}
        {/* ========================================================= */}
        {currentStep === 4 && (
          <div className="space-y-6 animate-fade-in">
            {generatedDocs ? (
              <GenerationResult
                generatedDocs={generatedDocs}
                onDownload={downloadFile}
                onReset={handleResetAll}
              />
            ) : (
              <div className="text-center p-12 bg-white rounded-2xl border border-gray-200 space-y-4">
                <FileText className="w-12 h-12 text-[#0D7C9E] mx-auto animate-pulse" />
                <h3 className="text-lg font-bold text-gray-900">Pronto para gerar os documentos</h3>
                <p className="text-sm text-gray-500 max-w-md mx-auto">
                  Clique no botão abaixo para iniciar a geração instantânea do Word e PDF.
                </p>
                <Button
                  type="button"
                  size="lg"
                  onClick={handleGenerateDocuments}
                  disabled={isGenerating}
                  className="bg-[#0D7C9E] hover:bg-[#09607A] text-white font-bold text-sm px-8 h-12 rounded-xl"
                >
                  {isGenerating ? 'Gerando...' : 'Gerar Documentos Agora'}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
