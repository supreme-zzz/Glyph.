import {
  WidgetConfig,
  WidgetCornerStyle,
  WidgetFontStyle,
  WidgetSize,
  WidgetSurface,
  WidgetType,
} from '../types';

export interface WidgetTemplateMeta {
  type: WidgetType;
  label: string;
  subtitle: string;
  defaultSize: WidgetSize;
}

export const WIDGET_TEMPLATES: WidgetTemplateMeta[] = [
  {
    type: 'clock',
    label: 'Clock',
    subtitle: 'Digital & analog time',
    defaultSize: '2x2',
  },
  {
    type: 'photo',
    label: 'Photo',
    subtitle: 'Framed gallery shot',
    defaultSize: '2x2',
  },
  {
    type: 'note',
    label: 'Note',
    subtitle: 'Pinned quote or task',
    defaultSize: '4x2',
  },
  {
    type: 'battery',
    label: 'Battery',
    subtitle: 'Live charge & level',
    defaultSize: '2x1',
  },
  {
    type: 'countdown',
    label: 'Countdown',
    subtitle: 'Days left or streak',
    defaultSize: '2x2',
  },
  {
    type: 'calendar',
    label: 'Calendar',
    subtitle: 'Today & week strip',
    defaultSize: '4x1',
  },
];

export const WIDGET_SIZES: {
  id: WidgetSize;
  label: string;
  width: number;
  height: number;
  aspectClass: string;
}[] = [
  { id: '2x1', label: '2×1', width: 600, height: 300, aspectClass: 'aspect-[2/1]' },
  { id: '2x2', label: '2×2', width: 600, height: 600, aspectClass: 'aspect-square' },
  { id: '4x1', label: '4×1', width: 1200, height: 300, aspectClass: 'aspect-[4/1]' },
  { id: '4x2', label: '4×2', width: 1200, height: 600, aspectClass: 'aspect-[2/1]' },
];

export const WIDGET_SURFACES: { id: WidgetSurface; label: string }[] = [
  { id: 'matte', label: 'Matte' },
  { id: 'oled', label: 'OLED' },
  { id: 'chalk', label: 'Chalk' },
  { id: 'accent', label: 'Accent' },
  { id: 'wallpaper', label: 'Backdrop' },
];

export const WIDGET_FONTS: { id: WidgetFontStyle; label: string }[] = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'serif', label: 'Serif' },
  { id: 'mono', label: 'Mono' },
];

export const WIDGET_CORNERS: { id: WidgetCornerStyle; label: string }[] = [
  { id: 'squircle', label: 'Squircle' },
  { id: 'pill', label: 'Round' },
  { id: 'square', label: 'Square' },
];

function futureIsoDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultWidgetConfig(type: WidgetType): WidgetConfig {
  const meta = WIDGET_TEMPLATES.find((t) => t.type === type) || WIDGET_TEMPLATES[0];

  return {
    id: `widget-${type}-${Date.now()}`,
    type,
    size: meta.defaultSize,
    surface: 'matte',
    fontStyle: 'rounded',
    corners: 'squircle',
    padding: 0,
    rimBorder: true,
    useAccentText: false,
    clockMode: 'digital',
    use24Hour: false,
    showDate: true,
    photoSrc: '',
    photoCaption: 'Captured moment',
    noteTitle: 'DAILY FOCUS',
    noteBody: 'Stay minimal. Make it count.',
    countdownTitle: 'New Chapter',
    countdownDate: futureIsoDate(14),
    countdownMode: 'until',
    calendarShowWeek: true,
    createdAt: Date.now(),
  };
}

export function getWidgetTemplateLabel(type: WidgetType): string {
  return WIDGET_TEMPLATES.find((t) => t.type === type)?.label || 'Widget';
}
