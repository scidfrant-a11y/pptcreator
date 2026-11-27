import { useState, useRef, useEffect } from 'react';

interface SaveLoadMenuProps {
  onSave: (includeImages: boolean) => void;
  onLoad: (file: File) => void;
  includeImages: boolean;
  onIncludeImagesChange: (v: boolean) => void;
  estimatedSize: string | null;
}

export default function SaveLoadMenu({
  onSave,
  onLoad,
  includeImages,
  onIncludeImagesChange,
  estimatedSize,
}: SaveLoadMenuProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  const handleLoadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onLoad(file);
      setMenuOpen(false);
    }
    // Reset so same file can be picked again
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSaveClick = () => {
    onSave(includeImages);
    setMenuOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        className="px-3 py-1.5 text-xs font-medium rounded text-gray-600 hover:bg-gray-100 whitespace-nowrap transition-colors"
        onClick={() => setMenuOpen((prev) => !prev)}
        title="Save / Load project"
      >
        <span className="w-4 h-4 flex items-center justify-center mr-1.5 inline-block align-middle">
          <i className="ri-save-line"></i>
        </span>
        Save
        <span className="w-3 h-3 flex items-center justify-center ml-1 inline-block align-middle">
          <i className={menuOpen ? 'ri-arrow-up-s-line text-[10px]' : 'ri-arrow-down-s-line text-[10px]'}></i>
        </span>
      </button>

      {menuOpen && (
        <div className="absolute right-0 top-full mt-1.5 bg-white border border-gray-200 rounded-lg shadow-lg py-2 z-50 min-w-[220px]">
          {/* Include images toggle */}
          <label className="flex items-center gap-2 px-4 py-1.5 cursor-pointer hover:bg-gray-50 transition-colors">
            <input
              type="checkbox"
              className="w-3.5 h-3.5 rounded border-gray-300 text-gray-900 focus:ring-gray-500 cursor-pointer"
              checked={includeImages}
              onChange={(e) => onIncludeImagesChange(e.target.checked)}
            />
            <span className="text-xs text-gray-700 whitespace-nowrap">Include images in save</span>
          </label>

          {/* Estimated size */}
          {estimatedSize && (
            <div className="px-4 py-1 text-[10px] text-gray-400">
              Estimated file size: <span className={includeImages ? 'text-amber-600 font-medium' : 'text-green-600 font-medium'}>{estimatedSize}</span>
            </div>
          )}

          <div className="border-t border-gray-100 my-1.5" />

          {/* Save button */}
          <button
            type="button"
            className="w-full px-4 py-2 text-left text-xs text-gray-700 hover:bg-gray-50 whitespace-nowrap flex items-center gap-2 transition-colors"
            onClick={handleSaveClick}
          >
            <span className="w-4 h-4 flex items-center justify-center">
              <i className="ri-download-2-line"></i>
            </span>
            Save Project (.json)
          </button>

          {/* Load button */}
          <button
            type="button"
            className="w-full px-4 py-2 text-left text-xs text-gray-700 hover:bg-gray-50 whitespace-nowrap flex items-center gap-2 transition-colors"
            onClick={handleLoadClick}
          >
            <span className="w-4 h-4 flex items-center justify-center">
              <i className="ri-upload-2-line"></i>
            </span>
            Load Project (.json)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileSelected}
          />
        </div>
      )}
    </div>
  );
}