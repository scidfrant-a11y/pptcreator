import { useRef, useState, useEffect } from 'react';
import EditableText from './EditableText';

interface AnnotationBoxProps {
  id: string;
  title: string;
  subtitle: string;
  boxX: number;
  boxY: number;
  isPreview: boolean;
  showSubtitle?: boolean;
  titleFontSize?: number;
  titleColor?: string;
  titleLetterSpacing?: number;
  titleFontWeight?: number;
  subtitleFontSize?: number;
  subtitleColor?: string;
  subtitleLetterSpacing?: number;
  subtitleFontWeight?: number;
  onTitleChange: (id: string, value: string) => void;
  onSubtitleChange: (id: string, value: string) => void;
  onTitleStyleChange?: (id: string, styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => void;
  onSubtitleStyleChange?: (id: string, styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => void;
  onRemoveSubtitle?: (id: string) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, boxX: number, boxY: number) => void;
}

const BORDER_SIZE = 6; // px — thickness of draggable border strip

export default function AnnotationBox({
  id,
  title,
  subtitle,
  boxX,
  boxY,
  isPreview,
  showSubtitle = true,
  titleFontSize = 13,
  titleColor = '#ffffff',
  titleLetterSpacing = -25,
  titleFontWeight = 700,
  subtitleFontSize = 11,
  subtitleColor = '#e8e8e8',
  subtitleLetterSpacing = 0,
  subtitleFontWeight = 400,
  onTitleChange,
  onSubtitleChange,
  onTitleStyleChange,
  onSubtitleStyleChange,
  onRemoveSubtitle,
  onDelete,
  onMove,
}: AnnotationBoxProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef({ mouseX: 0, mouseY: 0, origBoxX: 0, origBoxY: 0 });

  useEffect(() => {
    if (!dragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const parent = boxRef.current?.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dx = ((e.clientX - dragRef.current.mouseX) / rect.width) * 100;
      const dy = ((e.clientY - dragRef.current.mouseY) / rect.height) * 100;
      const newX = Math.max(0, Math.min(95, dragRef.current.origBoxX + dx));
      const newY = Math.max(0, Math.min(92, dragRef.current.origBoxY + dy));
      onMove(id, newX, newY);
    };

    const handleMouseUp = () => setDragging(false);

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragging, id, onMove]);

  const startDrag = (e: React.MouseEvent) => {
    if (isPreview) return;
    e.stopPropagation();
    e.preventDefault();
    setDragging(true);
    dragRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      origBoxX: boxX,
      origBoxY: boxY,
    };
  };

  // Shared style for all four border drag strips
  const borderHandleBase: React.CSSProperties = {
    position: 'absolute',
    zIndex: 30,
    cursor: dragging ? 'grabbing' : 'grab',
  };

  return (
    <div
      ref={boxRef}
      data-annotation={id}
      className="absolute z-30 group select-none"
      style={{ left: `${boxX}%`, top: `${boxY}%` }}
    >
      {/* ── Main content box — NO drag handler here ── */}
      <div
        className={`relative bg-[#9b9b9b] px-4 min-w-[150px] ${
          showSubtitle || isPreview ? 'py-2.5' : 'py-1.5'
        } ${
          dragging ? 'ring-2 ring-gray-400' : ''
        }`}
      >
        {/* Border drag handles — only these 4 strips trigger drag */}
        {!isPreview && (
          <>
            {/* Top */}
            <div
              style={{ ...borderHandleBase, top: 0, left: 0, right: 0, height: `${BORDER_SIZE}px` }}
              onMouseDown={startDrag}
            />
            {/* Bottom */}
            <div
              style={{ ...borderHandleBase, bottom: 0, left: 0, right: 0, height: `${BORDER_SIZE}px` }}
              onMouseDown={startDrag}
            />
            {/* Left */}
            <div
              style={{ ...borderHandleBase, top: 0, left: 0, bottom: 0, width: `${BORDER_SIZE}px` }}
              onMouseDown={startDrag}
            />
            {/* Right */}
            <div
              style={{ ...borderHandleBase, top: 0, right: 0, bottom: 0, width: `${BORDER_SIZE}px` }}
              onMouseDown={startDrag}
            />
          </>
        )}

        <EditableText
          content={title}
          fontSize={titleFontSize}
          color={titleColor}
          letterSpacing={titleLetterSpacing}
          fontWeight={titleFontWeight}
          isPreview={isPreview}
          tag="span"
          className="font-bold tracking-wide block"
          onChange={(val) => onTitleChange(id, val)}
          onStyleChange={(styles) => onTitleStyleChange?.(id, styles)}
        />
        {/* Subtitle row — shown only when showSubtitle is true (both edit + preview) */}
        {showSubtitle && (
          <div className="flex items-start gap-1 mt-0.5">
            <EditableText
              content={subtitle}
              fontSize={subtitleFontSize}
              color={subtitleColor}
              letterSpacing={subtitleLetterSpacing}
              fontWeight={subtitleFontWeight}
              isPreview={isPreview}
              tag="span"
              className="block"
              onChange={(val) => onSubtitleChange(id, val)}
              onStyleChange={(styles) => onSubtitleStyleChange?.(id, styles)}
            />
            {/* X button — permanently removes subtitle row */}
            {!isPreview && (
              <button
                type="button"
                className="flex-shrink-0 w-4 h-4 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white/50 hover:text-white/80 text-[9px] transition-all cursor-pointer whitespace-nowrap -mt-px"
                title="Remove detail text"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onRemoveSubtitle?.(id);
                }}
              >
                <i className="ri-close-line"></i>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Delete button */}
      {!isPreview && (
        <button
          type="button"
          className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 whitespace-nowrap cursor-pointer z-40"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onDelete(id);
          }}
        >
          <i className="ri-close-line"></i>
        </button>
      )}
    </div>
  );
}