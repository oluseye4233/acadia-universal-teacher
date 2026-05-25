import { FileUpload } from '@/components/knowledge/FileUpload'

export default function KnowledgeUploadPage() {
  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Upload Knowledge</h1>
        <p className="text-sm text-gray-500 mt-1">
          Upload documents, paste URLs, or enter text. ACADIA extracts concepts and builds your knowledge graph.
        </p>
      </div>

      <div className="card">
        <FileUpload />
      </div>

      <div className="mt-4 p-4 bg-gray-50 border border-gray-100 rounded-xl text-xs text-gray-500 space-y-1">
        <div className="font-medium text-gray-600 mb-2">Supported formats</div>
        <div>📄 PDF — research papers, textbooks, lesson plans</div>
        <div>📝 DOCX — Word documents, syllabi, notes</div>
        <div>📊 PPTX — presentation slides</div>
        <div>🌐 URL — web pages, articles, online resources</div>
        <div>📋 Plain text — any text content</div>
      </div>
    </div>
  )
}
