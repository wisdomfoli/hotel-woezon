type PhotoProps = {
  name: string;
  alt: string;
  /** Largeur affichée, pour que le téléphone ne télécharge que la petite version. */
  sizes: string;
  className?: string;
  priority?: boolean;
};

export function Photo({ name, alt, sizes, className = "", priority = false }: PhotoProps) {
  return (
    <img
      src={`/photos/${name}-1280.webp`}
      srcSet={`/photos/${name}-640.webp 640w, /photos/${name}-1280.webp 1280w`}
      sizes={sizes}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      className={`bg-trait object-cover ${className}`}
    />
  );
}
