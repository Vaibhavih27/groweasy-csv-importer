"use client";

import { useCallback, useRef, useState } from "react";
import { UploadCloud, FileWarning } from "lucide-react";
import clsx from "clsx";

interface DropzoneProps {
  onFileSelected: (file: File) => void;
}

export function Dropzone({ onFileSelected }: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateAndEmit = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      if (!file.name.toLowerCase().endsWith(".csv")) {
        setError("Only .csv files are supported.");
        return;
      }
      setError(null);
      onFileSelected(file);
    },
    [onFileSelected]
  );

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          validateAndEmit(e.dataTransfer.files[0]);
        }}
        className={clsx(
          "flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-12 text-center transition-colors cursor-pointer",
          isDragging
            ? "border-accent bg-accent-soft"
            : "border-line hover:border-accent/60"
        )}
      >
        <UploadCloud className="h-9 w-9 text-accent" strokeWidth={1.5} />
        <p className="font-display text-lg font-medium">
          Drop your CSV here, or click to browse
        </p>
        <p className="text-sm text-ink/60">
          Facebook exports, Google Ads exports, Excel sheets, CRM exports — any layout works.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => validateAndEmit(e.target.files?.[0])}
        />
      </div>
      {error && (
        <div className="mt-3 flex items-center gap-2 text-sm text-signal-red">
          <FileWarning className="h-4 w-4" />
          {error}
        </div>
      )}
    </div>
  );
}