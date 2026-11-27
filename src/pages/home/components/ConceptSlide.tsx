import { useRef, useState, useEffect, useCallback } from 'react';
import type { SlideData, Annotation, ArrowLine } from '@/mocks/slideData';
import ImageSlot from './ImageSlot';
import EditableText from './EditableText';
import AnnotationBox from './AnnotationBox';

interface ConceptSlideProps {
  slide: SlideData;
  isPreview: boolean;
  arrowToolActive: boolean;
  onImageChange: (imageId: string, imageData: string) => void;
  onImageRemove: (imageId: string) => void;
  onImageObjectFitChange: (imageId: string, objectFit: 'cover' | 'contain' | 'fill') => void;
  onImageScaleChange: (imageId: string, scale: number) => void;
  onImagePanChange?: (imageId: string, panX: number, panY: number) => void;
  onTitleChange: (newTitle: string) => void;
  onSubtitleChange: (newSubtitle: string) => void;
  onTitleStyleChange?: (styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => void;
  onSubtitleStyleChange?: (styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => void;
  onTextBlockChange: (textId: string, newContent: string) => void;
  onTextBlockStyleChange?: (textId: string, styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => void;
  onAnnotationTitleChange: (id: string, value: string) => void;
  onAnnotationSubtitleChange: (id: string, value: string) => void;
  onAnnotationTitleStyleChange?: (id: string, styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => void;
  onAnnotationSubtitleStyleChange?: (id: string, styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => void;
  onAddAnnotation: (annotation: Annotation) => void;
  onDeleteAnnotation: (id: string) => void;
  onMoveAnnotation: (id: string, boxX: number, boxY: number) => void;
  onRemoveAnnotationSubtitle?: (id: string) => void;
  onAddArrow: (arrow: ArrowLine) => void;
  onDeleteArrow: (id: string) => void;
  onMoveArrowStart: (id: string, x: number, y: number) => void;
  onMoveArrowEnd: (id: string, x: number, y: number) => void;
  onArrowToolActiveChange: (active: boolean) => void;
}

// Small drag handle component for arrow endpoints
function ArrowEndpointHandle({
  x,
  y,
  isPreview,
  onMouseDown,
  onDelete,
}: {
  x: number;
  y: number;
  isPreview: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onDelete: () => void;
}) {
  if (isPreview) return null;

  return (
    <div
      className="absolute z-20 group/handle cursor-grab active:cursor-grabbing flex items-center justify-center"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: '24px',
        height: '24px',
        transform: 'translate(-50%, -50%)',
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
        onMouseDown(e);
      }}
    >
      <div className="relative w-4 h-4">
        <div className="w-3 h-3 rounded-full bg-[#999999] border-2 border-white hover:bg-[#666666] transition-colors" />
        <button
          type="button"
          className="absolute -top-2 -right-2 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] flex items-center justify-center opacity-0 group-hover/handle:opacity-100 transition-opacity hover:bg-red-600 whitespace-nowrap cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onDelete();
          }}
        >
          <i className="ri-close-line"></i>
        </button>
      </div>
    </div>
  );
}

export default function ConceptSlide({
  slide,
  isPreview,
  arrowToolActive,
  onImageChange,
  onImageRemove,
  onImageObjectFitChange,
  onImageScaleChange,
  onImagePanChange,
  onTitleChange,
  onSubtitleChange,
  onTitleStyleChange,
  onSubtitleStyleChange,
  onTextBlockChange,
  onTextBlockStyleChange,
  onAnnotationTitleChange,
  onAnnotationSubtitleChange,
  onAnnotationTitleStyleChange,
  onAnnotationSubtitleStyleChange,
  onAddAnnotation,
  onDeleteAnnotation,
  onMoveAnnotation,
  onRemoveAnnotationSubtitle,
  onAddArrow,
  onDeleteArrow,
  onMoveArrowStart,
  onMoveArrowEnd,
  onArrowToolActiveChange,
}: ConceptSlideProps) {
  const slideRef = useRef<HTMLDivElement>(null);
  const [arrowStart, setArrowStart] = useState<{ x: number; y: number } | null>(null);
  const [previewPos, setPreviewPos] = useState<{ x: number; y: number } | null>(null);
  const [draggingEndpoint, setDraggingEndpoint] = useState<{
    arrowId: string;
    which: 'start' | 'end';
  } | null>(null);
  const dragRef = useRef({ mouseX: 0, mouseY: 0, origX: 0, origY: 0 });
  const [activeArrowId, setActiveArrowId] = useState<string | null>(null);

  // Reset arrow drawing state when tool is toggled off
  useEffect(() => {
    if (!arrowToolActive) {
      setArrowStart(null);
      setPreviewPos(null);
    }
  }, [arrowToolActive]);

  // Endpoint drag
  useEffect(() => {
    if (!draggingEndpoint) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!slideRef.current) return;
      const rect = slideRef.current.getBoundingClientRect();
      const dx = ((e.clientX - dragRef.current.mouseX) / rect.width) * 100;
      const dy = ((e.clientY - dragRef.current.mouseY) / rect.height) * 100;
      const newX = Math.max(0, Math.min(100, dragRef.current.origX + dx));
      const newY = Math.max(0, Math.min(100, dragRef.current.origY + dy));
      if (draggingEndpoint.which === 'start') {
        onMoveArrowStart(draggingEndpoint.arrowId, newX, newY);
      } else {
        onMoveArrowEnd(draggingEndpoint.arrowId, newX, newY);
      }
    };

    const handleMouseUp = () => {
      setDraggingEndpoint(null);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [draggingEndpoint, onMoveArrowStart, onMoveArrowEnd]);

  const getPositionFromEvent = useCallback((e: React.MouseEvent): { x: number; y: number } => {
    if (!slideRef.current) return { x: 0, y: 0 };
    const rect = slideRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    };
  }, []);

  const handleSlideMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const target = e.target as HTMLElement;

      // 點擊空白處清除激活箭頭拖曳點
      if (!target.closest('[data-arrow-line]') && !target.closest('[data-arrow-handle]')
          && !target.closest('[data-annotation]') && !target.closest('[data-image-slot]')) {
        setActiveArrowId(null);
      }

      if (!arrowToolActive || isPreview) return;

      if (target.closest('[data-annotation]')) return;
      if (target.closest('[data-image-slot]')) return;
      if (target.closest('[data-arrow-handle]')) return;

      const pos = getPositionFromEvent(e);

      if (!arrowStart) {
        setArrowStart(pos);
        setPreviewPos(pos);
      } else {
        // Second click — create independent arrow
        const newArrow: ArrowLine = {
          id: `arrow-${Date.now()}`,
          startX: arrowStart.x,
          startY: arrowStart.y,
          endX: pos.x,
          endY: pos.y,
        };
        onAddArrow(newArrow);
        setArrowStart(null);
        setPreviewPos(null);
        onArrowToolActiveChange(false);
      }
    },
    [arrowToolActive, isPreview, arrowStart, getPositionFromEvent, onAddArrow, onArrowToolActiveChange],
  );

  const handleSlideMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!arrowToolActive || !arrowStart) return;
      const pos = getPositionFromEvent(e);
      setPreviewPos(pos);
    },
    [arrowToolActive, arrowStart, getPositionFromEvent],
  );

  const handleEndpointMouseDown = useCallback(
    (e: React.MouseEvent, arrowId: string, which: 'start' | 'end') => {
      if (isPreview) return;
      e.stopPropagation();
      e.preventDefault();
      const arrow = slide.arrows.find((a) => a.id === arrowId);
      if (!arrow) return;
      setDraggingEndpoint({ arrowId, which });
      const orig = which === 'start'
        ? { x: arrow.startX, y: arrow.startY }
        : { x: arrow.endX, y: arrow.endY };
      dragRef.current = {
        mouseX: e.clientX,
        mouseY: e.clientY,
        origX: orig.x,
        origY: orig.y,
      };
    },
    [isPreview, slide.arrows],
  );



  const cursorClass = arrowToolActive && !isPreview
    ? 'cursor-crosshair'
    : '';

  return (
    <div
      ref={slideRef}
      className={`w-full h-full relative bg-white overflow-hidden ${cursorClass}`}
      onMouseDown={handleSlideMouseDown}
      onMouseMove={handleSlideMouseMove}
    >
      {/* Light gray trapezoid via SVG for html2canvas compatibility */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <polygon points="40,0 100,0 100,100 30,100" fill="#f2f2f2" />
      </svg>

      {/* Top header */}
      <div className="absolute top-8 left-12 z-10">
        <div className="flex items-baseline gap-1.5">
          <span className="text-sm font-medium text-[#777777]">Project</span>
          <EditableText
            content={slide.title}
            fontSize={slide.titleFontSize ?? 14}
            color={slide.titleColor ?? '#777777'}
            letterSpacing={slide.titleLetterSpacing ?? 0}
            fontWeight={slide.titleFontWeight ?? 600}
            isPreview={isPreview}
            tag="span"
            className="font-semibold"
            onChange={onTitleChange}
            onStyleChange={onTitleStyleChange}
          />
        </div>
      </div>

      <div className="absolute top-8 right-12 z-10">
        <span className="text-[11px] text-[#bbbbbb] tracking-wide">
          &copy; COPYRIGHT INNODISK CORPORATION
        </span>
      </div>

      {/* Product image slots */}
      {slide.images.map((img) => (
        <ImageSlot
          key={img.id}
          x={img.x}
          y={img.y}
          width={img.width}
          height={img.height}
          imageData={img.imageData}
          placeholder={img.placeholder}
          objectFit={img.objectFit || 'cover'}
          scale={img.scale || 1}
          panX={img.panX}
          panY={img.panY}
          isPreview={isPreview}
          onImageChange={(data) => onImageChange(img.id, data)}
          onImageRemove={() => onImageRemove(img.id)}
          onObjectFitChange={(fit) => onImageObjectFitChange(img.id, fit)}
          onScaleChange={(s) => onImageScaleChange(img.id, s)}
          onPanChange={(px, py) => onImagePanChange?.(img.id, px, py)}
        />
      ))}

      {/* Arrow lines SVG layer */}
      <svg
        className="absolute top-0 left-0 w-full h-full pointer-events-none z-10"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={{ overflow: 'visible' }}
      >
        {slide.arrows.map((arrow) => (
          <g
            key={`arrow-line-${arrow.id}`}
            data-arrow-line={arrow.id}
            style={{ pointerEvents: 'auto' }}
            onMouseEnter={() => setActiveArrowId(arrow.id)}
          >
            {/* 透明粗線擴大 hover 區域 */}
            <line
              x1={arrow.startX}
              y1={arrow.startY}
              x2={arrow.endX}
              y2={arrow.endY}
              stroke="transparent"
              strokeWidth="1.2"
            />
            <line
              x1={arrow.startX}
              y1={arrow.startY}
              x2={arrow.endX}
              y2={arrow.endY}
              stroke="#999999"
              strokeWidth="0.15"
            />
          </g>
        ))}

        {/* Preview arrow while drawing */}
        {arrowStart && previewPos && (
          <line
            x1={arrowStart.x}
            y1={arrowStart.y}
            x2={previewPos.x}
            y2={previewPos.y}
            stroke="#777777"
            strokeWidth="0.15"
            strokeDasharray="1 0.4"
          />
        )}

        {/* First click marker */}
        {arrowStart && arrowToolActive && (
          <circle
            cx={arrowStart.x}
            cy={arrowStart.y}
            r="0.5"
            fill="#777777"
            opacity="0.6"
          />
        )}
      </svg>

      {/* Arrow endpoint drag handles */}
      {slide.arrows.map((arrow) => {
        const isActive = activeArrowId === arrow.id;
        if (!isActive) return null;
        return (
          <div key={`arrow-handles-${arrow.id}`} data-arrow-handle={arrow.id} onMouseEnter={() => setActiveArrowId(arrow.id)}>
            <ArrowEndpointHandle
              x={arrow.startX}
              y={arrow.startY}
              isPreview={isPreview}
              onMouseDown={(e) => handleEndpointMouseDown(e, arrow.id, 'start')}
              onDelete={() => onDeleteArrow(arrow.id)}
            />
            <ArrowEndpointHandle
              x={arrow.endX}
              y={arrow.endY}
              isPreview={isPreview}
              onMouseDown={(e) => handleEndpointMouseDown(e, arrow.id, 'end')}
              onDelete={() => onDeleteArrow(arrow.id)}
            />
          </div>
        );
      })}

      {/* Annotation boxes */}
      {slide.annotations.map((anno) => (
        <AnnotationBox
          key={anno.id}
          id={anno.id}
          title={anno.labelText}
          subtitle={anno.detailText}
          boxX={anno.boxX}
          boxY={anno.boxY}
          isPreview={isPreview}
          titleFontSize={anno.titleFontSize}
          titleColor={anno.titleColor}
          titleLetterSpacing={anno.titleLetterSpacing}
          titleFontWeight={anno.titleFontWeight}
          subtitleFontSize={anno.subtitleFontSize}
          subtitleColor={anno.subtitleColor}
          subtitleLetterSpacing={anno.subtitleLetterSpacing}
          subtitleFontWeight={anno.subtitleFontWeight}
          onTitleChange={onAnnotationTitleChange}
          onSubtitleChange={onAnnotationSubtitleChange}
          onTitleStyleChange={onAnnotationTitleStyleChange}
          onSubtitleStyleChange={onAnnotationSubtitleStyleChange}
          showSubtitle={anno.showSubtitle}
          onRemoveSubtitle={onRemoveAnnotationSubtitle}
          onDelete={onDeleteAnnotation}
          onMove={onMoveAnnotation}
        />
      ))}

      {/* Arrow tool hint */}
      {arrowToolActive && !isPreview && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-gray-900/80 text-white text-xs px-3 py-1.5 rounded-md whitespace-nowrap">
          {arrowStart
            ? 'Click to place the arrow endpoint'
            : 'Click to place the arrow start point'}
        </div>
      )}

      {/* Bottom design credit */}
      <div className="absolute bottom-8 right-12 z-10 flex items-center gap-2">
        <div className="w-5 h-5 flex items-center justify-center">
          <i className="ri-hotel-line text-[#cccccc] text-sm"></i>
        </div>
        <span className="text-[11px] text-[#bbbbbb] tracking-wide">
          Design by <span className="font-bold">INNODISK INDUSTRIAL DESIGN</span> Lab
        </span>
      </div>
    </div>
  );
}