import React from 'react'
import { ExtractedPatientData } from '@/utils/docxProcessor'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  ClipboardList,
  ShieldAlert,
  CheckCircle2,
  User,
  Calendar,
  Stethoscope,
  Award,
  Activity,
} from 'lucide-react'

interface PatientDataCardProps {
  patientData: ExtractedPatientData
  onUpdateField: (field: string, value: string) => void
  fileName: string
}

export function PatientDataCard({ patientData, onUpdateField, fileName }: PatientDataCardProps) {
  return (
    <Card className="border-gray-200 shadow-sm overflow-hidden bg-white">
      <CardHeader className="bg-gradient-to-r from-gray-50 to-white border-b border-gray-100 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#E1F0F5] text-[#0D7C9E] flex items-center justify-center font-bold">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                Dados Identificados no Laudo
                <span className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  {fileName.toLowerCase().endsWith('.pdf') ? 'Extraído do PDF' : 'Extraído do Word'}
                </span>
              </CardTitle>
              <CardDescription className="text-xs text-gray-500 truncate max-w-md">
                Origem: <span className="font-medium text-gray-700">{fileName}</span>
              </CardDescription>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {/* Nome da Paciente */}
          <div className="space-y-1.5 sm:col-span-2">
            <Label
              htmlFor="patientName"
              className="text-xs font-semibold text-gray-700 flex items-center gap-1.5"
            >
              <User className="w-3.5 h-3.5 text-[#0D7C9E]" />
              Nome da Paciente
            </Label>
            <Input
              id="patientName"
              value={patientData.patientName}
              onChange={(e) => onUpdateField('patientName', e.target.value)}
              placeholder="Ex: Maria Karollyna Rodrigues de Carvalho"
              className="h-10 text-sm font-medium focus-visible:ring-[#0D7C9E]"
            />
          </div>

          {/* Data do Exame */}
          <div className="space-y-1.5">
            <Label
              htmlFor="examDate"
              className="text-xs font-semibold text-gray-700 flex items-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5 text-[#0D7C9E]" />
              Data do Exame
            </Label>
            <Input
              id="examDate"
              value={patientData.examDate}
              onChange={(e) => onUpdateField('examDate', e.target.value)}
              placeholder="DD/MM/AAAA"
              className="h-10 text-sm focus-visible:ring-[#0D7C9E]"
            />
          </div>

          {/* Tipo do Exame */}
          <div className="space-y-1.5">
            <Label
              htmlFor="examType"
              className="text-xs font-semibold text-gray-700 flex items-center gap-1.5"
            >
              <Activity className="w-3.5 h-3.5 text-[#0D7C9E]" />
              Tipo do Exame
            </Label>
            <Input
              id="examType"
              value={patientData.examType}
              onChange={(e) => onUpdateField('examType', e.target.value)}
              placeholder="Ex: ULTRASSONOGRAFIA OBSTÉTRICA"
              className="h-10 text-sm focus-visible:ring-[#0D7C9E]"
            />
          </div>

          {/* Médico Responsável */}
          <div className="space-y-1.5">
            <Label
              htmlFor="doctorName"
              className="text-xs font-semibold text-gray-700 flex items-center gap-1.5"
            >
              <Stethoscope className="w-3.5 h-3.5 text-[#0D7C9E]" />
              Médico(a) Responsável
            </Label>
            <Input
              id="doctorName"
              value={patientData.doctorName}
              onChange={(e) => onUpdateField('doctorName', e.target.value)}
              placeholder="Ex: Dr. Roberto Silva"
              className="h-10 text-sm focus-visible:ring-[#0D7C9E]"
            />
          </div>

          {/* CRM */}
          <div className="space-y-1.5">
            <Label
              htmlFor="crm"
              className="text-xs font-semibold text-gray-700 flex items-center gap-1.5"
            >
              <Award className="w-3.5 h-3.5 text-[#0D7C9E]" />
              CRM / Registro
            </Label>
            <Input
              id="crm"
              value={patientData.crm}
              onChange={(e) => onUpdateField('crm', e.target.value)}
              placeholder="Ex: CRM/SP 123456"
              className="h-10 text-sm focus-visible:ring-[#0D7C9E]"
            />
          </div>

          {/* Idade Gestacional */}
          <div className="space-y-1.5 sm:col-span-3">
            <Label
              htmlFor="gestationalAge"
              className="text-xs font-semibold text-gray-700 flex items-center gap-1.5"
            >
              <Activity className="w-3.5 h-3.5 text-[#0D7C9E]" />
              Idade Gestacional / Observações Administrativas
            </Label>
            <Input
              id="gestationalAge"
              value={patientData.gestationalAge}
              onChange={(e) => onUpdateField('gestationalAge', e.target.value)}
              placeholder="Ex: 24 semanas e 3 dias (DUM)"
              className="h-10 text-sm focus-visible:ring-[#0D7C9E]"
            />
          </div>
        </div>

        {/* Advisory footnote */}
        <div className="pt-2 flex items-center gap-2 text-xs text-amber-800 bg-amber-50/80 p-2.5 rounded-lg border border-amber-200">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <em>Nota ética:</em> Os campos acima são para fins de conferência administrativa e
            nomenclatura de arquivos. Alterações no conteúdo médico diagnóstico devem ser realizadas
            diretamente no laudo original.
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
