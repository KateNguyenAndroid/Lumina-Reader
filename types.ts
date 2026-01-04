
export enum Theme {
  LIGHT = 'light',
  SEPIA = 'sepia',
  DARK = 'dark'
}

export enum FontSize {
  SMALL = 'text-sm',
  MEDIUM = 'text-base',
  LARGE = 'text-lg',
  XLARGE = 'text-xl'
}

export enum FontFamily {
  SERIF = 'font-serif',
  SANS = 'font-sans',
  MONO = 'font-mono'
}

export interface ReaderSettings {
  theme: Theme;
  fontSize: FontSize;
  fontFamily: FontFamily;
  progressBarHeight?: number;
  progressBarTransition?: number;
  paragraphSpacing?: number;
}

export interface Bookmark {
  page: number;
  note?: string;
}

export interface BookData {
  id: string; // Unique identifier for multi-doc support
  title: string;
  content: string; // Markdown or plain text
  htmlContent?: string; // Parsed HTML content
  coverUrl?: string;
  isLoading: boolean;
  bookmarks: Bookmark[];
  currentPage: number;
  activeHeadingId?: string; // Currently visible heading ID
}
