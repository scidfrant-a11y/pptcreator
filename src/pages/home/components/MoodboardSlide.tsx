import type { SlideData } from '@/mocks/slideData';
import ImageSlot from './ImageSlot';
import EditableText from './EditableText';

interface MoodboardSlideProps {
  slide: SlideData;
  isPreview: boolean;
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
}

export default function MoodboardSlide({
  slide,
  isPreview,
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
}: MoodboardSlideProps) {
  return (
    <div className="w-full h-full relative bg-white overflow-hidden">
      {/* Light gray trapezoid via SVG for html2canvas compatibility */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <polygon points="40,0 100,0 100,100 30,100" fill="#f2f2f2" />
      </svg>

      {/* Top header row */}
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
          © COPYRIGHT INNODISK CORPORATION
        </span>
      </div>

      {/* Image slot — large left area with dark border */}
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

      {/* Right text panel — vertically centered with image */}
      <div className="absolute left-[56%] top-[18%] w-[38%] h-[66%] z-10 flex flex-col justify-center">
        {/* Section title */}
        <EditableText
          content={slide.textBlocks[0]?.content || 'Insight / Mood board / Background'}
          fontSize={slide.textBlocks[0]?.fontSize ?? 20}
          color={slide.textBlocks[0]?.color ?? '#333333'}
          letterSpacing={slide.textBlocks[0]?.letterSpacing ?? -25}
          fontWeight={slide.textBlocks[0]?.fontWeight ?? 700}
          isPreview={isPreview}
          tag="h3"
          className="font-bold mb-1"
          onChange={(val) => onTextBlockChange(slide.textBlocks[0]?.id || 'txt-design-language', val)}
          onStyleChange={(styles) => onTextBlockStyleChange?.(slide.textBlocks[0]?.id || 'txt-design-language', styles)}
        />
        {/* Subtitle */}
        <EditableText
          content={slide.textBlocks[1]?.content || '以最少的資訊說明產品差異'}
          fontSize={slide.textBlocks[1]?.fontSize ?? 13}
          color={slide.textBlocks[1]?.color ?? '#999999'}
          letterSpacing={slide.textBlocks[1]?.letterSpacing ?? 0}
          fontWeight={slide.textBlocks[1]?.fontWeight ?? 400}
          isPreview={isPreview}
          tag="p"
          className="mb-8"
          onChange={(val) => onTextBlockChange(slide.textBlocks[1]?.id || 'txt-list-1', val)}
          onStyleChange={(styles) => onTextBlockStyleChange?.(slide.textBlocks[1]?.id || 'txt-list-1', styles)}
        />

        {/* Numbered items with dividers */}
        <div className="space-y-0">
          {slide.textBlocks.slice(2).map((tb, index) => (
            <div key={tb.id}>
              <div className="flex items-baseline gap-4 py-5">
                <span
                  className="text-sm font-medium"
                  style={{ color: '#f97316' }}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <EditableText
                  content={tb.content}
                  fontSize={tb.fontSize}
                  color={tb.color}
                  letterSpacing={tb.letterSpacing ?? 0}
                  fontWeight={tb.fontWeight ?? 400}
                  isPreview={isPreview}
                  tag="span"
                  className="font-semibold"
                  onChange={(newContent) => onTextBlockChange(tb.id, newContent)}
                  onStyleChange={(styles) => onTextBlockStyleChange?.(tb.id, styles)}
                />
              </div>
              {index < slide.textBlocks.slice(2).length - 1 && (
                <div className="h-[1px] bg-[#e0e0e0] w-full" />
              )}
            </div>
          ))}
        </div>
      </div>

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