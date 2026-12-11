export type FontFamilyId =
  | 'Helvetica'
  | 'Inter'
  | 'Roboto'
  | 'Open Sans'
  | 'Calibri'
  | 'Montserrat'
  | 'Times'
  | 'Georgia'
  | 'Garamond'
  | 'Cambria'
  | 'Merriweather'
  | 'Courier'
  | 'JetBrains Mono'
  | 'Oswald'
  | 'Caveat'
  | 'Dancing Script'
  | 'Jameel Noori Nastaleeq'
  | 'Noto Nastaliq Urdu'
  | 'Noto Naskh Arabic';

export interface FontOption {
  id: FontFamilyId;
  label: string;
  category: 'Sans-Serif' | 'Serif' | 'Monospace' | 'Display & Handwriting' | 'Urdu & Arabic';
  cssStack: string;
  isStandardPdf?: boolean;
  isRtlFont?: boolean;
}

export const FONT_OPTIONS: FontOption[] = [
  // Sans-Serif
  {
    id: 'Helvetica',
    label: 'Helvetica / Arial (Standard)',
    category: 'Sans-Serif',
    cssStack: 'Helvetica, Arial, "Liberation Sans", sans-serif',
    isStandardPdf: true,
  },
  {
    id: 'Calibri',
    label: 'Calibri (Modern Office)',
    category: 'Sans-Serif',
    cssStack: '"Carlito", Calibri, "Segoe UI", sans-serif',
  },
  {
    id: 'Inter',
    label: 'Inter (Clean Modern)',
    category: 'Sans-Serif',
    cssStack: '"Inter", system-ui, sans-serif',
  },
  {
    id: 'Roboto',
    label: 'Roboto (Geometric Sans)',
    category: 'Sans-Serif',
    cssStack: '"Roboto", Arial, sans-serif',
  },
  {
    id: 'Open Sans',
    label: 'Open Sans (Readable)',
    category: 'Sans-Serif',
    cssStack: '"Open Sans", Arial, sans-serif',
  },
  {
    id: 'Montserrat',
    label: 'Montserrat (Stylish Header)',
    category: 'Sans-Serif',
    cssStack: '"Montserrat", sans-serif',
  },

  // Serif
  {
    id: 'Times',
    label: 'Times New Roman (Classic)',
    category: 'Serif',
    cssStack: '"Times New Roman", Times, "Liberation Serif", serif',
    isStandardPdf: true,
  },
  {
    id: 'Cambria',
    label: 'Cambria (Document Serif)',
    category: 'Serif',
    cssStack: '"Caladea", Cambria, Georgia, serif',
  },
  {
    id: 'Georgia',
    label: 'Georgia (Editorial Serif)',
    category: 'Serif',
    cssStack: 'Georgia, "Times New Roman", serif',
  },
  {
    id: 'Garamond',
    label: 'EB Garamond (Book Serif)',
    category: 'Serif',
    cssStack: '"EB Garamond", Garamond, serif',
  },
  {
    id: 'Merriweather',
    label: 'Merriweather (Bold Serif)',
    category: 'Serif',
    cssStack: '"Merriweather", Georgia, serif',
  },

  // Monospace
  {
    id: 'Courier',
    label: 'Courier (Typewriter)',
    category: 'Monospace',
    cssStack: '"Courier New", Courier, monospace',
    isStandardPdf: true,
  },
  {
    id: 'JetBrains Mono',
    label: 'JetBrains Mono (Code)',
    category: 'Monospace',
    cssStack: '"JetBrains Mono", monospace',
  },

  // Display & Handwriting
  {
    id: 'Oswald',
    label: 'Oswald (Condensed Title)',
    category: 'Display & Handwriting',
    cssStack: '"Oswald", Impact, sans-serif',
  },
  {
    id: 'Caveat',
    label: 'Caveat (Handwriting)',
    category: 'Display & Handwriting',
    cssStack: '"Caveat", cursive',
  },
  {
    id: 'Dancing Script',
    label: 'Dancing Script (Calligraphy)',
    category: 'Display & Handwriting',
    cssStack: '"Dancing Script", cursive',
  },

  // Urdu & Arabic
  {
    id: 'Jameel Noori Nastaleeq',
    label: 'Jameel Noori Nastaleeq (جمیل نوری نستعلیق)',
    category: 'Urdu & Arabic',
    cssStack: '"Jameel Noori Nastaleeq", "Noto Nastaliq Urdu", "Alvi Nastaleeq", serif',
    isRtlFont: true,
  },
  {
    id: 'Noto Nastaliq Urdu',
    label: 'Noto Nastaliq Urdu (نستعلیق اردو)',
    category: 'Urdu & Arabic',
    cssStack: '"Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", serif',
    isRtlFont: true,
  },
  {
    id: 'Noto Naskh Arabic',
    label: 'Noto Naskh Arabic / Amiri (نسخ / عربی)',
    category: 'Urdu & Arabic',
    cssStack: '"Noto Naskh Arabic", "Amiri", Tahoma, serif',
    isRtlFont: true,
  },
];

export function hasRtlOrUrduScript(text?: string): boolean {
  if (!text) return false;
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

export function isUrduOrArabicFont(id?: FontFamilyId | string): boolean {
  return id === 'Jameel Noori Nastaleeq' || id === 'Noto Nastaliq Urdu' || id === 'Noto Naskh Arabic';
}

/**
 * Converts Arabic Presentation Forms (U+FB50..U+FDCF, U+FE70..U+FEFF) back into
 * standard logical Unicode Urdu/Arabic letters so web fonts & OpenType shaping preserve
 * exact ligatures and editable cursive joining instead of disconnecting into isolated stubs.
 */
export function normalizeArabicPresentationForms(str: string): string {
  if (!/[\uFB50-\uFDFF\uFE70-\uFEFF]/.test(str)) return str;
  return str.replace(/[\uFB50-\uFDCF\uFE70-\uFEFF]/g, (ch) => ch.normalize('NFKC'));
}

export function getCssFontFamily(id?: FontFamilyId | string): string {
  const found = FONT_OPTIONS.find((f) => f.id === id);
  return found ? found.cssStack : FONT_OPTIONS[0].cssStack;
}

/**
 * Maps an internal PDF font descriptor name + flags to the closest visual FontFamilyId
 */
export function matchPdfFontStyle(params: {
  rawFontName?: string;
  styleFamily?: string;
  sampleText?: string;
  isBoldFlag?: boolean;
  isItalicFlag?: boolean;
  isBlackFlag?: boolean;
  isSerifFlag?: boolean;
  isMonoFlag?: boolean;
}): {
  fontFamily: FontFamilyId;
  isBold: boolean;
  isItalic: boolean;
} {
  // Strip subset prefix like "ABCDEF+" and work strictly on the PDF font name first
  const rawName = (params.rawFontName || '').replace(/^[A-Z]{6}\+/, '');
  const cleanedName = rawName.toLowerCase();
  // Remove "sans-serif" / "sansserif" so substring "serif" never false-triggers on sans-serif fonts
  const cleanedNoSans = cleanedName.replace(/sans[\s_-]*serif/g, '');
  const styleHint = (params.styleFamily || '').toLowerCase().trim();
  const isRtlScript = hasRtlOrUrduScript(params.sampleText);

  const isBold = Boolean(
    params.isBoldFlag ||
      params.isBlackFlag ||
      /bold|black|heavy|demi|semibold|extrabold|medi(?!a)|[-_,]b\b|bd\b|[-_]700/i.test(cleanedName)
  );

  const isItalic = Boolean(
    params.isItalicFlag ||
      /italic|oblique|slanted|[-_,]i\b|[-_,]bi\b|[-_]it\b/i.test(cleanedName)
  );

  let fontFamily: FontFamilyId = 'Helvetica';

  if (/noto\s*nastaliq/i.test(cleanedName)) {
    fontFamily = 'Noto Nastaliq Urdu';
  } else if (/jameel|noori|nastaliq|nastaleeq|alvi|nafees|mehr|fajer|gulzar|pak\s*nastaleeq/i.test(cleanedName)) {
    fontFamily = 'Jameel Noori Nastaleeq';
  } else if (/naskh|amiri|scheherazade|lateef|traditional\s*arabic|simplified\s*arabic|arabic\s*typesetting|sakkal|geeza/i.test(cleanedName)) {
    fontFamily = 'Noto Naskh Arabic';
  } else if (isRtlScript) {
    // Urdu-specific characters ([پٹچڈڑژکگںھہئے]) or generic Nastaleeq/Naskh detection
    const hasUrduOnlyLetters = /[پٹچڈڑژکگںھہئے]/.test(params.sampleText || '');
    fontFamily = !hasUrduOnlyLetters && /naskh|arabic/i.test(cleanedName)
      ? 'Noto Naskh Arabic'
      : 'Jameel Noori Nastaleeq';
  } else if (
    params.isMonoFlag ||
    styleHint === 'monospace' ||
    /courier|cousine|liberation\s*mono|nimbus\s*mono|mono|consolas|menlo|jetbrains|source\s*code|fira\s*code|inconsolata|fixed|typewriter/i.test(cleanedName)
  ) {
    fontFamily = /jetbrains|consolas|fira|source|inconsolata|roboto\s*mono/i.test(cleanedName)
      ? 'JetBrains Mono'
      : 'Courier';
  } else if (/calibri|carlito|aptos|segoe/i.test(cleanedName)) {
    fontFamily = 'Calibri';
  } else if (/cambria|caladea|constantia/i.test(cleanedName)) {
    fontFamily = 'Cambria';
  } else if (/georgia|charter/i.test(cleanedName)) {
    fontFamily = 'Georgia';
  } else if (/garamond/i.test(cleanedName)) {
    fontFamily = 'Garamond';
  } else if (/merriweather/i.test(cleanedName)) {
    fontFamily = 'Merriweather';
  } else if (/montserrat/i.test(cleanedName)) {
    fontFamily = 'Montserrat';
  } else if (/roboto/i.test(cleanedName)) {
    fontFamily = 'Roboto';
  } else if (/open\s*sans|opensans/i.test(cleanedName)) {
    fontFamily = 'Open Sans';
  } else if (/inter/i.test(cleanedName)) {
    fontFamily = 'Inter';
  } else if (/oswald|impact|condensed/i.test(cleanedName)) {
    fontFamily = 'Oswald';
  } else if (/caveat/i.test(cleanedName)) {
    fontFamily = 'Caveat';
  } else if (/dancing|script|brush/i.test(cleanedName)) {
    fontFamily = 'Dancing Script';
  } else if (
    /helvetica|arial|swiss|arimo|liberation\s*sans|nimbus\s*sans|dejavu\s*sans|noto\s*sans|verdana|tahoma|trebuchet|lato|poppins/i.test(cleanedName)
  ) {
    fontFamily = 'Helvetica';
  } else if (
    params.isSerifFlag ||
    styleHint === 'serif' ||
    /times|tinos|roman|serif|palatino|baskerville|minion|bookman|century|liberation\s*serif|dejavu\s*serif|noto\s*serif/i.test(cleanedNoSans)
  ) {
    fontFamily = 'Times';
  } else {
    fontFamily = 'Helvetica';
  }

  return { fontFamily, isBold, isItalic };
}
