type ImageViewProps = {
  src: string
  alt: string
  onError: () => void
}

export function ImageView({ src, alt, onError }: ImageViewProps) {
  return <img className="media-image" src={src} alt={alt} onError={onError} />
}
