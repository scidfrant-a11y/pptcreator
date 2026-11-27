import { useState, useRef, useEffect } from 'react';
import SaveLoadMenu from './SaveLoadMenu';
import NamingGuideModal from './NamingGuideModal';

interface ToolbarProps {
  currentSlide: number;
  totalSlides: number;
  arrowToolActive: boolean;
  onSlideChange: (index: number) => void;
  onMoveSlideUp: () => void;
  onMoveSlideDown: () => void;
  onToggleArrowTool: () => void;
  onAddAnnotation: () => void;
  onBatchImport: () => void;
  onDuplicateSlide: () => void;
  onDuplicateGroup: () => void;
  onDeleteSlide: () => void;
  onExport: (format: 'png' | 'ppt') => void;
  onSaveProject: (includeImages: boolean) => void;
  onLoadProject: (file: File) => void;
  onNewProject: () => void;
  includeImages: boolean;
  onIncludeImagesChange: (v: boolean) => void;
  estimatedFileSize: string | null;
}

export default function Toolbar({
  currentSlide,
  totalSlides,
  arrowToolActive,
  onSlideChange,
  onMoveSlideUp,
  onMoveSlideDown,
  onToggleArrowTool,
  onAddAnnotation,
  onBatchImport,
  onDuplicateSlide,
  onDuplicateGroup,
  onDeleteSlide,
  onExport,
  onSaveProject,
  onLoadProject,
  onNewProject,
  includeImages,
  onIncludeImagesChange,
  estimatedFileSize,
}: ToolbarProps) {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportContainerRef = useRef<HTMLDivElement>(null);
  const [newConfirmOpen, setNewConfirmOpen] = useState(false);
  const newConfirmRef = useRef<HTMLDivElement>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (exportContainerRef.current && !exportContainerRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [exportMenuOpen]);

  useEffect(() => {
    if (!newConfirmOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (newConfirmRef.current && !newConfirmRef.current.contains(e.target as Node)) {
        setNewConfirmOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [newConfirmOpen]);

  return (
    <div className="w-full bg-white border-b border-gray-200 px-6 py-2.5 flex items-center justify-between">
      {/* Left: Slide navigation */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
          disabled={currentSlide === 0}
          onClick={() => onSlideChange(currentSlide - 1)}
        >
          <i className="ri-arrow-left-s-line"></i>
        </button>

        <div className="flex items-center gap-1.5">
          {Array.from({ length: totalSlides }, (_, i) => (
            <button
              key={i}
              type="button"
              className={`w-7 h-7 flex items-center justify-center rounded text-xs font-medium whitespace-nowrap transition-colors ${
                i === currentSlide
                  ? 'bg-gray-900 text-white'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
              onClick={() => onSlideChange(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
          disabled={currentSlide === totalSlides - 1}
          onClick={() => onSlideChange(currentSlide + 1)}
        >
          <i className="ri-arrow-right-s-line"></i>
        </button>

        <div className="w-px h-5 bg-gray-200 mx-1" />

        <button
          type="button"
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 text-gray-500 disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
          disabled={currentSlide === 0}
          onClick={onMoveSlideUp}
          title="Move slide up"
        >
          <i className="ri-arrow-up-s-line"></i>
        </button>

        <button
          type="button"
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 text-gray-500 disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
          disabled={currentSlide === totalSlides - 1}
          onClick={onMoveSlideDown}
          title="Move slide down"
        >
          <i className="ri-arrow-down-s-line"></i>
        </button>

        <span className="text-xs text-gray-400 ml-1">
          Slide {currentSlide + 1} / {totalSlides}
        </span>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* New file */}
        <div className="relative" ref={newConfirmRef}>
          <button
            type="button"
            className="px-3 py-1.5 text-xs font-medium rounded text-gray-600 hover:bg-gray-100 whitespace-nowrap transition-colors"
            onClick={() => setNewConfirmOpen((prev) => !prev)}
            title="Start a new file (clears autosave)"
          >
            <span className="w-4 h-4 flex items-center justify-center mr-1.5 inline-block align-middle">
              <i className="ri-file-add-line"></i>
            </span>
            New
          </button>

          {newConfirmOpen && (
            <div className="absolute right-0 top-full mt-1.5 bg-white border border-gray-200 rounded-lg shadow-lg p-3 z-50 min-w-[240px]">
              <p className="text-xs text-gray-700 mb-3 leading-relaxed">
                Start a new file? This clears your current edits and autosave.
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  className="px-3 py-1.5 text-xs font-medium rounded text-gray-500 hover:bg-gray-100 whitespace-nowrap transition-colors"
                  onClick={() => setNewConfirmOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="px-3 py-1.5 text-xs font-medium rounded bg-gray-900 text-white hover:bg-gray-800 whitespace-nowrap transition-colors"
                  onClick={() => {
                    onNewProject();
                    setNewConfirmOpen(false);
                  }}
                >
                  Yes, reset
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Save / Load */}
        <SaveLoadMenu
          onSave={onSaveProject}
          onLoad={onLoadProject}
          includeImages={includeImages}
          onIncludeImagesChange={onIncludeImagesChange}
          estimatedSize={estimatedFileSize}
        />

        <div className="w-px h-5 bg-gray-200 mx-1" />

        <button
          type="button"
          className="px-3 py-1.5 text-xs font-medium rounded text-gray-600 hover:bg-gray-100 whitespace-nowrap transition-colors"
          onClick={onBatchImport}
          title="Batch import by filename"
        >
          <span className="w-4 h-4 flex items-center justify-center mr-1.5 inline-block align-middle">
            <i className="ri-image-add-line"></i>
          </span>
          Import
        </button>

        <button
          type="button"
          className="w-8 h-8 flex items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-700 whitespace-nowrap transition-colors"
          onClick={() => setGuideOpen(true)}
          title="檔案命名規則"
        >
          <i className="ri-question-line"></i>
        </button>

        <button
          type="button"
          className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
            arrowToolActive
              ? 'bg-gray-900 text-white'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
          onClick={onToggleArrowTool}
          title="Arrow tool: click two points to draw an independent arrow"
        >
          <span className="w-4 h-4 flex items-center justify-center mr-1.5 inline-block align-middle">
            <i className="ri-arrow-right-up-line"></i>
          </span>
          Arrow
        </button>

        <button
          type="button"
          className="px-3 py-1.5 text-xs font-medium rounded text-gray-600 hover:bg-gray-100 whitespace-nowrap transition-colors"
          onClick={onAddAnnotation}
          title="Quick add annotation"
        >
          <span className="w-4 h-4 flex items-center justify-center mr-1.5 inline-block align-middle">
            <i className="ri-pencil-line"></i>
          </span>
          Add
        </button>

        <div className="w-px h-5 bg-gray-200 mx-1" />

        <button
          type="button"
          className="px-3 py-1.5 text-xs font-medium rounded text-gray-500 hover:bg-gray-100 hover:text-gray-700 whitespace-nowrap transition-colors"
          onClick={onDuplicateGroup}
          title="Duplicate the first 4 slides as a new project group (B, C, D...)"
        >
          <span className="w-4 h-4 flex items-center justify-center mr-1.5 inline-block align-middle">
            <i className="ri-stack-line"></i>
          </span>
          Add Set
        </button>

        <button
          type="button"
          className="px-3 py-1.5 text-xs font-medium rounded text-gray-500 hover:bg-gray-100 hover:text-gray-700 whitespace-nowrap transition-colors"
          onClick={onDuplicateSlide}
          title="Duplicate current slide"
        >
          <span className="w-4 h-4 flex items-center justify-center mr-1.5 inline-block align-middle">
            <i className="ri-file-copy-line"></i>
          </span>
          Copy
        </button>

        <button
          type="button"
          className="px-3 py-1.5 text-xs font-medium rounded text-gray-400 hover:bg-red-50 hover:text-red-500 whitespace-nowrap transition-colors"
          onClick={onDeleteSlide}
          title="Delete current slide"
        >
          <span className="w-4 h-4 flex items-center justify-center mr-1.5 inline-block align-middle">
            <i className="ri-close-line"></i>
          </span>
          Del
        </button>

        <div className="w-px h-5 bg-gray-200 mx-1" />

        {/* Export button with dropdown */}
        <div className="relative" ref={exportContainerRef}>
          <button
            type="button"
            className="px-3 py-1.5 text-xs font-medium rounded bg-gray-900 text-white hover:bg-gray-800 whitespace-nowrap transition-colors"
            onClick={() => setExportMenuOpen((prev) => !prev)}
          >
            <span className="w-4 h-4 flex items-center justify-center mr-1.5 inline-block align-middle">
              <i className="ri-download-line"></i>
            </span>
            Export
            <span className="w-3 h-3 flex items-center justify-center ml-1 inline-block align-middle">
              <i className={exportMenuOpen ? 'ri-arrow-up-s-line text-[10px]' : 'ri-arrow-down-s-line text-[10px]'}></i>
            </span>
          </button>

          {exportMenuOpen && (
            <div className="absolute right-0 top-full mt-1.5 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-50 min-w-[160px]">
              <button
                type="button"
                className="w-full px-4 py-2 text-left text-xs text-gray-700 hover:bg-gray-50 whitespace-nowrap flex items-center gap-2 transition-colors"
                onClick={() => {
                  onExport('png');
                  setExportMenuOpen(false);
                }}
              >
                <span className="w-4 h-4 flex items-center justify-center">
                  <i className="ri-image-line"></i>
                </span>
                Export as PNG
              </button>
              <button
                type="button"
                className="w-full px-4 py-2 text-left text-xs text-gray-700 hover:bg-gray-50 whitespace-nowrap flex items-center gap-2 transition-colors"
                onClick={() => {
                  onExport('ppt');
                  setExportMenuOpen(false);
                }}
              >
                <span className="w-4 h-4 flex items-center justify-center">
                  <i className="ri-file-ppt-2-line"></i>
                </span>
                Export as PPT
              </button>
            </div>
          )}
        </div>
      </div>

      <NamingGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}