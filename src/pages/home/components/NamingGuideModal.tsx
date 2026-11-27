import { useEffect, useRef } from 'react';

interface NamingGuideModalProps {
  open: boolean;
  onClose: () => void;
}

const CODE_ROWS = [
  { code: 'A', pages: '第 1~4 頁' },
  { code: 'B', pages: '第 5~8 頁' },
  { code: 'C', pages: '第 9~12 頁' },
  { code: 'D', pages: '第 13~16 頁' },
];

const VIEW_ROWS = [
  { page: '1', name: 'Moodboard', token: 'MOODBOARD', file: 'A_MOODBOARD.png' },
  { page: '2', name: 'Product View · 正面', token: 'OVERVIEW1', file: 'A_OVERVIEW1.png' },
  { page: '2', name: 'Product View · 背面', token: 'OVERVIEW2', file: 'A_OVERVIEW2.png' },
  { page: '3', name: 'Six View · 正面', token: 'FRONT', file: 'A_FRONT.png' },
  { page: '3', name: 'Six View · 背面', token: 'BACK', file: 'A_BACK.png' },
  { page: '3', name: 'Six View · 頂視', token: 'TOP', file: 'A_TOP.png' },
  { page: '3', name: 'Six View · 底視', token: 'BOTTOM', file: 'A_BOTTOM.png' },
  { page: '3', name: 'Six View · 左視', token: 'LEFT', file: 'A_LEFT.png' },
  { page: '3', name: 'Six View · 右視', token: 'RIGHT', file: 'A_RIGHT.png' },
  { page: '4', name: 'Highlight', token: 'HIGHLIGHT', file: 'A_HIGHLIGHT.png' },
];

export default function NamingGuideModal({ open, onClose }: NamingGuideModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
      <div
        ref={modalRef}
        className="w-full max-w-[720px] max-h-[88vh] overflow-y-auto bg-white rounded-xl shadow-lg"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
          <div>
            <h2 className="text-base font-semibold text-gray-900">檔案命名規則</h2>
            <p className="text-xs text-gray-500 mt-0.5">批次匯入（Import）時的檔名對位方式</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 text-gray-500 whitespace-nowrap transition-colors"
          >
            <i className="ri-close-line"></i>
          </button>
        </div>

        <div className="px-6 py-5 space-y-6">
          {/* Format */}
          <section>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">格式</h4>
            <p className="text-xs text-gray-500 mb-2 leading-relaxed">
              一般格式：<code className="text-orange-600 font-medium">代號 _ P頁碼 _ 視圖 .png</code>
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <code className="px-3 py-1.5 rounded-md bg-gray-100 text-sm font-semibold text-gray-900">代號</code>
              <span className="text-gray-400 text-sm">_</span>
              <code className="px-3 py-1.5 rounded-md bg-gray-100 text-sm font-semibold text-gray-900">P頁碼</code>
              <span className="text-gray-400 text-sm">_</span>
              <code className="px-3 py-1.5 rounded-md bg-gray-100 text-sm font-semibold text-gray-900">視圖</code>
              <code className="px-3 py-1.5 rounded-md bg-orange-50 text-orange-600 text-sm font-semibold">.png</code>
            </div>
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              範例：<code className="text-orange-600 font-medium">A_OVERVIEW1.png</code>
              。大小寫不限，副檔名 .png / .jpg 皆可，各部分用底線 <code>_</code> 分隔。
            </p>

            <p className="text-xs text-gray-500 mt-4 mb-2 leading-relaxed">
              Moodboard 專用格式（僅第 1 頁）：<code className="text-orange-600 font-medium">代號 _ MOODBOARD _ 關鍵詞1 _ 關鍵詞2 _ 關鍵詞3 .png</code>
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <code className="px-3 py-1.5 rounded-md bg-gray-100 text-sm font-semibold text-gray-900">代號</code>
              <span className="text-gray-400 text-sm">_</span>
              <code className="px-3 py-1.5 rounded-md bg-orange-50 text-orange-600 text-sm font-semibold">MOODBOARD</code>
              <span className="text-gray-400 text-sm">_</span>
              <code className="px-3 py-1.5 rounded-md bg-gray-100 text-sm font-semibold text-gray-900">關鍵詞1</code>
              <span className="text-gray-400 text-sm">_</span>
              <code className="px-3 py-1.5 rounded-md bg-gray-100 text-sm font-semibold text-gray-900">關鍵詞2</code>
              <span className="text-gray-400 text-sm">_</span>
              <code className="px-3 py-1.5 rounded-md bg-gray-100 text-sm font-semibold text-gray-900">關鍵詞3</code>
              <code className="px-3 py-1.5 rounded-md bg-orange-50 text-orange-600 text-sm font-semibold">.png</code>
            </div>
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              範例：<code className="text-orange-600 font-medium">A_MOODBOARD_不對稱_區塊_Pattern.png</code>
              會自動帶入 Moodboard 頁右側的 <code className="text-gray-700 font-medium">01 / 02 / 03</code> 三格敘述。
              這裡的「關鍵詞1 / 關鍵詞2 / 關鍵詞3」請換成你要的實際文字，例如不對稱、區塊、Pattern。
            </p>
          </section>

          {/* Code */}
          <section>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">1. 代號（專案）</h4>
            <p className="text-xs text-gray-500 mb-3 leading-relaxed">
              一個代號對應一組固定 4 頁，用「Add Set」按鈕新增 B/C/D 專案後即可對應。
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CODE_ROWS.map((row) => (
                <div key={row.code} className="rounded-lg border border-gray-200 p-3">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-orange-500 text-white text-sm font-bold">
                    {row.code}
                  </span>
                  <p className="text-xs text-gray-600 mt-2">{row.pages}</p>
                </div>
              ))}
            </div>
          </section>

          {/* View table */}
          <section>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">2. 視圖名稱（每頁格子）</h4>
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-gray-50 text-gray-500">
                    <th className="px-3 py-2 font-medium whitespace-nowrap">頁</th>
                    <th className="px-3 py-2 font-medium whitespace-nowrap">頁面位置</th>
                    <th className="px-3 py-2 font-medium whitespace-nowrap">檔名代號</th>
                    <th className="px-3 py-2 font-medium whitespace-nowrap">範例</th>
                  </tr>
                </thead>
                <tbody>
                  {VIEW_ROWS.map((row, i) => (
                    <tr key={i} className="border-t border-gray-100 text-gray-700">
                      <td className="px-3 py-2 text-gray-400 whitespace-nowrap">{row.page}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{row.name}</td>
                      <td className="px-3 py-2">
                        <code className="px-1.5 py-0.5 rounded bg-orange-50 text-orange-600 font-medium">
                          {row.token}
                        </code>
                      </td>
                      <td className="px-3 py-2 text-gray-500 whitespace-nowrap">{row.file}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Keywords */}
          <section>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">3. 關鍵詞（可省略 · 僅 Moodboard 頁專用）</h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              關鍵詞<strong>只適用於第 1 頁 Moodboard</strong>，其他頁面的視圖（Overview、Six View、Highlight 等）不會套用。
              檔名的「MOODBOARD」後面可以再依序加上最多 3 個關鍵詞，每個關鍵詞用底線 <code>_</code> 分隔。
              這些關鍵詞會自動填入第 1 頁 Moodboard 右側的 <strong>01 / 02 / 03</strong> 三格敘述，方便快速標記這張 Moodboard 的設計重點。
            </p>
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                <code className="text-orange-600 text-xs font-medium whitespace-nowrap">A_MOODBOARD_不對稱_區塊_Pattern.png</code>
                <span className="text-gray-500 text-xs ml-3">→ 01 不對稱 · 02 區塊 · 03 Pattern</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                <code className="text-orange-600 text-xs font-medium whitespace-nowrap">A_MOODBOARD_極簡_冷色調_科技感.png</code>
                <span className="text-gray-500 text-xs ml-3">→ 01 極簡 · 02 冷色調 · 03 科技感</span>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-3 leading-relaxed">
              沒有寫關鍵詞時（例如 <code className="text-orange-600 font-medium">A_MOODBOARD.png</code>），右側 01 / 02 / 03 會維持原本的預設文字。
            </p>
          </section>

          {/* Page number */}
          <section>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">4. 頁碼（P，可省略）</h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              正常情況下，同一個專案內每個視圖名稱都是唯一的，<strong>可以不寫頁碼</strong>。
              但當你用「Copy」複製了某一頁，同一個專案內就會出現兩個同名格子，這時用頁碼指定：
            </p>
            <ul className="mt-3 space-y-2 text-xs">
              <li className="flex items-start gap-2">
                <code className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 font-medium whitespace-nowrap">A_P2_OVERVIEW1.png</code>
                <span className="text-gray-600">→ 原本的第 2 頁正面</span>
              </li>
              <li className="flex items-start gap-2">
                <code className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 font-medium whitespace-nowrap">A_P3_OVERVIEW1.png</code>
                <span className="text-gray-600">→ 複製出來的那一頁正面</span>
              </li>
            </ul>
          </section>

          {/* Full examples */}
          <section>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">5. 完整範例</h4>
            <div className="space-y-2">
              {[
                { file: 'A_MOODBOARD.png', to: 'A 專案第 1 頁 · Moodboard' },
                { file: 'A_MOODBOARD_不對稱_區塊_Pattern.png', to: 'A 專案第 1 頁 · Moodboard（01 不對稱 / 02 區塊 / 03 Pattern）' },
                { file: 'A_OVERVIEW1.png', to: 'A 專案第 2 頁 · 正面' },
                { file: 'A_OVERVIEW2.png', to: 'A 專案第 2 頁 · 背面' },
                { file: 'A_FRONT.png', to: 'A 專案第 3 頁 · Six View 正面' },
                { file: 'A_HIGHLIGHT.png', to: 'A 專案第 4 頁 · Highlight' },
                { file: 'B_OVERVIEW1.png', to: 'B 專案（第 5~8 頁）第 6 頁 · 正面' },
              ].map((ex) => (
                <div key={ex.file} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                  <code className="text-orange-600 text-xs font-medium">{ex.file}</code>
                  <span className="text-gray-500 text-xs">→ {ex.to}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 flex justify-end px-6 py-3 border-t border-gray-200 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium rounded bg-gray-900 text-white hover:bg-gray-800 whitespace-nowrap transition-colors"
          >
            我知道了
          </button>
        </div>
      </div>
    </div>
  );
}