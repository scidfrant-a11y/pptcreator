# 產品設計投影片編輯器

## 1. 專案描述
一個專為產品設計師打造的線上投影片編輯工具，基於 InnoDisk 工業設計簡報風格，提供四頁標準產品設計模板（Moodboard、Concept A、六視圖、產品亮點）。使用者可以輕鬆替換圖片、編輯文字、新增並移動箭頭標註，並匯出為高解析度 PNG 或 PPT 格式。所有配置儲存在瀏覽器本地，無需登入。

## 2. 頁面結構
- `/` - 投影片編輯器主頁（單頁應用，內建四頁投影片切換導航）
- 全站為 SPA 工具型應用，無需多頁路由

## 3. 核心功能
- [x] 四頁投影片模板（第一頁已完成）
- [x] 圖片上傳與替換（點擊圖片區域觸發上傳，無框線顯示）
- [x] 文字即時編輯（點擊即可編輯所有文字元素）
- [x] 即時預覽模式（編輯/預覽切換）
- [x] 配置儲存與載入（LocalStorage 本地持久化）
- [ ] 箭頭標註系統（新增/刪除/拖曳移動/編輯文字/調整箭頭方向）
- [ ] 其餘三頁投影片模板
- [ ] 匯出 PNG（單頁高解析度匯出）
- [ ] 批次匯出 PNG（四頁一次性匯出）
- [ ] 多語言介面切換（繁體中文/英文）
- [ ] 快捷鍵自訂功能

## 4. 資料模型設計

### IndexedDB Store: `slideConfigs`
| Field | Type | Description |
|-------|------|-------------|
| id | string | 配置唯一識別碼 |
| name | string | 配置名稱 |
| createdAt | number | 建立時間戳 |
| updatedAt | number | 更新時間戳 |
| slides | SlideData[] | 四頁投影片資料陣列 |

### SlideData 結構
```typescript
interface SlideData {
  id: number;                    // 頁面編號 1-4
  title: string;                  // 頁面標題文字
  subtitle: string;               // 副標題文字
  images: ImageSlot[];            // 圖片區域陣列
  textBlocks: TextBlock[];        // 靜態文字區塊
  annotations: Annotation[];      // 箭頭標註陣列
}

interface ImageSlot {
  id: string;
  x: number;          // 百分比位置
  y: number;
  width: number;      // 百分比寬度
  height: number;     // 百分比高度
  imageData: string | null;  // base64 圖片資料或 URL
  placeholder: string;       // 佔位提示文字
}

interface TextBlock {
  id: string;
  x: number;
  y: number;
  content: string;
  fontSize: number;
  color: string;
}

interface Annotation {
  id: string;
  labelText: string;     // 標註主文字
  detailText: string;    // 標註副文字
  boxX: number;          // 標註框位置 X (%)
  boxY: number;          // 標註框位置 Y (%)
  targetX: number;       // 箭頭指向目標 X (%)
  targetY: number;       // 箭頭指向目標 Y (%)
}
```

## 5. 後端 / 第三方整合計劃
- **不需要後端**：本工具為純前端應用，資料儲存於 IndexedDB，圖片以 base64 形式儲存於本地
- **不需要第三方登入**：無需 Supabase Auth
- **匯出 PPT**：使用 `pptxgenjs` 前端庫生成 PPTX 檔案，無需後端
- **匯出 PNG**：使用 `html-to-image` 庫將 DOM 轉為高解析度圖片，無需後端
- **多語言**：使用 i18next 本地化管理

## 6. 開發階段計劃

### Phase 1: 第一頁 Moodboard 基礎編輯器
- **目標**：建立完整的單頁投影片編輯體驗
- **交付內容**：
  - 第一頁 Moodboard 模板（參考投影片1設計：淺灰背景、對角設計元素、大圖片區域、右側列表）
  - 圖片上傳與替換功能（點擊圖片區域上傳，框線隱藏）
  - 文字即時編輯（所有文字元素可點擊編輯）
  - 編輯模式 / 預覽模式切換
  - 基礎的工具列 UI（頁面導航、模式切換、儲存按鈕）

### Phase 2: 箭頭標註系統
- **目標**：實現完整的箭頭標註新增/編輯/移動功能
- **交付內容**：
  - 新增箭頭標註按鈕
  - 標註框拖曳移動
  - 箭頭指向位置調整
  - 標註文字雙層編輯（主標題 + 副標題）
  - 刪除標註功能
  - 標註樣式（灰色背景框）

### Phase 3: 其餘三頁投影片模板
- **目標**：完成全部四頁投影片
- **交付內容**：
  - 第2頁 Concept A（雙視圖 + 標註）
  - 第3頁 六視圖網格（3x2）
  - 第4頁 產品亮點（單大圖 + 標註）
  - 頁面切換動畫
  - 每頁獨立的圖片/文字/標註配置

### Phase 4: 匯出與配置管理
- **目標**：實現匯出功能與配置持久化
- **交付內容**：
  - 匯出 PNG（單頁高解析度）
  - 批次匯出 PNG（四頁 ZIP 下載）
  - 匯出 PPTX（使用 pptxgenjs）
  - 配置儲存到 IndexedDB
  - 配置載入與覆蓋確認
  - 多個專案配置管理

### Phase 5: 多語言與快捷鍵
- **目標**：提升使用者操作效率
- **交付內容**：
  - 繁體中文 / 英文介面切換
  - 快捷鍵自訂面板
  - 預設快捷鍵（Ctrl+S 儲存、Ctrl+P 預覽等）
  - 快捷鍵提示浮層