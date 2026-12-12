import React, { useState, useEffect } from 'react';
import type { ToolTab } from './types/pdf';
import { Navbar } from './components/Navbar';
import { HomeHub } from './components/HomeHub';
import { ImageToPdfTool } from './components/ImageToPdf/ImageToPdfTool';
import { MergePdfTool } from './components/MergePdf/MergePdfTool';
import { SplitPdfTool } from './components/SplitPdf/SplitPdfTool';
import { EditPdfTool } from './components/EditPdf/EditPdfTool';
import { ResizePdfTool } from './components/ResizePdf/ResizePdfTool';
import {
  Image as ImageIcon,
  Layers,
  Scissors,
  Type,
  Maximize2,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';

const TAB_TO_PATH: Record<ToolTab, string> = {
  home: '/',
  'image-to-pdf': '/image-to-pdf',
  merge: '/merge-pdf',
  split: '/split-pdf',
  edit: '/edit-pdf',
  resize: '/resize-pdf',
};

const TAB_SEO: Record<ToolTab, { title: string; description: string }> = {
  home: {
    title: 'Tasir PDF Editing Tool – Free Online PDF, Urdu & CNIC Editor',
    description:
      'Edit, merge, split, resize PDFs, and place CNIC front & back images on one page. Private browser-based PDF editor with Urdu Jameel Noori Nastaleeq support.',
  },
  'image-to-pdf': {
    title: 'Image to PDF & CNIC One-Page Maker – Tasir PDF Editing Tool',
    description:
      'Place CNIC front and back or passport images on one A4 page, drag, resize any side, crop edges, write text on images, and export to PDF privately.',
  },
  merge: {
    title: 'Merge PDF Online with Drag & Drop Reorder – Tasir PDF Editing Tool',
    description:
      'Combine multiple PDF files and reorder pages easily with drag-and-drop, rotate, or duplicate pages directly in your browser.',
  },
  split: {
    title: 'Split PDF & Extract Pages Online – Tasir PDF Editing Tool',
    description:
      'Split PDF documents by custom page ranges or visual page selection and download extracted PDFs or ZIP archives locally.',
  },
  edit: {
    title: 'Edit PDF Online (English & Urdu Nastaleeq) – Tasir PDF Editing Tool',
    description:
      'Edit existing PDF text while preserving font style and size, type Urdu in Jameel Noori Nastaleeq, sign, highlight, and redact files securely.',
  },
  resize: {
    title: 'Resize PDF Pages to A4, Letter & Legal – Tasir PDF Editing Tool',
    description:
      'Resize PDF page dimensions to A4, US Letter, Legal, A3, A5, or custom millimeter sizes with proportional scaling in your browser.',
  },
};

function getTabFromPath(pathname: string): ToolTab {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const match = (Object.entries(TAB_TO_PATH) as [ToolTab, string][]).find(
    ([, path]) => path === clean
  );
  return match ? match[0] : 'home';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ToolTab>(() =>
    typeof window !== 'undefined' ? getTabFromPath(window.location.pathname) : 'home'
  );
  const [sampleTool, setSampleTool] = useState<ToolTab | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      setSampleTool(null);
      setActiveTab(getTabFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const seo = TAB_SEO[activeTab];
    document.title = seo.title;

    const targetPath = TAB_TO_PATH[activeTab];
    const currentUrl = window.location.origin + targetPath;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', seo.description);
    setMeta('meta[property="og:title"]', seo.title);
    setMeta('meta[property="og:description"]', seo.description);
    setMeta('meta[property="og:url"]', currentUrl);
    setMeta('meta[name="twitter:title"]', seo.title);
    setMeta('meta[name="twitter:description"]', seo.description);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', currentUrl);
  }, [activeTab]);

  const navigateToTab = (tool: ToolTab) => {
    const targetPath = TAB_TO_PATH[tool];
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setActiveTab(tool);
  };

  const handleOpenSample = (tool: ToolTab) => {
    setSampleTool(tool);
    navigateToTab(tool);
  };

  const handleSelectTab = (tool: ToolTab) => {
    setSampleTool(null);
    navigateToTab(tool);
  };

  const getToolTitle = (tab: ToolTab) => {
    switch (tab) {
      case 'image-to-pdf':
        return 'Image to PDF Converter';
      case 'merge':
        return 'Merge PDF Files';
      case 'split':
        return 'Split PDF Document';
      case 'edit':
        return 'PDF Editor & Form Filler';
      case 'resize':
        return 'Resize PDF Dimensions';
      default:
        return 'All Tools';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-blue-600 selection:text-white">
      {/* Top Bar strictly following 3-zone contract */}
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onQuickDemo={() => handleOpenSample('edit')}
      />

      {/* Breadcrumb strip when inside a tool */}
      {activeTab !== 'home' && (
        <div className="bg-white border-b border-slate-200 px-6 py-2.5">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                onClick={() => handleSelectTab('home')}
                className="hover:text-slate-900 transition-colors"
              >
                All Tools
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-semibold text-slate-900">{getToolTitle(activeTab)}</span>
            </div>

            {/* Quick tool switcher icons */}
            <div className="hidden sm:flex items-center gap-1">
              {[
                { id: 'image-to-pdf' as ToolTab, icon: ImageIcon, title: 'Image to PDF' },
                { id: 'merge' as ToolTab, icon: Layers, title: 'Merge PDF' },
                { id: 'split' as ToolTab, icon: Scissors, title: 'Split PDF' },
                { id: 'edit' as ToolTab, icon: Type, title: 'Edit PDF' },
                { id: 'resize' as ToolTab, icon: Maximize2, title: 'Resize PDF' },
              ].map((t) => {
                const Icon = t.icon;
                const isCur = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectTab(t.id)}
                    title={t.title}
                    className={`p-1.5 rounded-md transition-colors ${
                      isCur
                        ? 'bg-slate-200 text-slate-900'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'home' && (
          <HomeHub
            onSelectTool={handleSelectTab}
            onOpenSample={handleOpenSample}
          />
        )}

        {activeTab === 'image-to-pdf' && <ImageToPdfTool autoLoadSample={sampleTool === 'image-to-pdf'} />}
        {activeTab === 'merge' && <MergePdfTool autoLoadSample={sampleTool === 'merge'} />}
        {activeTab === 'split' && <SplitPdfTool autoLoadSample={sampleTool === 'split'} />}
        {activeTab === 'edit' && <EditPdfTool autoLoadSample={sampleTool === 'edit'} />}
        {activeTab === 'resize' && <ResizePdfTool autoLoadSample={sampleTool === 'resize'} />}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 px-6 mt-auto">
        <div className="max-w-7xl mx-auto space-y-4">
          <nav aria-label="PDF Tools" className="flex flex-wrap items-center justify-center md:justify-start gap-x-5 gap-y-2 text-xs text-slate-600 border-b border-slate-100 pb-4">
            <a
              href="/merge-pdf"
              onClick={(e) => {
                e.preventDefault();
                handleSelectTab('merge');
              }}
              className="hover:text-blue-600 transition-colors"
            >
              Merge PDF online free
            </a>
            <a
              href="/split-pdf"
              onClick={(e) => {
                e.preventDefault();
                handleSelectTab('split');
              }}
              className="hover:text-blue-600 transition-colors"
            >
              Split PDF online
            </a>
            <a
              href="/edit-pdf"
              onClick={(e) => {
                e.preventDefault();
                handleSelectTab('edit');
              }}
              className="hover:text-blue-600 transition-colors"
            >
              Edit PDF online with Urdu text
            </a>
            <a
              href="/image-to-pdf"
              onClick={(e) => {
                e.preventDefault();
                handleSelectTab('image-to-pdf');
              }}
              className="hover:text-blue-600 transition-colors"
            >
              Image to PDF and CNIC one-page maker
            </a>
            <a
              href="/resize-pdf"
              onClick={(e) => {
                e.preventDefault();
                handleSelectTab('resize');
              }}
              className="hover:text-blue-600 transition-colors"
            >
              Resize PDF to A4 online
            </a>
          </nav>

          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">Tasir PDF Editing Tool</span>
              <span aria-hidden="true">·</span>
              <span>Client-side PDF workstation</span>
            </div>

            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-slate-600">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Files never leave your browser</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Local WebAssembly &amp; Canvas processing</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
