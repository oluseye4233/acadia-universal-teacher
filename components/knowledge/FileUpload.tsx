'use client'
import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const ACCEPTED_TYPES = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'text/plain': ['.txt'],
  'text/markdown': ['.md'],
}

export function FileUpload() {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [urlInput, setUrlInput] = useState('')
  const [mode, setMode] = useState<'file' | 'url'>('file')
  const router = useRouter()

  const onDrop = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setUploading(true)
    setError(null)

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const institutionId = (user.app_metadata as any)?.institution_id ?? user.user_metadata?.institution_id
      const ext = file.name.split('.').pop()?.toLowerCase()
      const sourceType = ext === 'pdf' ? 'pdf' : ext === 'docx' ? 'docx' : ext === 'md' ? 'md' : 'txt'

      // Create knowledge_asset record first
      const { data: asset, error: insertErr } = await supabase
        .from('knowledge_assets')
        .insert({
          institution_id: institutionId,
          title: file.name.replace(/\.[^.]+$/, ''),
          source_type: sourceType,
          processing_status: 'pending',
        })
        .select()
        .single()

      if (insertErr) throw insertErr

      // Upload to Supabase Storage
      const storagePath = `${institutionId}/${asset.id}/${file.name}`
      const { error: uploadErr } = await supabase.storage
        .from('institution-assets')
        .upload(storagePath, file, { upsert: true })

      if (uploadErr) throw uploadErr

      // Get public URL
      const { data: { publicUrl } } = supabase.storage.from('institution-assets').getPublicUrl(storagePath)

      await supabase.from('knowledge_assets')
        .update({ raw_content_url: publicUrl })
        .eq('id', asset.id)

      // Invoke parse-document Edge Function
      await supabase.functions.invoke('parse-document', {
        body: { storage_path: storagePath, source_type: sourceType, knowledge_asset_id: asset.id },
      })

      router.push(`/knowledge/${asset.id}`)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setUploading(false)
    }
  }, [router])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024, // 50MB
    disabled: uploading,
  })

  async function handleUrlIngest() {
    if (!urlInput.trim()) return
    setUploading(true)
    setError(null)

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const institutionId = (user.app_metadata as any)?.institution_id ?? user.user_metadata?.institution_id

      const { data: asset } = await supabase.from('knowledge_assets').insert({
        institution_id: institutionId,
        title: new URL(urlInput).hostname + ' — ' + new Date().toLocaleDateString(),
        source_type: 'url',
        raw_content_url: urlInput,
        processing_status: 'pending',
      }).select().single()

      await supabase.functions.invoke('parse-document', {
        body: { source_type: 'url', knowledge_asset_id: asset.id, url: urlInput },
      })

      router.push(`/knowledge/${asset.id}`)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Mode toggle */}
      <div className="flex gap-2 p-1 bg-gray-100 rounded-lg w-fit">
        <button
          onClick={() => setMode('file')}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${mode === 'file' ? 'bg-white shadow-sm' : 'text-gray-500'}`}
        >
          File Upload
        </button>
        <button
          onClick={() => setMode('url')}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${mode === 'url' ? 'bg-white shadow-sm' : 'text-gray-500'}`}
        >
          URL Ingest
        </button>
      </div>

      {mode === 'file' ? (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
            isDragActive ? 'border-primary-500 bg-primary-50' :
            uploading ? 'border-gray-200 bg-gray-50 cursor-wait' :
            'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
          }`}
        >
          <input {...getInputProps()} />
          <div className="text-4xl mb-3">📥</div>
          {uploading ? (
            <p className="text-gray-600 font-medium">Processing… ACADIA is building your knowledge graph.</p>
          ) : isDragActive ? (
            <p className="text-primary-600 font-medium">Drop to ingest</p>
          ) : (
            <>
              <p className="text-gray-700 font-medium mb-1">Drag & drop or click to upload</p>
              <p className="text-sm text-gray-400">PDF, DOCX, TXT, MD · Max 50MB</p>
            </>
          )}
        </div>
      ) : (
        <div className="flex gap-3">
          <input
            type="url"
            value={urlInput}
            onChange={e => setUrlInput(e.target.value)}
            placeholder="https://example.com/article"
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-primary-500"
            disabled={uploading}
          />
          <button
            onClick={handleUrlIngest}
            disabled={uploading || !urlInput.trim()}
            className="btn-primary"
          >
            {uploading ? 'Ingesting…' : 'Ingest URL'}
          </button>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {error}
        </div>
      )}
    </div>
  )
}
