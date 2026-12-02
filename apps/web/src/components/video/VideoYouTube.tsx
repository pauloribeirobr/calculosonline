import { capaVideo, duracaoISO, findVideo } from '@/lib/videos'
import { JsonLd } from '@/components/seo/JsonLd'
import { VideoFacade } from './VideoFacade'

/**
 * Vídeo do canal dentro de um post (F93). Uso no MDX: `<VideoYouTube id="7Zc5sA6v814" />`.
 *
 * Os dados vêm de `src/lib/videos.ts`. O componente publica o `VideoObject` (o que deixa o Google mostrar o post com
 * miniatura de vídeo e na aba Vídeos) e a capa clicável; o player só carrega no clique (`VideoFacade`).
 * ID fora do registro quebra o build, de propósito: vídeo sem título e data não pode ir para o JSON-LD.
 */
export function VideoYouTube({ id }: { id: string }) {
  const video = findVideo(id)
  if (!video) throw new Error(`VideoYouTube: o vídeo ${id} não está em src/lib/videos.ts`)
  const capa = capaVideo(id)

  return (
    <figure className="not-prose my-8">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'VideoObject',
          name: video.titulo,
          description: video.descricao,
          thumbnailUrl: [capa],
          uploadDate: video.publicado,
          duration: duracaoISO(video.duracaoSeg),
          embedUrl: `https://www.youtube.com/embed/${id}`,
          inLanguage: 'pt-BR',
        }}
      />
      <VideoFacade id={id} titulo={video.titulo} capa={capa} />
      <figcaption className="mt-2 text-sm text-gray-500">
        Em vídeo: {video.titulo}{' '}
        <a
          href={`https://www.youtube.com/watch?v=${id}`}
          className="text-brand-600 hover:underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          (assistir no YouTube)
        </a>
      </figcaption>
    </figure>
  )
}
