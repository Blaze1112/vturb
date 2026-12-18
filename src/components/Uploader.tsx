"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BUCKET, MAX_UPLOAD_BYTES, SUPABASE_KEY, SUPABASE_URL } from "@/lib/config";

function readDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(v.duration) ? Math.round(v.duration) : null);
    };
    v.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    v.src = url;
  });
}

function uploadWithProgress(path: string, file: File, token: string, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", SUPABASE_KEY);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("Content-Type", file.type || "video/mp4");
    xhr.setRequestHeader("cache-control", "max-age=31536000");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else {
        let msg = `Erro ${xhr.status}`;
        try {
          msg = JSON.parse(xhr.responseText).message || msg;
        } catch {}
        reject(new Error(msg));
      }
    };
    xhr.onerror = () => reject(new Error("Falha de rede durante o upload"));
    xhr.send(file);
  });
}

export default function Uploader() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  function pick(f: File | undefined) {
    setError(null);
    if (!f) return;
    if (!f.type.startsWith("video/")) return setError("Escolha um ficheiro de vídeo (MP4 recomendado).");
    if (f.size > MAX_UPLOAD_BYTES)
      return setError(`O ficheiro tem ${(f.size / 1048576).toFixed(0)} MB. O limite actual é 50 MB por vídeo (plano gratuito do Supabase).`);
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
  }

  async function upload() {
    if (!file) return;
    setError(null);
    setProgress(0);
    try {
      const supabase = createClient();
      const { data: sess } = await supabase.auth.getSession();
      const session = sess.session;
      if (!session) throw new Error("Sessão expirada. Entre novamente.");
      const ext = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${session.user.id}/${crypto.randomUUID()}.${ext}`;
      const duration = await readDuration(file);
      await uploadWithProgress(path, file, session.access_token, setProgress);
      const { data: id, error: rpcError } = await supabase.rpc("vsl_create_video", {
        p_title: title.trim() || "Sem título",
        p_storage_path: path,
        p_duration: duration,
      });
      if (rpcError) throw rpcError;
      router.push(`/dashboard/v/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro no upload");
      setProgress(null);
    }
  }

  return (
    <div className="card p-4 space-y-3">
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files[0]);
        }}
        className="cursor-pointer rounded-xl border-2 border-dashed border-zinc-700 hover:border-rose-500/70 p-6 text-center"
      >
        <input ref={inputRef} type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={(e) => pick(e.target.files?.[0])} />
        {file ? (
          <div className="text-sm">
            <span className="font-semibold">{file.name}</span> · {(file.size / 1048576).toFixed(1)} MB
          </div>
        ) : (
          <div className="text-sm text-zinc-400">
            Arraste o vídeo para aqui ou <span className="text-rose-400 font-medium">clique para escolher</span>
            <div className="text-xs mt-1">MP4 (H.264) · até 50 MB</div>
          </div>
        )}
      </div>
      {file && (
        <div className="flex flex-col sm:flex-row gap-3">
          <input className="input" placeholder="Título do vídeo" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          <button className="btn-primary sm:w-48" onClick={upload} disabled={progress !== null}>
            {progress === null ? "Carregar vídeo" : `A carregar ${Math.round(progress * 100)}%`}
          </button>
        </div>
      )}
      {progress !== null && (
        <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
          <div className="h-full bg-rose-500 transition-[width]" style={{ width: `${progress * 100}%` }} />
        </div>
      )}
      {error && <p className="text-sm text-rose-400">{error}</p>}
    </div>
  );
}
