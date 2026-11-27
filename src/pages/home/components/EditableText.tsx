import { useState, useRef, useEffect, useCallback, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';

const PRESET_COLORS = [
  '#ffffff', '#e8e8e8', '#cccccc', '#999999', '#777777',
  '#333333', '#1a1a1a', '#000000', '#c4a47c', '#d4a574',
  '#8b5e3c', '#e74c3c', '#2ecc71', '#3498db', '#9b59b6',
];

// ========== Rich Text Helpers ==========

function isRichContent(content: string): boolean {
  return content.includes('<span');
}

function parseStyleString(styleStr: string): React.CSSProperties {
  const style: React.CSSProperties = {};
  styleStr.split(';').forEach((decl) => {
    const colonIndex = decl.indexOf(':');
    if (colonIndex === -1) return;
    const prop = decl.slice(0, colonIndex).trim();
    const val = decl.slice(colonIndex + 1).trim();
    if (!prop || !val) return;
    const camelProp = prop.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    (style as Record<string, string>)[camelProp] = val;
  });
  return style;
}

function renderRichContent(content: string): React.ReactNode[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${content}</div>`, 'text/html');
  const root = doc.body.querySelector('div');
  if (!root) return [content];

  const parseNode = (node: Node): React.ReactNode[] => {
    const result: React.ReactNode[] = [];
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.textContent || '';
        if (text) result.push(text);
      } else if (child.nodeType === Node.ELEMENT_NODE && child.nodeName === 'SPAN') {
        const el = child as HTMLElement;
        const styleStr = el.getAttribute('style') || '';
        const style = parseStyleString(styleStr);
        const children = parseNode(el);
        if (children.length > 0) {
          result.push(<span key={result.length} style={style}>{children}</span>);
        }
      } else if (child.nodeType === Node.ELEMENT_NODE && child.nodeName === 'BR') {
        result.push(<br key={result.length} />);
      } else {
        result.push(...parseNode(child));
      }
    }
    return result;
  };

  return parseNode(root);
}

function applySelectionStyle(element: HTMLElement, cssProp: string, value: string): boolean {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return false;

  const range = selection.getRangeAt(0);
  if (range.isCollapsed) return false;
  if (!element.contains(range.commonAncestorContainer)) return false;

  const span = document.createElement('span');
  (span.style as any)[cssProp] = value;

  try {
    range.surroundContents(span);
  } catch {
    const extracted = range.extractContents();
    span.appendChild(extracted);
    range.insertNode(span);
  }

  // Re-select the styled span so user can apply more styles
  const newRange = document.createRange();
  newRange.selectNodeContents(span);
  selection.removeAllRanges();
  selection.addRange(newRange);

  return true;
}

function cleanupHtml(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.querySelector('div');
  if (!root) return html;

  const normalize = (node: Node): Node[] => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent ? [node.cloneNode(true)] : [];
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      if (el.tagName === 'SPAN') {
        const newSpan = document.createElement('span');
        const style = el.getAttribute('style');
        if (style) newSpan.setAttribute('style', style);
        for (const child of Array.from(el.childNodes)) {
          for (const n of normalize(child)) {
            newSpan.appendChild(n);
          }
        }
        return newSpan.textContent ? [newSpan] : [];
      }
      if (el.tagName === 'BR') {
        return [document.createTextNode(' ')];
      }
      // Unwrap unknown elements but keep children
      const nodes: Node[] = [];
      for (const child of Array.from(el.childNodes)) {
        nodes.push(...normalize(child));
      }
      return nodes;
    }
    return [];
  };

  const fragment = document.createDocumentFragment();
  for (const child of Array.from(root.childNodes)) {
    for (const n of normalize(child)) {
      fragment.appendChild(n);
    }
  }

  const temp = document.createElement('div');
  temp.appendChild(fragment);

  // Additional regex cleanup for edge cases
  let cleaned = temp.innerHTML;
  // Remove spans without style attribute (no-op wrappers)
  cleaned = cleaned.replace(/<span>([^<]*)<\/span>/gi, '$1');
  // Normalize multiple spaces
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  return cleaned;
}

// ========== Component ==========

interface EditableTextProps {
  content: string;
  fontSize: number;
  color: string;
  letterSpacing?: number;
  fontWeight?: number;
  isPreview: boolean;
  inline?: boolean;
  className?: string;
  tag?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'li';
  onChange: (newContent: string) => void;
  onStyleChange?: (styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => void;
}

export default function EditableText({
  content,
  fontSize,
  color,
  letterSpacing = 0,
  fontWeight = 400,
  isPreview,
  inline = false,
  className = '',
  tag = 'p',
  onChange,
  onStyleChange,
}: EditableTextProps) {
  const [editing, setEditing] = useState(false);
  const [localValue, setLocalValue] = useState(content);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [toolbarCoords, setToolbarCoords] = useState<{ left: number; top: number } | null>(null);
  const [hasSelection, setHasSelection] = useState(false);
  const editRef = useRef<HTMLElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalValue(content);
  }, [content]);

  // Initialize contentEditable when entering edit mode
  useLayoutEffect(() => {
    if (editing && editRef.current) {
      editRef.current.innerHTML = localValue;
      editRef.current.focus();
      // Place cursor at end
      const range = document.createRange();
      range.selectNodeContents(editRef.current);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  }, [editing]);

  // Track text selection
  useEffect(() => {
    if (!editing) {
      setHasSelection(false);
      return;
    }

    const handleSelectionChange = () => {
      const selection = window.getSelection();
      const active = !!selection && !selection.isCollapsed &&
        editRef.current && editRef.current.contains(selection.anchorNode);
      setHasSelection(active);
    };

    document.addEventListener('selectionchange', handleSelectionChange);
    return () => document.removeEventListener('selectionchange', handleSelectionChange);
  }, [editing]);

  // Toolbar positioning
  useEffect(() => {
    if (!editing || !wrapperRef.current) {
      setToolbarCoords(null);
      return;
    }

    const updatePosition = () => {
      const rect = wrapperRef.current!.getBoundingClientRect();
      const toolbarHeight = 38;
      const gap = 4;
      let top = rect.top - toolbarHeight - gap;
      if (top < 4) top = rect.bottom + gap;
      let left = rect.left;
      const estimatedWidth = 320;
      if (left + estimatedWidth > window.innerWidth - 8) {
        left = window.innerWidth - estimatedWidth - 8;
      }
      if (left < 4) left = 4;
      setToolbarCoords({ left, top });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [editing]);

  // Click outside to save
  useEffect(() => {
    if (!editing) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (toolbarRef.current && toolbarRef.current.contains(target)) return;
      if (wrapperRef.current && !wrapperRef.current.contains(target)) {
        handleSave();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [editing, localValue, content]);

  const handleSave = useCallback(() => {
    setEditing(false);
    setShowColorPicker(false);
    setHasSelection(false);
    if (editRef.current) {
      const html = editRef.current.innerHTML;
      const cleaned = cleanupHtml(html);
      if (cleaned.trim() !== '' || !isRichContent(content)) {
        onChange(cleaned || content);
        setLocalValue(cleaned || content);
      } else {
        setLocalValue(content);
      }
    }
  }, [content, onChange]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    }
    if (e.key === 'Escape') {
      setLocalValue(content);
      setEditing(false);
      setShowColorPicker(false);
    }
  }, [content, handleSave]);

  const refocusEdit = useCallback(() => {
    setTimeout(() => editRef.current?.focus(), 0);
  }, []);

  const handleStyleChange = useCallback((styles: { fontSize?: number; color?: string; letterSpacing?: number; fontWeight?: number }) => {
    if (editing && editRef.current && hasSelection) {
      // Apply to selection
      if (styles.fontSize !== undefined) {
        applySelectionStyle(editRef.current, 'fontSize', `${styles.fontSize}px`);
      }
      if (styles.color !== undefined) {
        applySelectionStyle(editRef.current, 'color', styles.color);
      }
      if (styles.letterSpacing !== undefined) {
        applySelectionStyle(editRef.current, 'letterSpacing', `${styles.letterSpacing / 1000}em`);
      }
      if (styles.fontWeight !== undefined) {
        applySelectionStyle(editRef.current, 'fontWeight', String(styles.fontWeight));
      }
      if (editRef.current) {
        setLocalValue(editRef.current.innerHTML);
      }
    } else {
      // Apply to whole element
      onStyleChange?.(styles);
    }
  }, [editing, hasSelection, onStyleChange]);

  const displayStyle: React.CSSProperties = {
    fontSize: `${fontSize}px`,
    color,
    letterSpacing: `${letterSpacing / 1000}em`,
    fontWeight,
  };

  if (isPreview || !editing) {
    const Tag = tag;
    const isRich = isRichContent(localValue);

    return (
      <Tag
        className={`${className} ${!isPreview ? 'cursor-text hover:bg-gray-100/50 rounded px-0.5 -mx-0.5' : ''}`}
        style={displayStyle}
        onClick={() => { if (!isPreview) setEditing(true); }}
        title={!isPreview ? 'Click to edit' : undefined}
      >
        {isRich ? renderRichContent(localValue) : localValue}
      </Tag>
    );
  }

  const toolbarPortal = editing && toolbarCoords ? createPortal(
    <div
      ref={toolbarRef}
      className="fixed z-[9999] flex items-center gap-0.5 bg-white border border-gray-200 rounded-lg px-1.5 py-1 shadow-lg"
      style={{ left: `${toolbarCoords.left}px`, top: `${toolbarCoords.top}px`, whiteSpace: 'nowrap' }}
      onMouseDown={(e) => e.preventDefault()}
    >
      {/* Font size */}
      <div className="flex items-center gap-0.5 border-r border-gray-200 pr-1.5 mr-0.5">
        <button
          type="button"
          className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-gray-500 text-xs whitespace-nowrap cursor-pointer"
          onClick={() => {
            handleStyleChange({ fontSize: Math.max(8, fontSize - 1) });
            refocusEdit();
          }}
        >
          <span className="w-4 h-4 flex items-center justify-center">
            <i className="ri-subtract-line text-[10px]"></i>
          </span>
        </button>
        <span className={`text-[11px] font-medium min-w-[22px] text-center tabular-nums select-none ${hasSelection ? 'text-foreground-700' : 'text-gray-700'}`}>
          {fontSize}
        </span>
        <button
          type="button"
          className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-gray-500 text-xs whitespace-nowrap cursor-pointer"
          onClick={() => {
            handleStyleChange({ fontSize: Math.min(120, fontSize + 1) });
            refocusEdit();
          }}
        >
          <span className="w-4 h-4 flex items-center justify-center">
            <i className="ri-add-line text-[10px]"></i>
          </span>
        </button>
      </div>

      {/* Letter spacing */}
      <div className="flex items-center gap-0.5 border-r border-gray-200 pr-1.5 mr-0.5">
        <button
          type="button"
          className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-gray-500 text-xs whitespace-nowrap cursor-pointer"
          onClick={() => {
            handleStyleChange({ letterSpacing: Math.max(-100, (letterSpacing ?? 0) - 5) });
            refocusEdit();
          }}
        >
          <span className="w-4 h-4 flex items-center justify-center">
            <i className="ri-subtract-line text-[10px]"></i>
          </span>
        </button>
        <span className="text-[11px] text-gray-700 font-medium min-w-[28px] text-center tabular-nums select-none">
          {(letterSpacing ?? 0) > 0 ? '+' : ''}{letterSpacing ?? 0}
        </span>
        <button
          type="button"
          className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-gray-500 text-xs whitespace-nowrap cursor-pointer"
          onClick={() => {
            handleStyleChange({ letterSpacing: Math.min(200, (letterSpacing ?? 0) + 5) });
            refocusEdit();
          }}
        >
          <span className="w-4 h-4 flex items-center justify-center">
            <i className="ri-add-line text-[10px]"></i>
          </span>
        </button>
      </div>

      {/* Bold toggle */}
      <div className="border-r border-gray-200 pr-1.5 mr-0.5">
        <button
          type="button"
          className={`w-6 h-6 flex items-center justify-center rounded text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
            fontWeight >= 700 ? 'bg-gray-200 text-gray-900' : 'hover:bg-gray-100 text-gray-500'
          }`}
          onClick={() => {
            handleStyleChange({ fontWeight: fontWeight >= 700 ? 400 : 700 });
            refocusEdit();
          }}
        >
          B
        </button>
      </div>

      {/* Color picker */}
      <div className="relative">
        <button
          type="button"
          className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-gray-500 whitespace-nowrap cursor-pointer"
          onClick={() => {
            setShowColorPicker(!showColorPicker);
            refocusEdit();
          }}
        >
          <div
            className="w-3.5 h-3.5 rounded-full border border-gray-300"
            style={{ backgroundColor: color }}
          />
        </button>

        {showColorPicker && (
          <div
            className="absolute left-0 top-8 bg-white border border-gray-200 rounded-lg p-2 shadow-lg z-50"
            style={{ width: '156px' }}
            onMouseDown={(e) => e.preventDefault()}
          >
            <div className="flex flex-wrap gap-1.5">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                    color === c ? 'border-gray-900' : 'border-gray-200'
                  }`}
                  style={{ backgroundColor: c }}
                  onClick={() => {
                    handleStyleChange({ color: c });
                    setShowColorPicker(false);
                    refocusEdit();
                  }}
                  title={c}
                />
              ))}
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <span className="text-[10px] text-gray-400">Custom:</span>
              <input
                type="color"
                value={color}
                className="w-5 h-5 rounded cursor-pointer border-0 p-0"
                onChange={(e) => {
                  handleStyleChange({ color: e.target.value });
                }}
                onBlur={() => refocusEdit()}
              />
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  ) : null;

  const Tag = tag;

  const editStyle: React.CSSProperties = {
    ...displayStyle,
    color: '#1a1a1a',
  };

  return (
    <div ref={wrapperRef} className={`relative inline-block ${className}`}>
      {toolbarPortal}

      <Tag
        ref={editRef as any}
        contentEditable
        suppressContentEditableWarning
        className="bg-white border border-gray-300 rounded px-1 py-0.5 outline-none focus:border-gray-500 min-w-[100px]"
        style={editStyle}
        onInput={(e) => setLocalValue(e.currentTarget.innerHTML)}
        onBlur={(e) => {
          const related = e.relatedTarget as HTMLElement | null;
          if (related && toolbarRef.current?.contains(related)) {
            refocusEdit();
            return;
          }
          handleSave();
        }}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}