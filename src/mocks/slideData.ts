export interface ImageSlot {
  id: string;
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
}

export interface TextBlock {
  id: string;
  x: number;
  y: number;
  content: string;
  fontSize: number;
  color: string;
  letterSpacing?: number;
  fontWeight?: number;
}

export interface Annotation {
  id: string;
  labelText: string;
  detailText: string;
  boxX: number;
  boxY: number;
  showSubtitle?: boolean;
  titleFontSize?: number;
  titleColor?: string;
  titleLetterSpacing?: number;
  titleFontWeight?: number;
  subtitleFontSize?: number;
  subtitleColor?: string;
  subtitleLetterSpacing?: number;
  subtitleFontWeight?: number;
}

export interface ArrowLine {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export type SlideType = 'moodboard' | 'sixview' | 'concept';

export interface SlideData {
  id: number;
  type: SlideType;
  title: string;
  subtitle: string;
  titleFontSize?: number;
  titleColor?: string;
  titleLetterSpacing?: number;
  titleFontWeight?: number;
  subtitleFontSize?: number;
  subtitleColor?: string;
  subtitleLetterSpacing?: number;
  subtitleFontWeight?: number;
  images: ImageSlot[];
  textBlocks: TextBlock[];
  annotations: Annotation[];
  arrows: ArrowLine[];
}

export const mockSlide1: SlideData = {
  id: 1,
  type: 'moodboard',
  title: '<span style="color:#999999;">APEX-XXX Design Concept</span> <span style="font-size:28px;color:#f97316;">A</span>',
  subtitle: 'Industrial Design Concept',
  images: [
    {
      id: 'img-main',
      x: 4,
      y: 18,
      width: 46,
      height: 66,
      imageData: null,
      placeholder: 'MOODBOARD',
      objectFit: 'cover',
      scale: 1,
    },
  ],
  textBlocks: [
    {
      id: 'txt-section-title',
      x: 3,
      y: 84,
      content: 'MOODBOARD',
      fontSize: 18,
      color: '#333333',
      letterSpacing: -25,
      fontWeight: 700,
    },
    {
      id: 'txt-subtitle',
      x: 3,
      y: 88,
      content: '以最少的資訊說明產品差異',
      fontSize: 14,
      color: '#999999',
      letterSpacing: 0,
      fontWeight: 400,
    },
    {
      id: 'txt-item-1',
      x: 3,
      y: 92,
      content: '簡約',
      fontSize: 20,
      color: '#333333',
      letterSpacing: 0,
      fontWeight: 400,
    },
    {
      id: 'txt-item-2',
      x: 3,
      y: 95,
      content: '強壯',
      fontSize: 20,
      color: '#333333',
      letterSpacing: 0,
      fontWeight: 400,
    },
    {
      id: 'txt-item-3',
      x: 3,
      y: 98,
      content: '沉穩',
      fontSize: 20,
      color: '#333333',
      letterSpacing: 0,
      fontWeight: 400,
    },
  ],
  annotations: [],
  arrows: [],
};

export const mockSlide2: SlideData = {
  id: 2,
  type: 'concept',
  title: '<span style="color:#999999;">APEX-XXX Design Concept</span> <span style="font-size:28px;color:#f97316;">A</span>',
  subtitle: 'Product View',
  images: [
    {
      id: 'img-left',
      x: 4,
      y: 15,
      width: 40,
      height: 70,
      imageData: null,
      placeholder: 'OVERVIEW1',
      objectFit: 'cover',
      scale: 1,
    },
    {
      id: 'img-right',
      x: 52,
      y: 15,
      width: 40,
      height: 70,
      imageData: null,
      placeholder: 'OVERVIEW2',
      objectFit: 'cover',
      scale: 1,
    },
  ],
  textBlocks: [],
  annotations: [
    {
      id: 'anno-dimension',
      labelText: 'Dimension',
      detailText: '50 x 49.45 x 30.3 mm',
      boxX: 4,
      boxY: 88,
      titleFontSize: 13,
      titleColor: '#ffffff',
      titleLetterSpacing: -25,
      titleFontWeight: 700,
      subtitleFontSize: 11,
      subtitleColor: '#e8e8e8',
      subtitleLetterSpacing: 0,
      subtitleFontWeight: 400,
    },
  ],
  arrows: [],
};

export const mockSlide3: SlideData = {
  id: 3,
  type: 'sixview',
  title: '<span style="color:#999999;">APEX-XXX Design Concept</span> <span style="font-size:28px;color:#f97316;">A</span>',
  subtitle: 'Six View',
  images: [
    {
      id: 'img-back',
      x: 4,
      y: 18,
      width: 28,
      height: 34,
      imageData: null,
      placeholder: 'BACK VIEW',
      objectFit: 'cover',
      scale: 1,
    },
    {
      id: 'img-top',
      x: 36,
      y: 18,
      width: 28,
      height: 34,
      imageData: null,
      placeholder: 'TOP VIEW',
      objectFit: 'cover',
      scale: 1,
    },
    {
      id: 'img-bottom',
      x: 68,
      y: 18,
      width: 28,
      height: 34,
      imageData: null,
      placeholder: 'BOTTOM VIEW',
      objectFit: 'cover',
      scale: 1,
    },
    {
      id: 'img-right',
      x: 4,
      y: 54,
      width: 28,
      height: 34,
      imageData: null,
      placeholder: 'RIGHT VIEW',
      objectFit: 'cover',
      scale: 1,
    },
    {
      id: 'img-front',
      x: 36,
      y: 54,
      width: 28,
      height: 34,
      imageData: null,
      placeholder: 'FRONT VIEW',
      objectFit: 'cover',
      scale: 1,
    },
    {
      id: 'img-left',
      x: 68,
      y: 54,
      width: 28,
      height: 34,
      imageData: null,
      placeholder: 'LEFT VIEW',
      objectFit: 'cover',
      scale: 1,
    },
  ],
  textBlocks: [],
  annotations: [],
  arrows: [],
};

export const mockSlide4: SlideData = {
  id: 4,
  type: 'concept',
  title: '<span style="color:#999999;">APEX-XXX Design Concept</span> <span style="font-size:28px;color:#f97316;">A</span>',
  subtitle: 'Highlight View',
  images: [
    {
      id: 'img-main',
      x: 4,
      y: 1.3,
      width: 92,
      height: 95.3,
      imageData: null,
      placeholder: 'PRODUCT HIGHLIGHT',
      objectFit: 'cover',
      scale: 1,
    },
  ],
  textBlocks: [],
  annotations: [],
  arrows: [],
};

export const mockSlides: SlideData[] = [mockSlide1, mockSlide2, mockSlide3, mockSlide4];