'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { format } from 'date-fns'
import { Download, ImagePlus, Loader2, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useToast } from '@/hooks/use-toast'

type Xray = {
  id: string
  originalName: string
  description: string | null
  createdAt: string
}

const MAX_BYTES = 10 * 1024 * 1024
const ACCEPTED = 'image/jpeg,image/png,image/webp,image/gif'

const fileUrl = (patientId: string, id: string) =>
  `/api/patients/${patientId}/documents/${id}?download=true`

/**
 * A patient's x-ray images: upload, browse and open them full size. Stored as patient documents of type
 * XRAY, so they use the same storage, access rules and 10 MB limit as every other patient file. Inside a
 * treatment the list is that treatment's x-rays and new uploads are attached to it.
 */
export function XrayImages({
  patientId,
  treatmentId,
}: {
  patientId: string
  treatmentId?: string
}) {
  const { toast } = useToast()
  const [images, setImages] = useState<Xray[] | null>(null)
  const [uploading, setUploading] = useState(false)
  const [note, setNote] = useState('')
  const [open, setOpen] = useState<Xray | null>(null)
  const [deleting, setDeleting] = useState(false)
  const picker = useRef<HTMLInputElement>(null)

  const query = `type=XRAY${treatmentId ? `&treatmentId=${encodeURIComponent(treatmentId)}` : ''}`
  const load = useCallback(async () => {
    const response = await fetch(`/api/patients/${patientId}/documents?${query}`)
    const data = response.ok ? await response.json() : { documents: [] }
    setImages(data.documents ?? [])
  }, [patientId, query])

  useEffect(() => {
    load().catch(() => setImages([]))
  }, [load])

  async function upload(files: FileList | null) {
    if (!files?.length) return
    setUploading(true)
    let failed = 0
    for (const file of Array.from(files)) {
      if (file.size > MAX_BYTES) {
        failed++
        continue
      }
      const form = new FormData()
      form.append('file', file)
      form.append('documentType', 'XRAY')
      if (note.trim()) form.append('description', note.trim())
      if (treatmentId) form.append('treatmentId', treatmentId)
      const response = await fetch(`/api/patients/${patientId}/documents`, {
        method: 'POST',
        body: form,
      }).catch(() => null)
      if (!response?.ok) failed++
    }
    setUploading(false)
    setNote('')
    if (picker.current) picker.current.value = ''
    if (failed)
      toast({
        variant: 'destructive',
        title: 'Some x-rays were not saved',
        description: `${failed} file(s) failed. Use JPEG, PNG, WebP or GIF images up to 10 MB.`,
      })
    await load()
  }

  async function remove(image: Xray) {
    if (!window.confirm('Delete this x-ray image? It will be removed from the patient record.'))
      return
    setDeleting(true)
    const response = await fetch(`/api/patients/${patientId}/documents/${image.id}`, {
      method: 'DELETE',
    }).catch(() => null)
    setDeleting(false)
    if (!response?.ok) {
      toast({ variant: 'destructive', title: 'Could not delete the x-ray image' })
      return
    }
    setOpen(null)
    await load()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>X-ray images</CardTitle>
        <CardDescription>
          {treatmentId
            ? 'X-rays taken for this treatment'
            : "Store and view this patient's x-ray images"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Note, e.g. tooth number (optional)"
            aria-label="X-ray note"
            maxLength={200}
            className="sm:max-w-sm"
          />
          <input
            ref={picker}
            type="file"
            accept={ACCEPTED}
            multiple
            className="hidden"
            aria-label="Choose x-ray images"
            onChange={(event) => upload(event.target.files)}
          />
          <Button type="button" onClick={() => picker.current?.click()} disabled={uploading}>
            {uploading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="mr-2 h-4 w-4" />
            )}
            {uploading ? 'Uploading…' : 'Upload x-ray'}
          </Button>
        </div>

        {images === null ? (
          <p className="text-sm text-muted-foreground">Loading x-ray images…</p>
        ) : images.length === 0 ? (
          <p className="text-sm text-muted-foreground">No x-ray images yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {images.map((image) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setOpen(image)}
                className="group overflow-hidden rounded-xl border bg-black text-left"
                aria-label={`Open x-ray ${image.description || image.originalName}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fileUrl(patientId, image.id)}
                  alt={image.description || image.originalName}
                  loading="lazy"
                  className="aspect-square w-full object-cover transition group-hover:opacity-90"
                />
                <div className="bg-background px-3 py-2 text-xs">
                  <div className="truncate font-medium">
                    {image.description || image.originalName}
                  </div>
                  <div className="text-muted-foreground">
                    {format(new Date(image.createdAt), 'd MMM yyyy')}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={open !== null} onOpenChange={(value) => !value && setOpen(null)}>
        <DialogContent className="max-w-4xl">
          {open && (
            <>
              <DialogTitle>{open.description || open.originalName}</DialogTitle>
              <DialogDescription>
                {format(new Date(open.createdAt), 'd MMM yyyy, HH:mm')}
              </DialogDescription>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fileUrl(patientId, open.id)}
                alt={open.description || open.originalName}
                className="max-h-[70vh] w-full rounded-lg bg-black object-contain"
              />
              <div className="flex justify-end gap-2">
                <Button asChild variant="outline">
                  <a href={fileUrl(patientId, open.id)} download={open.originalName}>
                    <Download className="mr-2 h-4 w-4" /> Download
                  </a>
                </Button>
                <Button variant="destructive" onClick={() => remove(open)} disabled={deleting}>
                  <Trash2 className="mr-2 h-4 w-4" /> Delete
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  )
}
