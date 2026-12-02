'use client'

import { useState } from 'react'

/**
 * Capa clicável do vídeo (F93): mostra só a thumbnail e um botão de play; o player do YouTube (domínio
 * `youtube-nocookie.com`, sem cookie até a pessoa dar play) só entra depois do clique. O iframe direto baixa cerca
 * de 1 MB de script na abertura da página e pesa no LCP e no INP, que contam para o Google.
 */
export function VideoFacade({ id, titulo, capa }: { id: string; titulo: string; capa: string }) {
  const [tocando, setTocando] = useState(false)

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-gray-900">
      {tocando ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={titulo}
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setTocando(true)}
          className="group absolute inset-0 h-full w-full"
          aria-label={`Assistir ao vídeo: ${titulo}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- imagem externa do YouTube, fora do otimizador */}
          <img
            src={capa}
            alt=""
            loading="lazy"
            decoding="async"
            width={1280}
            height={720}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <span className="absolute inset-0 bg-black/10 transition-colors group-hover:bg-black/0" />
          <span className="absolute left-1/2 top-1/2 flex h-16 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl bg-red-600 shadow-lg transition-transform group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="ml-1 h-8 w-8 fill-white" aria-hidden>
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  )
}
