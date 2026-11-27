import { useState, useRef, useCallback, useEffect, useLayoutEffect } from 'react';

interface ImageSlotProps {
  x: number;
  y: number;
  width: number;
  height: number;
  imageData: string | null;
  placeholder: string;
  objectFit?: 'cover' | 'contain' | 'fill';
  scale?: number;
  panX?: number;
  panY?: number;
  isPreview: boolean;
  onImageChange: (imageData: string) => void;
  onImageRemove: () => void;
  onObjectFitChange?: (objectFit: 'cover' | 'contain' | 'fill') => void;
  onScaleChange?: (scale: number) => void;
  onPanChange?: (panX: number, panY: number) => void;
}

export default function ImageSlot({
  x,
  y,
  width,
  height,
  imageData,
  placeholder,
  scale,
  panX,
  panY,
  isPreview,
  onImageChange,
  onImageRemove,
  onScaleChange,
  onPanChange,
}: ImageSlotProps) {
  const [isHovering, setIsHovering] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const panRef = useRef({ startMouseX: 0, startMouseY: 0, startPanX: 0, startPanY: 0 });
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => setContainerSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const currentScale = scale || 1;
  const currentPanX = panX ?? 50;
  const currentPanY = panY ?? 50;
  const canPan = !isPreview && imageData;

  // Scale factor: 1.0 = image fits naturally in the cell (contain, no crop).
  // User can zoom in/out; when scale > 1 the image exceeds the cell and
  // panning becomes useful.
  const PAN_BUFFER = 1.0;
  const effectiveScale = currentScale * PAN_BUFFER;

  // How far (in px) the scaled image can be panned on each axis.
  // Size is measured via ResizeObserver (not a render-time ref read) so the
  // offset is correct on the first paint and never jumps after a reload.
  const cw = containerSize.w;
  const ch = containerSize.h;
  // Free nudge range (fraction of the slot) so the image can be dragged to
  // adjust position / crop even at 100% zoom. It stacks on top of the zoom
  // overflow, so zooming in gives even more panning room.
  const PAN_FREE_RATIO = 0.25;
  const overflowX = cw ? (cw * Math.max(0, effectiveScale - 1)) / 2 + cw * PAN_FREE_RATIO : 0;
  const overflowY = ch ? (ch * Math.max(0, effectiveScale - 1)) / 2 + ch * PAN_FREE_RATIO : 0;
  const offsetX = ((50 - currentPanX) / 50) * overflowX;
  const offsetY = ((50 - currentPanY) / 50) * overflowY;

  // Global mouse move/up for 2D panning.
  useEffect(() => {
    if (!isPanning) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const dx = ((e.clientX - panRef.current.startMouseX) / rect.width) * 100;
      const dy = ((e.clientY - panRef.current.startMouseY) / rect.height) * 100;
      const newPanX = Math.max(0, Math.min(100, panRef.current.startPanX - dx));
      const newPanY = Math.max(0, Math.min(100, panRef.current.startPanY - dy));
      onPanChange?.(newPanX, newPanY);
    };

    const handleMouseUp = () => {
      setIsPanning(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isPanning, onPanChange]);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onImageChange(reader.result);
        }
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    },
    [onImageChange],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onImageChange(reader.result);
        }
      };
      reader.readAsDataURL(file);
    },
    [onImageChange],
  );

  const handleClick = () => {
    if (!isPreview && !imageData) {
      fileInputRef.current?.click();
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!canPan) return;
    // Don't start pan if clicking on the toolbar.
    const target = e.target as HTMLElement;
    if (target.closest('[data-image-toolbar]')) return;
    e.preventDefault();
    panRef.current = {
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startPanX: currentPanX,
      startPanY: currentPanY,
    };
    setIsPanning(true);
  };

  const handleZoomOut = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newScale = Math.max(0.5, currentScale - 0.1);
    onScaleChange?.(Math.round(newScale * 10) / 10);
  };

  const handleZoomIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newScale = Math.min(3.0, currentScale + 0.1);
    onScaleChange?.(Math.round(newScale * 10) / 10);
  };

  const handleReset = (e: React.MouseEvent) => {
    e.stopPropagation();
    onScaleChange?.(1);
    onPanChange?.(50, 50);
  };

  return (
    <div
      ref={containerRef}
      className={`absolute z-0 overflow-hidden transition-all duration-200 ${
        canPan ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
      } ${isDragging ? 'ring-2 ring-amber-400 bg-amber-50/50' : ''} ${
        imageData && !isPreview ? 'border border-gray-200/60' : ''
      }`}
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: `${width}%`,
        height: `${height}%`,
      }}
      data-image-slot
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => { setIsHovering(false); }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onMouseDown={handleMouseDown}
    >
      {imageData ? (
        <>
          <div
            className="absolute inset-0"
            style={{
              transform: `translate(${offsetX}px, ${offsetY}px) scale(${effectiveScale})`,
              transformOrigin: 'center',
              transition: isPanning ? 'none' : 'transform 0.2s ease',
            }}
          >
            <img
              src={imageData}
              alt="Slide image"
              className="w-full h-full object-contain select-none"
              draggable={false}
            />
          </div>
          {!isPreview && isHovering && (
            <div
              data-image-toolbar
              className="absolute inset-x-0 bottom-0 bg-black/60 flex items-center justify-center gap-0.5 px-1.5 py-1.5 z-10 flex-wrap"
            >
              {/* Zoom out */}
              <button
                type="button"
                className="w-4 h-4 flex items-center justify-center rounded hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                title="Zoom out"
                onClick={handleZoomOut}
              >
                <i className="ri-subtract-line text-[10px]"></i>
              </button>

              {/* Scale display */}
              <span className="text-[9px] text-white font-medium w-6 text-center">
                {Math.round(currentScale * 100)}%
              </span>

              {/* Zoom in */}
              <button
                type="button"
                className="w-4 h-4 flex items-center justify-center rounded hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                title="Zoom in"
                onClick={handleZoomIn}
              >
                <i className="ri-add-line text-[10px]"></i>
              </button>

              {/* Reset */}
              <button
                type="button"
                className="w-4 h-4 flex items-center justify-center rounded hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                title="Reset"
                onClick={handleReset}
              >
                <i className="ri-restart-line text-[10px]"></i>
              </button>

              <div className="w-px h-2.5 bg-white/20 mx-0.5" />

              {/* Replace */}
              <button
                type="button"
                className="px-2 py-0.5 rounded text-[9px] font-medium bg-white/90 hover:bg-white text-gray-800 whitespace-nowrap transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                Replace
              </button>

              {/* Remove */}
              <button
                type="button"
                className="px-2 py-0.5 rounded text-[9px] font-medium bg-red-500/90 hover:bg-red-500 text-white whitespace-nowrap transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  onImageRemove();
                }}
              >
                Remove
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-transparent">
          {!isPreview && (
            <button
              type="button"
              onClick={handleClick}
              className="cursor-pointer whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium tracking-[0.2em] text-[#888888] transition-colors hover:bg-black/5"
            >
              {placeholder}
            </button>
          )}
        </div>
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelect}
      />
    </div>
  );
}