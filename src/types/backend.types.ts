// ── Backend PHP response types (matches real API) ──

export interface Endereco {
  zip_code: string
  street: string
  number: string
  complement: string
  neighborhood: string
  city_name: string
  state: string
}

export interface Cnae {
  subclasse: string
  denominacao: string
}

export interface Contato {
  cpf: string
  nome: string
  email: string
  phone: string
  whatsapp: string
  role: string
  profissao: string
  legal_representative: boolean
  is_signatory: boolean
  is_witness: boolean
  is_consultant: boolean
  is_reviewer: boolean
  /** Sócio que representa a parte na qualificação do contrato. */
  is_qualifying_partner: boolean
  endereco?: Endereco | null
  [key: string]: unknown
}

/** Mediador do documento — assina como MEDIADOR só quando `is_signatory`. */
export interface Mediador {
  nome: string
  email: string
  cpf: string
  is_signatory: boolean
}

export interface Empresa {
  cnpj: string
  razao_social: string
  phone: string
  whatsapp: string
  email: string
  cnae_principal: Cnae | null
  cnaes_secundarios: Cnae[]
  endereco?: Endereco | null
  contatos: Contato[]
  [key: string]: unknown
}

export interface ProcessoInfo {
  process_number: string
  title?: string
  objeto_do_contrato?: string
  valores_e_multas?: string
  date_start?: string | null
  date_end?: string | null
  /** null quando o documento foi criado sem mediador. */
  mediador?: Mediador | null
}

/** Reunião que gerou a ata (só em ata). Campos vazios vêm omitidos. */
export interface ReuniaoInfo {
  titulo?: string | null
  plataforma?: string | null
  /** YYYY-MM-DD */
  data?: string | null
  /** HH:mm */
  hora_inicio?: string | null
  duracao_minutos?: number | null
  /** Quem entrou na reunião, inclusive quem não falou. */
  presentes?: string[] | null
  quem_falou?: string[] | null
  [key: string]: unknown
}

export interface ProcessMetadata {
  processo?: ProcessoInfo
  contratantes?: Empresa[]
  contratadas?: Empresa[]
  reuniao?: ReuniaoInfo | null
  [key: string]: unknown
}

// ── Document / Process ──

import type { ContextFileRef } from './storage.types.js'
export type { ContextFileRef }

export interface PromptItem {
  id: string
  prompt: string
  length?: string | null
}

export interface ProcessDocumentData {
  process_document_id: number
  skeleton?: string | null
  prompts: PromptItem[]
  context_files: ContextFileRef[]
}

export interface BackendProcessDocumentResponse {
  document: ProcessDocumentData
  metadata: ProcessMetadata
}

// ── Report back to backend ──

export type DocumentStatus = 'PROCESSING' | 'GENERATED' | 'FAILED'

export interface PromptResult {
  prompt_id: string
  result_html: string
}

export interface AiUsageReport {
  provider: string
  model: string
  ai_calls: number
  input_tokens: number
  output_tokens: number
  cache_write_tokens: number
  cache_read_tokens: number
  estimated_cost_usd: number | null
}

export interface DocumentResultPayload {
  status: DocumentStatus
  prompts: PromptResult[]
  error_message: string | null
  usage: AiUsageReport | null
}

// ── Sign Task Data ──

/** Qualificação na prova de assinatura. 'MEDIADOR' é o responsável pelo processo. */
export type SignaturePartyType = 'CONTRATANTE' | 'CONTRATADA' | 'MEDIADOR'

export interface Signature {
  name: string
  cpf: string
  email: string
  party_type: SignaturePartyType
}

export interface SignDocument {
  id: number
  title: string
  process_number: string
  html_content: string
}

export interface BackendSignDocumentResponse {
  document: SignDocument
  signatures: Signature[]
}

export interface SignatoryResult {
  name: string
  email: string
  share_link: string
}

export interface SignTaskResultPayload {
  status: DocumentStatus
  contraktor_contract_id?: string
  gcs_path?: string
  signatories?: SignatoryResult[]
  error_message: string | null
}
