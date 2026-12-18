import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';

/**
 * Movimento com propósito — utilitários leves (sem dependências) para a vitrine pública.
 *  - Reveal: entrada por rolagem (IntersectionObserver compartilhado) com variantes.
 *  - Parallax: deslocamento sutil da imagem conforme a seção cruza a viewport (rAF + CSS vars).
 *  - useSceneProgress: progresso 0→1 de uma cena fixa (hero) para transições dirigidas pelo scroll.
 * Tudo é desligado quando o usuário prefere movimento reduzido.
 */

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let sharedObserver: IntersectionObserver | null = null;

function getObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return null;
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            sharedObserver?.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
    );
  }
  return sharedObserver;
}

export type RevealVariant = 'up' | 'left' | 'right' | 'scale' | 'fade' | 'clip';

export function Reveal({
  children,
  className = '',
  delay = 0,
  variant = 'up',
  as = 'div',
  id,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: RevealVariant;
  as?: 'div' | 'section' | 'article' | 'li' | 'figure' | 'header' | 'span' | 'h2' | 'p';
  id?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      el.classList.add('is-in');
      return;
    }
    const observer = getObserver();
    if (!observer) {
      el.classList.add('is-in');
      return;
    }
    observer.observe(el);
    return () => observer.unobserve(el);
  }, []);

  const Tag = as as 'div';
  const style = delay ? ({ '--reveal-delay': `${delay}ms` } as CSSProperties) : undefined;

  return (
    <Tag ref={ref as RefObject<HTMLDivElement>} id={id} className={`reveal reveal-${variant} ${className}`} style={style}>
      {children}
    </Tag>
  );
}

/**
 * Imagem com parallax vertical sutil. O pai deve ter `overflow: hidden` e dimensões definidas.
 * O deslocamento é aplicado em `--px` e a imagem mantém uma folga de escala (1.1) para não mostrar bordas.
 */
export function ParallaxImage({
  src,
  alt,
  strength = 28,
  className = '',
  loading = 'lazy',
  fetchPriority,
}: {
  src: string;
  alt: string;
  strength?: number;
  className?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
}) {
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    const frame = img?.parentElement;
    if (!img || !frame) return;
    if (prefersReducedMotion()) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = frame.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      if (rect.bottom < -120 || rect.top > vh + 120) return;
      // -1 (abaixo da viewport) → 0 (centralizada) → 1 (acima da viewport)
      const center = rect.top + rect.height / 2;
      const span = vh / 2 + rect.height / 2;
      const progress = Math.max(-1.2, Math.min(1.2, (center - vh / 2) / span));
      img.style.setProperty('--px', `${(progress * strength).toFixed(2)}px`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [strength]);

  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      className={`parallax ${className}`}
      draggable={false}
    />
  );
}

/** Define `--scene` (0→1) na seção conforme ela sai da viewport pelo topo. */
export function useSceneProgress<T extends HTMLElement>(ref: RefObject<T | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const height = rect.height || 1;
      const progress = Math.max(0, Math.min(1, -rect.top / height));
      el.style.setProperty('--scene', progress.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ref]);
}

/** Barra fina de progresso de leitura no topo das páginas públicas. */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
      el.style.setProperty('--scroll', progress.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return <div ref={ref} className="scroll-progress" aria-hidden="true" />;
}
