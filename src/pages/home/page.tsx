import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import * as htmlToImage from 'html-to-image';
import PptxGenJS from 'pptxgenjs';
import Toolbar from './components/Toolbar';
import MoodboardSlide from './components/MoodboardSlide';
import ConceptSlide from './components/ConceptSlide';
import SixViewSlide from './components/SixViewSlide';
import type { SlideData, SlideType, Annotation, ArrowLine } from '@/mocks/slideData';
import { mockSlides } from '@/mocks/slideData';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const noop = (..._args: any[]) => {};

const EXPORT_W = 1200;
const EXPORT_H = 675;

// ---- Capture a slide using the browser's OWN native rendering (SVG foreignObject) ----
// This guarantees the exported image matches the preview EXACTLY: letter-spacing,
// text baseline/centering and image object-fit are all rendered by the real browser,
// never re-computed by a JS canvas renderer.
async function captureSlideToCanvas(slideData: SlideData): Promise<HTMLCanvasElement> {
  // ---- Render the slide exactly as the preview shows it (no pre-processing) ----
  const container = document.createElement('div');
  container.style.cssText =
    'position:fixed;top:0;left:0;width:1200px;height:675px;opacity:0.001;pointer-events:none;z-index:-9999;overflow:hidden;background:#ffffff;';
  document.body.appendChild(container);

  const root = createRoot(container);

  const commonProps = {
    slide: slideData,
    isPreview: true,
    arrowToolActive: false,
    onImageChange: noop,
    onImageRemove: noop,
    onImageObjectFitChange: noop,
    onImageScaleChange: noop,
    onImagePanChange: noop,
    onTitleChange: noop,
    onSubtitleChange: noop,
    onTitleStyleChange: noop,
    onSubtitleStyleChange: noop,
    onTextBlockChange: noop,
    onTextBlockStyleChange: noop,
    onAnnotationTitleChange: noop,
    onAnnotationSubtitleChange: noop,
    onAnnotationTitleStyleChange: noop,
    onAnnotationSubtitleStyleChange: noop,
    onAddAnnotation: noop,
    onDeleteAnnotation: noop,
    onMoveAnnotation: noop,
    onRemoveAnnotationSubtitle: noop,
    onAddArrow: noop,
    onDeleteArrow: noop,
    onMoveArrowStart: noop,
    onMoveArrowEnd: noop,
    onArrowToolActiveChange: noop,
  };

  const slideType = inferSlideType(slideData);

  const element =
    slideType === 'moodboard' ? (
      <MoodboardSlide {...commonProps} />
    ) : slideType === 'sixview' ? (
      <SixViewSlide {...commonProps} />
    ) : (
      <ConceptSlide {...commonProps} />
    );

  root.render(element);

  // Wait for React render to commit
  await new Promise((r) => setTimeout(r, 300));

  const slideEl = container.firstChild as HTMLElement;

  // ---- Ensure all images are fully decoded before capture ----
  await new Promise<void>((resolve) => {
    const imgs = slideEl.querySelectorAll('img');
    if (imgs.length === 0) {
      resolve();
      return;
    }
    let loaded = 0;
    const check = () => {
      loaded++;
      if (loaded >= imgs.length) resolve();
    };
    imgs.forEach((img) => {
      if (img.complete && img.naturalWidth > 0) {
        check();
      } else {
        img.addEventListener('load', check, { once: true });
        img.addEventListener('error', check, { once: true });
      }
    });
  });

  // Make sure custom fonts are ready so text metrics match the preview exactly
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading errors
    }
  }

  // ---- Native browser render: DOM → Canvas directly, no SVG round-trip ----
  // html-to-image's toCanvas() hands the real DOM to the browser's own renderer
  // via SVG <foreignObject>, so object-fit, letter-spacing and text baselines
  // are pixel-identical to the preview. Using explicit canvas dimensions (not
  // pixelRatio) avoids any intermediate scaling that could degrade quality.
  const scale = 2;
  const canvasOut = await htmlToImage.toCanvas(slideEl, {
    width: EXPORT_W,
    height: EXPORT_H,
    canvasWidth: EXPORT_W * scale,
    canvasHeight: EXPORT_H * scale,
    backgroundColor: '#ffffff',
    cacheBust: true,
    style: {
      opacity: '1',
      transform: 'none',
    },
  });

  root.unmount();
  document.body.removeChild(container);

  return canvasOut;
}

const LAYOUT_VERSION = 7;

function inferSlideType(slide: SlideData): SlideType {
  const explicitType = (slide as Partial<SlideData>).type;
  if (explicitType === 'moodboard' || explicitType === 'sixview' || explicitType === 'concept') {
    return explicitType;
  }
  if (slide.id === 1) return 'moodboard';
  if (slide.id === 3) return 'sixview';
  if (slide.images.length >= 6) return 'sixview';
  if (slide.textBlocks.length > 0) return 'moodboard';
  return 'concept';
}

function mergeSlides(fresh: SlideData[], saved: SlideData[]): SlideData[] {
  const savedIds = new Set(saved.map((s) => s.id));
  const extraFresh = fresh.filter((s) => !savedIds.has(s.id));

  const merged = saved.map((savedSlide) => {
    const freshSlide = fresh.find((s) => s.id === savedSlide.id);

    if (!freshSlide) {
      return { ...savedSlide, type: inferSlideType(savedSlide) };
    }

    const mergedImages = freshSlide.images.map((freshImg) => {
      const savedImg = savedSlide.images.find((s) => s.id === freshImg.id);
      if (!savedImg) return freshImg;
      return {
        ...freshImg,
        objectFit: savedImg.objectFit || freshImg.objectFit,
        scale: savedImg.scale ?? freshImg.scale,
        panX: savedImg.panX,
        panY: savedImg.panY,
      };
    });

    // Refresh template annotation geometry (boxX/boxY) while keeping user text.
    // Keep the user's annotation text AND dragged position (boxX/boxY) so manual
    // placement persists across reloads and version bumps. Fresh defaults still
    // fill in any newly-added fields.
    const mergedAnnotations = freshSlide.annotations.map((freshAnno) => {
      const savedAnno = savedSlide.annotations.find((a) => a.id === freshAnno.id);
      if (!savedAnno) return freshAnno;
      return { ...freshAnno, ...savedAnno };
    });

    // Refresh template text blocks from fresh defaults, keep user-added ones.
    const freshTbIds = new Set(freshSlide.textBlocks.map((t) => t.id));
    const mergedTextBlocks = freshSlide.textBlocks.map((freshTb) => freshTb);
    savedSlide.textBlocks.forEach((t) => {
      if (!freshTbIds.has(t.id)) mergedTextBlocks.push(t);
    });

    return {
      ...savedSlide,
      type: freshSlide.type,
      images: mergedImages,
      annotations: mergedAnnotations,
      arrows: freshSlide.arrows,
      textBlocks: mergedTextBlocks,
    };
  });

  return [...merged, ...extraFresh];
}

// ---- Batch import: filename → slot resolution ----
// Format: {Code}_P{Page}_View  (Code = A/B/C/D…, each maps to a fixed 4-page block)
// e.g. A_OVERVIEW1.png = project A, product view FRONT (Overview1)
//      A_OVERVIEW2.png = project A, product view BACK (Overview2)

// Normalise a string by lowercasing and stripping everything except letters/digits.
function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, '');
}

// Convert full-width and variant-width characters to half-width equivalents.
// Covers:
//   – U+FF01..U+FF5E  (full-width ASCII)
//   – U+FE33..U+FE34  (presentation form vertical/low line, looks like ︱ / ︲)
//   – U+FE4D..U+FE4F  (dashed / wavy / double low lines)
//   – U+30FC           (katakana-hiragana prolonged sound mark ー, often looks like a dash)
function toHalfWidth(s: string): string {
  return s
    .replace(/[\uFF01-\uFF5E]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[\uFE33\uFE34\uFE4D\uFE4E\uFE4F]/g, '_')
    .replace(/\u30FC/g, '-');
}

// Unify common visual separators into a single "_" so the rest of the parser
// only has to deal with one delimiter.
function unifySeparators(s: string): string {
  // Spaces, em-dash, en-dash, minus sign, horizontal bar, etc. → "_"
  return s.replace(/[\s\u2013\u2014\u2212\u2500\u2501\u2010\u2011\u2012]/g, '_');
}

function codeToOffset(code: string): number {
  return (code.toUpperCase().charCodeAt(0) - 65) * 4; // A→0, B→4, C→8…
}

function findImageIdForView(slide: SlideData, viewToken: string): string | null {
  const v = normalizeName(viewToken);
  if (!v) return null;
  for (const img of slide.images) {
    const p = normalizeName(img.placeholder);
    if (p === v || p.includes(v)) return img.id;
  }
  return null;
}

interface ResolvedTarget {
  slideIdx: number;
  imageId: string;
  keywords: string[];
}

function resolveFilename(baseName: string, slides: SlideData[]): ResolvedTarget | null {
  // 1) Normalize full-width & variant-width characters
  let normalized = toHalfWidth(baseName);
  // 2) Unify all visual separators (spaces, dashes, etc.) into "_"
  normalized = unifySeparators(normalized);
  const parts = normalized.split('_').map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0) return null;

  let code: string | null = null;
  let page: number | null = null;
  let viewParts = parts;

  if (/^[a-zA-Z]$/.test(parts[0])) {
    code = parts[0].toUpperCase();
    viewParts = parts.slice(1);
  }

  if (viewParts.length > 0 && /^p\d+$/i.test(viewParts[0])) {
    page = parseInt(viewParts[0].slice(1), 10);
    viewParts = viewParts.slice(1);
  }

  const viewToken = viewParts[0] || '';
  const keywords = viewParts.slice(1);

  // No project code → legacy exact-placeholder match across all slides
  if (code === null) {
    const key = normalizeName(baseName);
    if (!key) return null;
    for (let i = 0; i < slides.length; i++) {
      for (const img of slides[i].images) {
        if (normalizeName(img.placeholder) === key) {
          return { slideIdx: i, imageId: img.id, keywords: [] };
        }
      }
    }
    return null;
  }

  const offset = codeToOffset(code);

  // Explicit page number → target that specific slide within the block
  if (page !== null) {
    const slideIdx = offset + (page - 1);
    if (slideIdx < 0 || slideIdx >= slides.length) return null;
    const imageId = findImageIdForView(slides[slideIdx], viewToken);
    return imageId ? { slideIdx, imageId, keywords } : null;
  }

  // No page → search the block; only resolve when the view is unique
  const matches: ResolvedTarget[] = [];
  for (let p = 0; p < 4; p++) {
    const slideIdx = offset + p;
    if (slideIdx >= slides.length) break;
    const imageId = findImageIdForView(slides[slideIdx], viewToken);
    if (imageId) matches.push({ slideIdx, imageId, keywords });
  }
  return matches.length === 1 ? matches[0] : null;
}

export default function Home() {
  const [slides, setSlides] = useState<SlideData[]>(mockSlides);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [arrowToolActive, setArrowToolActive] = useState(false);
  const [includeImages, setIncludeImages] = useState(true);
  const hasRestoredRef = useRef(false);
  const batchInputRef = useRef<HTMLInputElement>(null);
  const slideContainerRef = useRef<HTMLDivElement>(null);

  // Estimated JSON file size for the save menu display
  const estimatedFileSize = useMemo(() => {
    const data = includeImages ? slides : slides.map((s) => ({ ...s, images: s.images.map((img) => ({ ...img, imageData: null })) }));
    const json = JSON.stringify(data, null, 2);
    const bytes = new Blob([json]).size;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }, [slides, includeImages]);

  const currentSlide = slides[currentSlideIndex];

  const updateSlide = useCallback(
    (updater: (slide: SlideData) => SlideData) => {
      setSlides((prev) => {
        const next = [...prev];
        next[currentSlideIndex] = updater({ ...next[currentSlideIndex] });
        return next;
      });
    },
    [currentSlideIndex],
  );

  const handleImageChange = useCallback(
    (imageId: string, imageData: string) => {
      updateSlide((slide) => ({
        ...slide,
        images: slide.images.map((img) =>
          img.id === imageId ? { ...img, imageData } : img,
        ),
      }));
    },
    [updateSlide],
  );

  const handleImageRemove = useCallback(
    (imageId: string) => {
      updateSlide((slide) => ({
        ...slide,
        images: slide.images.map((img) =>
          img.id === imageId ? { ...img, imageData: null } : img,
        ),
      }));
    },
    [updateSlide],
  );

  const handleImageObjectFitChange = useCallback(
    (imageId: string, objectFit: 'cover' | 'contain' | 'fill') => {
      updateSlide((slide) => ({
        ...slide,
        images: slide.images.map((img) =>
          img.id === imageId ? { ...img, objectFit } : img,
        ),
      }));
    },
    [updateSlide],
  );

  const handleImageScaleChange = useCallback(
    (imageId: string, scale: number) => {
      updateSlide((slide) => ({
        ...slide,
        images: slide.images.map((img) =>
          img.id === imageId ? { ...img, scale } : img,
        ),
      }));
    },
    [updateSlide],
  );

  const handleImagePanChange = useCallback(
    (imageId: string, panX: number, panY: number) => {
      updateSlide((slide) => ({
        ...slide,
        images: slide.images.map((img) =>
          img.id === imageId ? { ...img, panX, panY } : img,
        ),
      }));
    },
    [updateSlide],
  );

  const handleTitleChange = useCallback(
    (newTitle: string) => {
      updateSlide((slide) => ({ ...slide, title: newTitle }));
    },
    [updateSlide],
  );

  const handleSubtitleChange = useCallback(
    (newSubtitle: string) => {
      updateSlide((slide) => ({ ...slide, subtitle: newSubtitle }));
    },
    [updateSlide],
  );

  const handleTitleStyleChange = useCallback(
    (styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => {
      updateSlide((slide) => {
        const updated = { ...slide };
        if (styles.fontSize !== undefined) updated.titleFontSize = styles.fontSize;
        if (styles.color !== undefined) updated.titleColor = styles.color;
        if (styles.letterSpacing !== undefined) updated.titleLetterSpacing = styles.letterSpacing;
        if (styles.fontWeight !== undefined) updated.titleFontWeight = styles.fontWeight;
        return updated;
      });
    },
    [updateSlide],
  );

  const handleSubtitleStyleChange = useCallback(
    (styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => {
      updateSlide((slide) => {
        const updated = { ...slide };
        if (styles.fontSize !== undefined) updated.subtitleFontSize = styles.fontSize;
        if (styles.color !== undefined) updated.subtitleColor = styles.color;
        if (styles.letterSpacing !== undefined) updated.subtitleLetterSpacing = styles.letterSpacing;
        if (styles.fontWeight !== undefined) updated.subtitleFontWeight = styles.fontWeight;
        return updated;
      });
    },
    [updateSlide],
  );

  const handleTextBlockChange = useCallback(
    (textId: string, newContent: string) => {
      updateSlide((slide) => ({
        ...slide,
        textBlocks: slide.textBlocks.map((tb) =>
          tb.id === textId ? { ...tb, content: newContent } : tb,
        ),
      }));
    },
    [updateSlide],
  );

  // ---- Annotation handlers ----
  const handleAnnotationTitleChange = useCallback(
    (id: string, value: string) => {
      updateSlide((slide) => ({
        ...slide,
        annotations: slide.annotations.map((a) =>
          a.id === id ? { ...a, labelText: value } : a,
        ),
      }));
    },
    [updateSlide],
  );

  const handleAnnotationSubtitleChange = useCallback(
    (id: string, value: string) => {
      updateSlide((slide) => ({
        ...slide,
        annotations: slide.annotations.map((a) =>
          a.id === id ? { ...a, detailText: value } : a,
        ),
      }));
    },
    [updateSlide],
  );

  const handleAnnotationTitleStyleChange = useCallback(
    (id: string, styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => {
      updateSlide((slide) => ({
        ...slide,
        annotations: slide.annotations.map((a) => {
          if (a.id !== id) return a;
          const updated = { ...a };
          if (styles.fontSize !== undefined) updated.titleFontSize = styles.fontSize;
          if (styles.color !== undefined) updated.titleColor = styles.color;
          if (styles.letterSpacing !== undefined) updated.titleLetterSpacing = styles.letterSpacing;
          if (styles.fontWeight !== undefined) updated.titleFontWeight = styles.fontWeight;
          return updated;
        }),
      }));
    },
    [updateSlide],
  );

  const handleAnnotationSubtitleStyleChange = useCallback(
    (id: string, styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => {
      updateSlide((slide) => ({
        ...slide,
        annotations: slide.annotations.map((a) => {
          if (a.id !== id) return a;
          const updated = { ...a };
          if (styles.fontSize !== undefined) updated.subtitleFontSize = styles.fontSize;
          if (styles.color !== undefined) updated.subtitleColor = styles.color;
          if (styles.letterSpacing !== undefined) updated.subtitleLetterSpacing = styles.letterSpacing;
          if (styles.fontWeight !== undefined) updated.subtitleFontWeight = styles.fontWeight;
          return updated;
        }),
      }));
    },
    [updateSlide],
  );

  const handleTextBlockStyleChange = useCallback(
    (textId: string, styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => {
      updateSlide((slide) => ({
        ...slide,
        textBlocks: slide.textBlocks.map((tb) => {
          if (tb.id !== textId) return tb;
          const updated = { ...tb };
          if (styles.fontSize !== undefined) updated.fontSize = styles.fontSize;
          if (styles.color !== undefined) updated.color = styles.color;
          if (styles.letterSpacing !== undefined) updated.letterSpacing = styles.letterSpacing;
          if (styles.fontWeight !== undefined) updated.fontWeight = styles.fontWeight;
          return updated;
        }),
      }));
    },
    [updateSlide],
  );

  const handleAddAnnotation = useCallback(
    (annotation: Annotation) => {
      updateSlide((slide) => ({
        ...slide,
        annotations: [...slide.annotations, annotation],
      }));
    },
    [updateSlide],
  );

  const handleDeleteAnnotation = useCallback(
    (id: string) => {
      updateSlide((slide) => ({
        ...slide,
        annotations: slide.annotations.filter((a) => a.id !== id),
      }));
    },
    [updateSlide],
  );

  const handleMoveAnnotation = useCallback(
    (id: string, boxX: number, boxY: number) => {
      updateSlide((slide) => ({
        ...slide,
        annotations: slide.annotations.map((a) =>
          a.id === id ? { ...a, boxX, boxY } : a,
        ),
      }));
    },
    [updateSlide],
  );

  const handleRemoveAnnotationSubtitle = useCallback(
    (id: string) => {
      updateSlide((slide) => ({
        ...slide,
        annotations: slide.annotations.map((a) =>
          a.id === id ? { ...a, detailText: '', showSubtitle: false } : a,
        ),
      }));
    },
    [updateSlide],
  );

  // ---- Arrow handlers ----
  const handleAddArrow = useCallback(
    (arrow: ArrowLine) => {
      updateSlide((slide) => ({
        ...slide,
        arrows: [...slide.arrows, arrow],
      }));
    },
    [updateSlide],
  );

  const handleDeleteArrow = useCallback(
    (id: string) => {
      updateSlide((slide) => ({
        ...slide,
        arrows: slide.arrows.filter((a) => a.id !== id),
      }));
    },
    [updateSlide],
  );

  const handleMoveArrowStart = useCallback(
    (id: string, x: number, y: number) => {
      updateSlide((slide) => ({
        ...slide,
        arrows: slide.arrows.map((a) =>
          a.id === id ? { ...a, startX: x, startY: y } : a,
        ),
      }));
    },
    [updateSlide],
  );

  const handleMoveArrowEnd = useCallback(
    (id: string, x: number, y: number) => {
      updateSlide((slide) => ({
        ...slide,
        arrows: slide.arrows.map((a) =>
          a.id === id ? { ...a, endX: x, endY: y } : a,
        ),
      }));
    },
    [updateSlide],
  );

  const handleToggleArrowTool = useCallback(() => {
    setArrowToolActive((prev) => !prev);
  }, []);

  // ---- Save / Load Project (JSON file) ----
  const handleSaveProject = useCallback(
    (withImages: boolean) => {
      try {
        const dataToSave = withImages
          ? slides
          : slides.map((s) => ({ ...s, images: s.images.map((img) => ({ ...img, imageData: null })) }));
        const json = JSON.stringify(dataToSave, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        link.download = `project-${timestamp}${withImages ? '' : '-textonly'}.json`;
        link.click();
        URL.revokeObjectURL(url);

        const toast = document.createElement('div');
        toast.className =
          'fixed bottom-6 right-6 bg-gray-900 text-white px-4 py-2.5 rounded-lg text-sm font-medium z-50 animate-[fadeIn_0.3s_ease] shadow-lg';
        toast.textContent = `Project saved! (${withImages ? 'with' : 'without'} images, ${(blob.size / 1024).toFixed(1)} KB)`;
        document.body.appendChild(toast);
        setTimeout(() => {
          toast.style.opacity = '0';
          toast.style.transition = 'opacity 0.3s';
          setTimeout(() => document.body.removeChild(toast), 300);
        }, 1500);
      } catch {
        const toast = document.createElement('div');
        toast.className =
          'fixed bottom-6 right-6 bg-red-100 text-red-700 px-4 py-2.5 rounded-lg text-sm font-medium z-50 shadow-lg';
        toast.textContent = 'Save failed. Please try again.';
        document.body.appendChild(toast);
        setTimeout(() => {
          toast.style.opacity = '0';
          toast.style.transition = 'opacity 0.3s';
          setTimeout(() => document.body.removeChild(toast), 300);
        }, 2000);
      }
    },
    [slides],
  );

  const handleLoadProject = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = reader.result as string;
          const data = JSON.parse(text);

          if (!Array.isArray(data) || data.length === 0) {
            throw new Error('Invalid project file');
          }

          for (const slide of data) {
            if (!slide.id || !Array.isArray(slide.images)) {
              throw new Error('Invalid slide data');
            }
            slide.type = slide.type || (slide.id === 1 ? 'moodboard' : slide.id === 3 ? 'sixview' : 'concept');
            slide.textBlocks = slide.textBlocks || [];
            slide.annotations = slide.annotations || [];
            slide.arrows = slide.arrows || [];
            slide.images = slide.images.map((img: Record<string, unknown>) => ({
              id: img.id || '',
              x: typeof img.x === 'number' ? img.x : 0,
              y: typeof img.y === 'number' ? img.y : 0,
              width: typeof img.width === 'number' ? img.width : 40,
              height: typeof img.height === 'number' ? img.height : 40,
              imageData: img.imageData || null,
              placeholder: img.placeholder || '',
              objectFit: img.objectFit || 'cover',
              scale: img.scale ?? 1,
              panX: img.panX ?? 50,
              panY: img.panY ?? 50,
            }));
          }

          setSlides(data as SlideData[]);
          setCurrentSlideIndex(0);
          setArrowToolActive(false);

          const toast = document.createElement('div');
          toast.className =
            'fixed bottom-6 right-6 bg-gray-900 text-white px-4 py-2.5 rounded-lg text-sm font-medium z-50 animate-[fadeIn_0.3s_ease] shadow-lg';
          toast.textContent = `Loaded ${data.length} slide(s)!`;
          document.body.appendChild(toast);
          setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.3s';
            setTimeout(() => document.body.removeChild(toast), 300);
          }, 1500);
        } catch (err) {
          const toast = document.createElement('div');
          toast.className =
            'fixed bottom-6 right-6 bg-red-100 text-red-700 px-4 py-2.5 rounded-lg text-sm font-medium z-50 shadow-lg';
          toast.textContent = `Load failed: ${err instanceof Error ? err.message : 'Invalid file'}`;
          document.body.appendChild(toast);
          setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.3s';
            setTimeout(() => document.body.removeChild(toast), 300);
          }, 2500);
        }
      };
      reader.readAsText(file);
    },
    [],
  );

  // ---- LocalStorage auto-save (text + arrows only, never images) ----
  const LOCAL_KEY = 'slide-editor-autosave';

  // ---- New file: clear autosave & reset to original mock slides ----
  const handleNewProject = useCallback(() => {
    try {
      localStorage.removeItem(LOCAL_KEY);
    } catch {
      // ignore
    }
    setSlides(mockSlides.map((s) => JSON.parse(JSON.stringify(s))));
    setCurrentSlideIndex(0);
    setArrowToolActive(false);

    const toast = document.createElement('div');
    toast.className =
      'fixed bottom-6 right-6 bg-gray-900 text-white px-4 py-2.5 rounded-lg text-sm font-medium z-50 animate-[fadeIn_0.3s_ease] shadow-lg';
    toast.textContent = 'New file started! Autosave cleared.';
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => document.body.removeChild(toast), 300);
    }, 1500);
  }, []);

  useEffect(() => {
    if (hasRestoredRef.current) return;
    hasRestoredRef.current = true;

    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (!raw) {
        setSlides(mockSlides);
        return;
      }

      const parsed = JSON.parse(raw);
      const isOldFormat = Array.isArray(parsed);
      const savedVersion = isOldFormat ? null : parsed.version;
      const savedSlides: SlideData[] = isOldFormat ? parsed : parsed.slides;

      if (!Array.isArray(savedSlides) || savedSlides.length === 0) {
        setSlides(mockSlides);
        return;
      }
      for (const slide of savedSlides) {
        if (!slide.id || !Array.isArray(slide.images)) {
          setSlides(mockSlides);
          return;
        }
      }

      if (savedVersion === LAYOUT_VERSION) {
        setSlides(savedSlides as SlideData[]);
        return;
      }

      // Version mismatch: merge fresh mock geometry with saved user content
      const merged = mergeSlides(mockSlides, savedSlides);
      setSlides(merged);

      // Immediately save with new version
      try {
        const dataWithoutImages = merged.map((s) => ({
          ...s,
          images: s.images.map((img) => ({ ...img, imageData: null })),
        }));
        localStorage.setItem(LOCAL_KEY, JSON.stringify({
          version: LAYOUT_VERSION,
          slides: dataWithoutImages,
        }));
      } catch {
        // ignore
      }
    } catch {
      setSlides(mockSlides);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hasRestoredRef.current) return;

    const timer = setTimeout(() => {
      try {
        const dataWithoutImages = slides.map((s) => ({
          ...s,
          images: s.images.map((img) => ({ ...img, imageData: null })),
        }));
        localStorage.setItem(LOCAL_KEY, JSON.stringify({
          version: LAYOUT_VERSION,
          slides: dataWithoutImages,
        }));
      } catch {
        // localStorage full — skip
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [slides]);

  // ---- Export handlers ----
  const handleExport = useCallback(
    async (format: 'png' | 'ppt') => {
      try {
        if (format === 'ppt') {
          const pptx = new PptxGenJS();
          pptx.defineLayout({ name: 'CUSTOM', width: '16', height: '9' });
          pptx.layout = 'CUSTOM';

          for (let i = 0; i < slides.length; i++) {
            const canvas = await captureSlideToCanvas(slides[i]);
            const pptSlide = pptx.addSlide();
            pptSlide.addImage({
              data: canvas.toDataURL('image/png'),
              x: 0,
              y: 0,
              w: 16,
              h: 9,
            });
          }

          await pptx.writeFile({ fileName: 'presentation.pptx' });
        } else {
          for (let i = 0; i < slides.length; i++) {
            const canvas = await captureSlideToCanvas(slides[i]);
            const link = document.createElement('a');
            link.download = `slide-${i + 1}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
            await new Promise((r) => setTimeout(r, 250));
          }
        }

        const toast = document.createElement('div');
        toast.className =
          'fixed bottom-6 right-6 bg-gray-900 text-white px-4 py-2.5 rounded-lg text-sm font-medium z-50 animate-[fadeIn_0.3s_ease] shadow-lg';
        toast.textContent = `Exported ${slides.length} slide(s) as ${format.toUpperCase()}!`;
        document.body.appendChild(toast);
        setTimeout(() => {
          toast.style.opacity = '0';
          toast.style.transition = 'opacity 0.3s';
          setTimeout(() => document.body.removeChild(toast), 300);
        }, 1500);
      } catch {
        const toast = document.createElement('div');
        toast.className =
          'fixed bottom-6 right-6 bg-red-100 text-red-700 px-4 py-2.5 rounded-lg text-sm font-medium z-50 shadow-lg';
        toast.textContent = 'Export failed. Please try again.';
        document.body.appendChild(toast);
        setTimeout(() => {
          toast.style.opacity = '0';
          toast.style.transition = 'opacity 0.3s';
          setTimeout(() => document.body.removeChild(toast), 300);
        }, 2000);
      }
    },
    [slides],
  );

  const handleQuickAddAnnotation = useCallback(() => {
    const newAnnotation: Annotation = {
      id: `anno-${Date.now()}`,
      labelText: 'Label',
      detailText: 'Detail',
      boxX: 42,
      boxY: 14,
      titleFontSize: 13,
      titleColor: '#ffffff',
      titleLetterSpacing: -25,
      titleFontWeight: 700,
      subtitleFontSize: 11,
      subtitleColor: '#e8e8e8',
      subtitleLetterSpacing: 0,
      subtitleFontWeight: 400,
    };
    updateSlide((slide) => ({
      ...slide,
      annotations: [...slide.annotations, newAnnotation],
    }));
  }, [updateSlide]);

  // ---- Duplicate & Delete slide ----
  const handleDuplicateSlide = useCallback(() => {
    setSlides((prev) => {
      const cloned: SlideData = JSON.parse(JSON.stringify(prev[currentSlideIndex]));
      cloned.id = Date.now();
      const next = [...prev];
      next.splice(currentSlideIndex + 1, 0, cloned);
      return next;
    });
    setCurrentSlideIndex((prev) => prev + 1);
    setArrowToolActive(false);

    const toast = document.createElement('div');
    toast.className =
      'fixed bottom-6 right-6 bg-gray-900 text-white px-4 py-2.5 rounded-lg text-sm font-medium z-50 animate-[fadeIn_0.3s_ease] shadow-lg';
    toast.textContent = 'Slide duplicated!';
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => document.body.removeChild(toast), 300);
    }, 1500);
  }, [currentSlideIndex]);

  // ---- Duplicate the first 4 slides as a new project group (B, C, D…) ----
  const handleDuplicateGroup = useCallback(() => {
    const groupSize = 4;
    const nextCode = String.fromCharCode(65 + Math.floor(slides.length / groupSize));

    setSlides((prev) => {
      const source = prev.slice(0, groupSize);
      const cloned = source.map((slide, i) => {
        const c: SlideData = JSON.parse(JSON.stringify(slide));
        c.id = Date.now() + i + 1;
        c.title = c.title.replace(/>([A-Z])<\/span>$/, `>${nextCode}</span>`);
        c.images = c.images.map((img) => ({ ...img, imageData: null }));
        return c;
      });
      return [...prev, ...cloned];
    });
    setArrowToolActive(false);

    const toast = document.createElement('div');
    toast.className =
      'fixed bottom-6 right-6 bg-gray-900 text-white px-4 py-2.5 rounded-lg text-sm font-medium z-50 animate-[fadeIn_0.3s_ease] shadow-lg';
    toast.textContent = `Added project ${nextCode} — 4 blank slides ready!`;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => document.body.removeChild(toast), 300);
    }, 1500);
  }, [slides.length]);

  const handleDeleteSlide = useCallback(() => {
    setSlides((prev) => {
      if (prev.length <= 1) {
        const toast = document.createElement('div');
        toast.className =
          'fixed bottom-6 right-6 bg-amber-100 text-amber-800 px-4 py-2.5 rounded-lg text-sm font-medium z-50 shadow-lg';
        toast.textContent = 'Cannot delete the only slide.';
        document.body.appendChild(toast);
        setTimeout(() => {
          toast.style.opacity = '0';
          toast.style.transition = 'opacity 0.3s';
          setTimeout(() => document.body.removeChild(toast), 300);
        }, 1500);
        return prev;
      }
      const next = [...prev];
      next.splice(currentSlideIndex, 1);
      return next;
    });
    setCurrentSlideIndex((prev) => {
      if (prev >= slides.length - 1) return Math.max(0, slides.length - 2);
      return prev;
    });
    setArrowToolActive(false);

    const toast = document.createElement('div');
    toast.className =
      'fixed bottom-6 right-6 bg-gray-900 text-white px-4 py-2.5 rounded-lg text-sm font-medium z-50 animate-[fadeIn_0.3s_ease] shadow-lg';
    toast.textContent = 'Slide deleted!';
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => document.body.removeChild(toast), 300);
    }, 1500);
  }, [currentSlideIndex, slides.length]);

  // ---- Move slide up / down (reorder) ----
  const handleMoveSlideUp = useCallback(() => {
    if (currentSlideIndex === 0) return;
    setSlides((prev) => {
      const next = [...prev];
      const temp = next[currentSlideIndex];
      next[currentSlideIndex] = next[currentSlideIndex - 1];
      next[currentSlideIndex - 1] = temp;
      return next;
    });
    setCurrentSlideIndex((prev) => prev - 1);
  }, [currentSlideIndex]);

  const handleMoveSlideDown = useCallback(() => {
    setSlides((prev) => {
      if (currentSlideIndex >= prev.length - 1) return prev;
      const next = [...prev];
      const temp = next[currentSlideIndex];
      next[currentSlideIndex] = next[currentSlideIndex + 1];
      next[currentSlideIndex + 1] = temp;
      return next;
    });
    setCurrentSlideIndex((prev) => prev + 1);
  }, [currentSlideIndex]);

  const handleBatchImport = useCallback(() => {
    const input = batchInputRef.current;
    if (!input) return;
    input.value = '';
    input.click();
  }, []);

  const handleBatchFilesSelected = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;

      // ---- DEBUG: always show how many files were received ----
      const receivedNames = files ? Array.from(files).map((f) => f.name).join(', ') : '(none)';
      const debugToast = document.createElement('div');
      debugToast.className =
        'fixed top-6 right-6 bg-blue-600 text-white px-4 py-3 rounded-lg text-sm font-bold z-[9999] shadow-xl';
      debugToast.innerHTML = `<div>📥 收到 ${files?.length ?? 0} 個檔案</div><div class="text-xs mt-1 font-normal text-blue-100">${receivedNames}</div>`;
      document.body.appendChild(debugToast);
      setTimeout(() => {
        debugToast.style.opacity = '0';
        debugToast.style.transition = 'opacity 0.5s';
        setTimeout(() => { if (debugToast.parentNode) document.body.removeChild(debugToast); }, 500);
      }, 6000);

      if (!files || files.length === 0) return;

      const matched: { slideIdx: number; imageId: string; file: File; keywords: string[] }[] = [];
      const unmatched: string[] = [];
      const diagnostics: string[] = [];

      Array.from(files).forEach((file) => {
        const baseName = file.name.replace(/\.[^/.]+$/, '').trim();
        const target = resolveFilename(baseName, slides);
        if (target) {
          matched.push({ slideIdx: target.slideIdx, imageId: target.imageId, file, keywords: target.keywords });
          diagnostics.push(`✅ <b>${file.name}</b> → slide:${target.slideIdx + 1} slot:${target.imageId} 詞:[${target.keywords.join('/') || '無'}]`);
        } else {
          unmatched.push(file.name);
          diagnostics.push(`❌ <b>${file.name}</b> → 無法解析（格式範例：A_MOODBOARD_詞1_詞2_詞3.png）`);
        }
      });

      if (matched.length === 0) {
        const toast = document.createElement('div');
        toast.className =
          'fixed bottom-6 right-6 bg-amber-100 text-amber-800 px-4 py-3 rounded-lg text-sm font-medium z-[9999] shadow-xl max-w-md';
        toast.innerHTML =
          `<div class="font-bold mb-1">⚠️ 沒有匹配到任何 slot</div>` +
          `<div class="text-xs text-amber-700">${diagnostics.join('<br/>')}</div>` +
          `<div class="text-xs text-amber-600 mt-2">命名格式：A_MOODBOARD.png / A_OVERVIEW1.png / A_P3_TOP.png / A_HIGHLIGHT.png</div>`;
        document.body.appendChild(toast);
        setTimeout(() => {
          toast.style.opacity = '0';
          toast.style.transition = 'opacity 0.5s';
          setTimeout(() => { if (toast.parentNode) document.body.removeChild(toast); }, 500);
        }, 10000);
        return;
      }

      const readFile = (file: File): Promise<string> =>
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });

      Promise.all(matched.map((m) => readFile(m.file))).then((dataUrls) => {
        setSlides((prev) => {
          const next = prev.map((slide) => ({
            ...slide,
            images: slide.images.map((img) => ({ ...img })),
            textBlocks: slide.textBlocks.map((tb) => ({ ...tb })),
          }));
          matched.forEach((m, i) => {
            const slide = next[m.slideIdx];
            if (!slide) return;
            slide.images = slide.images.map((img) =>
              img.id === m.imageId ? { ...img, imageData: dataUrls[i] } : img,
            );
            const keywords = m.keywords;
            if (keywords && keywords.length > 0) {
              const before = slide.textBlocks.slice(2).map((tb) => tb.content).join(' / ');
              slide.textBlocks = slide.textBlocks.map((tb, idx) => {
                const itemIndex = idx - 2;
                if (itemIndex >= 0 && itemIndex < keywords.length) {
                  return { ...tb, content: keywords[itemIndex] };
                }
                return tb;
              });
              const after = slide.textBlocks.slice(2).map((tb) => tb.content).join(' / ');
              diagnostics.push(`📝 slide ${m.slideIdx + 1} 關鍵詞: ${before} → ${after}`);
            }
          });
          return next;
        });

        const toast = document.createElement('div');
        if (unmatched.length > 0) {
          toast.className =
            'fixed bottom-6 right-6 bg-amber-100 text-amber-800 px-4 py-3 rounded-lg text-sm font-medium z-[9999] shadow-xl max-w-md';
        } else {
          toast.className =
            'fixed bottom-6 right-6 bg-green-700 text-white px-4 py-3 rounded-lg text-sm font-medium z-[9999] shadow-xl max-w-md';
        }
        toast.innerHTML =
          `<div class="font-bold mb-1">${matched.length} 張圖片已匯入${unmatched.length > 0 ? `（${unmatched.length} 個未匹配）` : ''}</div>` +
          `<div class="text-xs ${unmatched.length > 0 ? 'text-amber-700' : 'text-green-100'}">${diagnostics.join('<br/>')}</div>`;
        document.body.appendChild(toast);
        setTimeout(() => {
          toast.style.opacity = '0';
          toast.style.transition = 'opacity 0.5s';
          setTimeout(() => { if (toast.parentNode) document.body.removeChild(toast); }, 500);
        }, 12000);
      });
    },
    [slides],
  );

  const handleSlideChange = useCallback((index: number) => {
    setCurrentSlideIndex(index);
    setArrowToolActive(false);
  }, []);

  const renderSlide = () => {
    if (!currentSlide) return null;

    const slideType = inferSlideType(currentSlide);

    if (slideType === 'moodboard') {
      return (
        <MoodboardSlide
          slide={currentSlide}
          isPreview={false}
          onImageChange={handleImageChange}
          onImageRemove={handleImageRemove}
          onImageObjectFitChange={handleImageObjectFitChange}
          onImageScaleChange={handleImageScaleChange}
          onImagePanChange={handleImagePanChange}
          onTitleChange={handleTitleChange}
          onSubtitleChange={handleSubtitleChange}
          onTitleStyleChange={handleTitleStyleChange}
          onSubtitleStyleChange={handleSubtitleStyleChange}
          onTextBlockChange={handleTextBlockChange}
          onTextBlockStyleChange={handleTextBlockStyleChange}
        />
      );
    }

    if (slideType === 'sixview') {
      return (
        <SixViewSlide
          slide={currentSlide}
          isPreview={false}
          arrowToolActive={arrowToolActive}
          onImageChange={handleImageChange}
          onImageRemove={handleImageRemove}
          onImageObjectFitChange={handleImageObjectFitChange}
          onImageScaleChange={handleImageScaleChange}
          onImagePanChange={handleImagePanChange}
          onTitleChange={handleTitleChange}
          onSubtitleChange={handleSubtitleChange}
          onTitleStyleChange={handleTitleStyleChange}
          onSubtitleStyleChange={handleSubtitleStyleChange}
          onAnnotationTitleChange={handleAnnotationTitleChange}
          onAnnotationSubtitleChange={handleAnnotationSubtitleChange}
          onAnnotationTitleStyleChange={handleAnnotationTitleStyleChange}
          onAnnotationSubtitleStyleChange={handleAnnotationSubtitleStyleChange}
          onAddAnnotation={handleAddAnnotation}
          onDeleteAnnotation={handleDeleteAnnotation}
          onMoveAnnotation={handleMoveAnnotation}
          onRemoveAnnotationSubtitle={handleRemoveAnnotationSubtitle}
          onAddArrow={handleAddArrow}
          onDeleteArrow={handleDeleteArrow}
          onMoveArrowStart={handleMoveArrowStart}
          onMoveArrowEnd={handleMoveArrowEnd}
          onArrowToolActiveChange={setArrowToolActive}
        />
      );
    }

    if (slideType === 'concept') {
      return (
        <ConceptSlide
          slide={currentSlide}
          isPreview={false}
          arrowToolActive={arrowToolActive}
          onImageChange={handleImageChange}
          onImageRemove={handleImageRemove}
          onImageObjectFitChange={handleImageObjectFitChange}
          onImageScaleChange={handleImageScaleChange}
          onImagePanChange={handleImagePanChange}
          onTitleChange={handleTitleChange}
          onSubtitleChange={handleSubtitleChange}
          onTitleStyleChange={handleTitleStyleChange}
          onSubtitleStyleChange={handleSubtitleStyleChange}
          onTextBlockChange={handleTextBlockChange}
          onTextBlockStyleChange={handleTextBlockStyleChange}
          onAnnotationTitleChange={handleAnnotationTitleChange}
          onAnnotationSubtitleChange={handleAnnotationSubtitleChange}
          onAnnotationTitleStyleChange={handleAnnotationTitleStyleChange}
          onAnnotationSubtitleStyleChange={handleAnnotationSubtitleStyleChange}
          onAddAnnotation={handleAddAnnotation}
          onDeleteAnnotation={handleDeleteAnnotation}
          onMoveAnnotation={handleMoveAnnotation}
          onRemoveAnnotationSubtitle={handleRemoveAnnotationSubtitle}
          onAddArrow={handleAddArrow}
          onDeleteArrow={handleDeleteArrow}
          onMoveArrowStart={handleMoveArrowStart}
          onMoveArrowEnd={handleMoveArrowEnd}
          onArrowToolActiveChange={setArrowToolActive}
        />
      );
    }

    return (
      <ConceptSlide
        slide={currentSlide}
        isPreview={false}
        arrowToolActive={arrowToolActive}
        onImageChange={handleImageChange}
        onImageRemove={handleImageRemove}
        onImageObjectFitChange={handleImageObjectFitChange}
        onImageScaleChange={handleImageScaleChange}
        onImagePanChange={handleImagePanChange}
        onTitleChange={handleTitleChange}
        onSubtitleChange={handleSubtitleChange}
        onTitleStyleChange={handleTitleStyleChange}
        onSubtitleStyleChange={handleSubtitleStyleChange}
        onTextBlockChange={handleTextBlockChange}
        onTextBlockStyleChange={handleTextBlockStyleChange}
        onAnnotationTitleChange={handleAnnotationTitleChange}
        onAnnotationSubtitleChange={handleAnnotationSubtitleChange}
        onAnnotationTitleStyleChange={handleAnnotationTitleStyleChange}
        onAnnotationSubtitleStyleChange={handleAnnotationSubtitleStyleChange}
        onAddAnnotation={handleAddAnnotation}
        onDeleteAnnotation={handleDeleteAnnotation}
        onMoveAnnotation={handleMoveAnnotation}
        onRemoveAnnotationSubtitle={handleRemoveAnnotationSubtitle}
        onAddArrow={handleAddArrow}
        onDeleteArrow={handleDeleteArrow}
        onMoveArrowStart={handleMoveArrowStart}
        onMoveArrowEnd={handleMoveArrowEnd}
        onArrowToolActiveChange={setArrowToolActive}
      />
    );
  };

  return (
    <div className="w-full h-screen flex flex-col bg-gray-100">
      {/* Toolbar */}
      <Toolbar
        currentSlide={currentSlideIndex}
        totalSlides={slides.length}
        arrowToolActive={arrowToolActive}
        onSlideChange={handleSlideChange}
        onMoveSlideUp={handleMoveSlideUp}
        onMoveSlideDown={handleMoveSlideDown}
        onToggleArrowTool={handleToggleArrowTool}
        onAddAnnotation={handleQuickAddAnnotation}
        onBatchImport={handleBatchImport}
        onDuplicateSlide={handleDuplicateSlide}
        onDuplicateGroup={handleDuplicateGroup}
        onDeleteSlide={handleDeleteSlide}
        onExport={handleExport}
        onSaveProject={handleSaveProject}
        onLoadProject={handleLoadProject}
        onNewProject={handleNewProject}
        includeImages={includeImages}
        onIncludeImagesChange={setIncludeImages}
        estimatedFileSize={estimatedFileSize}
      />

      {/* Hidden batch file input */}
      <input
        ref={batchInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleBatchFilesSelected}
      />

      {/* Slide canvas */}
      <div className="flex-1 flex items-center justify-center p-6 overflow-auto">
        <div
          ref={slideContainerRef}
          className="w-full max-w-[1200px] bg-white shadow-lg"
          style={{ aspectRatio: '16/9' }}
        >
          {renderSlide()}
        </div>
      </div>

      {/* Bottom status bar */}
      <div className="h-7 bg-white border-t border-gray-200 flex items-center justify-between px-4 text-[11px] text-gray-400">
        <span>
          Edit Mode — Click text &amp; images to edit
        </span>
        <span>Slide Editor v1.0</span>
      </div>

      {/* Toast animation style */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}