'use client'

// Drag-and-drop file upload component using react-dropzone
// Handles .xlsx file selection with visual states: idle, drag active, uploading

import { useDropzone } from 'react-dropzone'
import { Upload } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface FileDropzoneProps {
  onFileSelect: (file: File) => void
  disabled: boolean
}

export function FileDropzone({ onFileSelect, disabled }: FileDropzoneProps) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    },
    maxFiles: 1,
    disabled,
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        onFileSelect(acceptedFiles[0])
      }
    }
  })

  return (
    <Card
      {...getRootProps()}
      className={`
        border-2 border-dashed p-12 text-center cursor-pointer transition-colors
        ${isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-primary/50'}
      `}
    >
      <input {...getInputProps()} />

      <div className="flex flex-col items-center gap-4">
        <div className={`p-4 rounded-full ${isDragActive ? 'bg-primary/10' : 'bg-muted'}`}>
          <Upload className={`w-8 h-8 ${isDragActive ? 'text-primary' : 'text-muted-foreground'}`} />
        </div>

        <div className="space-y-2">
          {isDragActive ? (
            <p className="text-lg font-medium text-primary">
              Drop the Excel file here...
            </p>
          ) : (
            <>
              <p className="text-lg font-medium">
                Drag & drop your Excel file here
              </p>
              <p className="text-sm text-muted-foreground">
                or click to browse
              </p>
            </>
          )}
        </div>

        {!disabled && !isDragActive && (
          <Button type="button" variant="outline" size="sm">
            Browse Files
          </Button>
        )}

        {disabled && (
          <p className="text-sm text-muted-foreground">
            Processing file...
          </p>
        )}
      </div>
    </Card>
  )
}
