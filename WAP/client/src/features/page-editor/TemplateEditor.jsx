import { useEffect, useRef, useState } from 'react';
import grapesjs from 'grapesjs';
import 'grapesjs/dist/css/grapes.min.css';
import './editor.css';
import {
  Monitor,
  Tablet,
  Smartphone,
  Undo2,
  Redo2,
  Save,
  ZoomIn,
  ZoomOut,
  Sparkles,
  Layers,
  LayoutTemplate,
  ShieldCheck,
  Puzzle,
  ImageIcon,
  Code2,
  Upload,
  Trash2,
  Copy,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  ArrowLeft as ArrowLeftIcon,
  ArrowRight,
  ChevronLeft,
} from 'lucide-react';
import {
  ELEMENT_SECTIONS,
  FUNNEL_PARTS,
  TEXT_AND_BUTTONS,
  registerEditorBlocks,
} from './blocks.js';
import { FLOW_RUNTIME_CSS, FLOW_RUNTIME_STYLESHEET_HREFS } from './flowRuntimeCss.js';
import {
  LAYOUT_DESKTOP,
  LAYOUT_MOBILE,
  buildSavePayload,
  layoutKeyForDevice,
  parseDeviceLayouts,
  snapshotEditor,
} from './deviceLayouts.js';
import { templatesApi } from '../../services/api/templates.api.js';
import { useStore } from '../../store/useStore.js';

const RAIL_TABS = [
  { id: 'design', label: 'DESIGN', hint: 'Start with a full page design template', icon: LayoutTemplate },
  { id: 'funnel', label: 'FUNNEL', hint: 'Re-add required OTP & subscription buttons', icon: ShieldCheck },
  { id: 'elements', label: 'ELEMENTS', hint: 'Drag layout sections and cards', icon: Layers },
  { id: 'text', label: 'TEXT', hint: 'Buttons, headings, images & dividers', icon: Puzzle },
  { id: 'uploads', label: 'UPLOADS', hint: 'Upload and manage custom photos', icon: ImageIcon },
  { id: 'layers', label: 'LAYERS', hint: 'DOM structure and element tree', icon: Layers },
  { id: 'code', label: 'CODE', hint: 'Edit raw HTML and CSS of the page', icon: Code2 },
];

export function TemplateEditor({
  initialData,
  pageType,
  otpStep,
  onSave,
  saving,
  prebuiltTemplates = [],
  toolbarLeft,
  toolbarRight,
}) {
  const { addToast } = useStore();
  const containerRef = useRef(null);
  const editorRef = useRef(null);
  const layoutsRef = useRef({ desktop: null, mobile: null });
  const currentKeyRef = useRef(LAYOUT_MOBILE);

  const [device, setDevice] = useState('Mobile');
  const [zoom, setZoom] = useState(100);
  const [railTab, setRailTab] = useState('funnel');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCmp, setSelectedCmp] = useState(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [assets, setAssets] = useState([
    '/templates/moov-sante/hero-home.jpg',
    '/templates/wellness360.jpg',
  ]);
  const [codeHtml, setCodeHtml] = useState('');
  const [codeCss, setCodeCss] = useState('');

  useEffect(() => {
    if (!containerRef.current) return;

    const editor = grapesjs.init({
      container: containerRef.current,
      height: '100%',
      width: 'auto',
      fromElement: false,
      storageManager: false,
      dragMode: 'translate',
      deviceManager: {
        devices: [
          { name: 'Mobile', width: '375px', widthMedia: '767px' },
          { name: 'Tablet', width: '768px', widthMedia: '992px' },
          { name: 'Desktop', width: '' },
        ],
      },
      canvas: { styles: FLOW_RUNTIME_STYLESHEET_HREFS },
      styleManager: { appendTo: '#gjs-styles' },
      traitManager: { appendTo: '#gjs-traits' },
      layerManager: { appendTo: '#gjs-layers' },
    });

    editor.setDevice('Mobile');

    editor.on('load', () => {
      const doc = editor.Canvas.getDocument();
      if (doc?.head) {
        const styleEl = doc.createElement('style');
        styleEl.textContent = FLOW_RUNTIME_CSS;
        doc.head.appendChild(styleEl);
      }
    });

    editor.on('component:selected', (cmp) => setSelectedCmp(cmp));
    editor.on('component:deselected', () => setSelectedCmp(editor.getSelected() || null));

    registerEditorBlocks(editor);
    editorRef.current = editor;

    return () => {
      editor.destroy();
      editorRef.current = null;
    };
  }, []);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !initialData) return;

    const layouts = parseDeviceLayouts(
      initialData.projectData,
      initialData.html,
      initialData.css,
    );
    layoutsRef.current = layouts;
    const active = layouts[currentKeyRef.current] || layouts.desktop;

    editor.setComponents(active?.html || '');
    editor.setStyle(active?.css || '');
    setCodeHtml(active?.html || '');
    setCodeCss(active?.css || '');

    if (pageType === 'OTP' && otpStep) {
      const wrapper = editor.getWrapper();
      const s1 = wrapper?.find?.('[data-otp-step="1"]')?.[0];
      const s2 = wrapper?.find?.('[data-otp-step="2"]')?.[0];
      if (s1 && s2) {
        if (otpStep === 'number') {
          s1.removeStyle('display');
          s2.addStyle({ display: 'none' });
        } else {
          s1.addStyle({ display: 'none' });
          s2.removeStyle('display');
        }
      }
    }
  }, [initialData, pageType, otpStep]);

  const handleDeviceSwitch = (nextDevice) => {
    const editor = editorRef.current;
    if (!editor) return;

    const prevKey = currentKeyRef.current;
    const nextKey = layoutKeyForDevice(nextDevice);
    const snap = snapshotEditor(editor);

    layoutsRef.current = {
      ...layoutsRef.current,
      [prevKey]: {
        html: snap.html,
        css: snap.css,
        customWidth: prevKey === LAYOUT_MOBILE ? '375' : '',
        customHeight: '',
      },
    };

    editor.setDevice(nextDevice);
    setDevice(nextDevice);

    if (prevKey !== nextKey) {
      currentKeyRef.current = nextKey;
      const target = layoutsRef.current[nextKey] || layoutsRef.current.desktop;
      if (target?.html) {
        editor.setComponents(target.html);
        editor.setStyle(target.css || '');
      }
    }
  };

  const handleZoom = (delta) => {
    const next = Math.min(150, Math.max(50, zoom + delta));
    setZoom(next);
    const frame = editorRef.current?.Canvas.getFrameEl()?.parentElement;
    if (frame) {
      frame.style.transform = `scale(${next / 100})`;
      frame.style.transformOrigin = 'top center';
    }
  };

  const insertContent = (content) => {
    const editor = editorRef.current;
    if (!editor) return;
    const target = editor.getSelected() || editor.getWrapper();
    if (target?.append) {
      target.append(content);
    } else {
      editor.addComponents(content);
    }
  };

  const handleUploadFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await templatesApi.uploadImage(file);
      setAssets((prev) => [res.url, ...prev]);
      addToast('Photo uploaded', 'success');
    } catch (err) {
      addToast(err.message || 'Upload failed', 'error');
    }
  };

  const handleSave = (andPreview = false) => {
    const editor = editorRef.current;
    if (!editor) return;
    const payload = buildSavePayload(editor, layoutsRef.current, currentKeyRef.current);
    onSave(payload, andPreview);
  };

  const updateSelectedStyle = (prop, val) => {
    if (!selectedCmp) return;
    selectedCmp.addStyle({ [prop]: val });
  };

  const currentTabMeta = RAIL_TABS.find((t) => t.id === railTab);

  const filterList = (items) => {
    const q = search.trim().toLowerCase();
    return q ? items.filter((i) => i.label.toLowerCase().includes(q)) : items;
  };

  return (
    <div className="tc-builder flex-1 flex flex-col min-h-0 bg-bg-base">
      {/* Canva Studio Top Bar (matching 8 screenshots) */}
      <header className="h-14 bg-bg-elevated border-b border-border px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {toolbarLeft}
          <div className="hidden sm:flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-fg">{pageType}</span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-success-muted text-success-fg text-[10px] font-medium">
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  Saved
                </span>
              </div>
              <div className="text-[10px] text-fg-muted">Canva Studio Funnel Editor</div>
            </div>
          </div>
        </div>

        {/* Device & Zoom */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center bg-bg-muted p-0.5 rounded-lg border border-border">
            {[
              { id: 'Mobile', icon: Smartphone, label: 'Mobile (375px)' },
              { id: 'Tablet', icon: Tablet, label: 'Tablet' },
              { id: 'Desktop', icon: Monitor, label: 'Desktop' },
            ].map((d) => {
              const Icon = d.icon;
              const active = device === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleDeviceSwitch(d.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                    active ? 'bg-bg-elevated text-accent shadow-sm border border-accent/20' : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{d.label}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden lg:inline-flex items-center gap-1 border border-border rounded-lg px-2 py-1 bg-bg-elevated text-xs">
            <button type="button" onClick={() => handleZoom(-10)} className="text-fg-muted hover:text-fg cursor-pointer">
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="w-10 text-center tabular-nums font-medium">{zoom}%</span>
            <button type="button" onClick={() => handleZoom(10)} className="text-fg-muted hover:text-fg cursor-pointer">
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => editorRef.current?.UndoManager.undo()}
            className="p-1.5 rounded-md border border-border bg-bg-elevated text-fg-muted hover:text-fg cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editorRef.current?.UndoManager.redo()}
            className="p-1.5 rounded-md border border-border bg-bg-elevated text-fg-muted hover:text-fg cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          {toolbarRight}
          <button
            type="button"
            onClick={() => handleSave(false)}
            disabled={saving}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border bg-bg-elevated hover:bg-bg-muted text-xs font-medium text-fg cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            disabled={saving}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-semibold shadow-sm hover:opacity-95 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Save &amp; preview
          </button>
        </div>
      </header>

      {/* Main 4-Part Studio Layout */}
      <div className="flex-1 flex min-h-0">
        {/* 1. Far-Left Vertical Icon Rail */}
        <nav className="w-[68px] bg-bg-elevated border-r border-border py-2 flex flex-col items-center gap-1 shrink-0">
          {RAIL_TABS.map((t) => {
            const Icon = t.icon;
            const active = railTab === t.id && drawerOpen;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (railTab === t.id) setDrawerOpen((v) => !v);
                  else {
                    setRailTab(t.id);
                    setDrawerOpen(true);
                  }
                }}
                className={`w-14 py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[9px] font-semibold tracking-wide transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-fg-muted hover:bg-bg-muted hover:text-fg'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </nav>

        {/* 2. Left Drawer */}
        {drawerOpen && (
          <aside className="w-[272px] bg-bg-elevated border-r border-border flex flex-col shrink-0">
            <div className="p-3.5 border-b border-border flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-fg">
                  {currentTabMeta?.label}
                </div>
                <div className="text-[11px] text-fg-muted mt-0.5">{currentTabMeta?.hint}</div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1 rounded text-fg-subtle hover:text-fg cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {(railTab === 'funnel' || railTab === 'elements' || railTab === 'text') && (
              <div className="p-3 border-b border-border space-y-1.5">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search parts..."
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-bg-subtle text-xs"
                />
                <div className="text-[10px] text-indigo-600 font-medium">
                  Click or drag onto the page →
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {railTab === 'design' &&
                prebuiltTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      editorRef.current?.setComponents(tpl.data?.html || '');
                      editorRef.current?.setStyle(tpl.data?.css || '');
                      addToast(`Applied "${tpl.name}"`, 'success');
                    }}
                    className="w-full text-left rounded-xl border border-border bg-bg-subtle hover:border-indigo-500 p-3 transition-all cursor-pointer space-y-1.5"
                  >
                    <div className="h-20 rounded-lg bg-gradient-to-br from-slate-100 to-indigo-50 border border-border flex items-center justify-center text-xs font-semibold text-indigo-600">
                      {tpl.name}
                    </div>
                    <div className="text-xs font-semibold text-fg">{tpl.name}</div>
                    {tpl.data?.description && (
                      <div className="text-[11px] text-fg-muted leading-snug">
                        {tpl.data.description}
                      </div>
                    )}
                  </button>
                ))}

              {(railTab === 'funnel' || railTab === 'elements' || railTab === 'text') && (
                <div className="grid grid-cols-2 gap-2.5">
                  {filterList(
                    railTab === 'funnel'
                      ? FUNNEL_PARTS
                      : railTab === 'elements'
                        ? ELEMENT_SECTIONS
                        : TEXT_AND_BUTTONS,
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => insertContent(item.content)}
                      className="rounded-xl border border-border bg-bg-elevated hover:border-indigo-500 p-2.5 text-center transition-all cursor-pointer flex flex-col items-center gap-2"
                    >
                      <div className="w-full h-14 rounded-lg bg-bg-muted flex items-center justify-center">
                        <div className="w-10 h-2.5 rounded bg-indigo-500/80" />
                      </div>
                      <span className="text-[11px] font-medium text-fg leading-tight">
                        {item.label}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {railTab === 'uploads' && (
                <div className="space-y-3">
                  <label className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-border bg-bg-subtle hover:bg-bg-muted text-xs font-medium text-fg cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload a photo
                    <input type="file" accept="image/*" onChange={handleUploadFile} className="hidden" />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {assets.map((src) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() =>
                          insertContent({
                            type: 'image',
                            attributes: { src },
                            style: { width: '100%' },
                          })
                        }
                        className="rounded-lg overflow-hidden border border-border hover:border-indigo-500 cursor-pointer"
                      >
                        <img src={src} alt="Uploaded" className="w-full h-20 object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div id="gjs-layers" className={railTab === 'layers' ? 'block' : 'hidden'} />

              {railTab === 'code' && (
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] font-semibold text-fg-muted mb-1">HTML</div>
                    <textarea
                      rows={10}
                      value={codeHtml}
                      onChange={(e) => setCodeHtml(e.target.value)}
                      className="w-full font-mono text-[11px] p-2 rounded-lg border border-border bg-bg-subtle"
                    />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-fg-muted mb-1">CSS</div>
                    <textarea
                      rows={8}
                      value={codeCss}
                      onChange={(e) => setCodeCss(e.target.value)}
                      className="w-full font-mono text-[11px] p-2 rounded-lg border border-border bg-bg-subtle"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      editorRef.current?.setComponents(codeHtml);
                      editorRef.current?.setStyle(codeCss);
                      addToast('Code applied', 'success');
                    }}
                    className="w-full py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Apply HTML / CSS
                  </button>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* 3. Center Canvas */}
        <div className="flex-1 min-w-0 bg-[#eef1f5] flex flex-col overflow-auto">
          <div className="px-4 py-2 bg-bg-elevated border-b border-border flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-success" />
              <span className="font-medium text-fg">{pageType} page</span>
              <span className="text-fg-muted hidden sm:inline">
                — this page is fully customizable
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-bg-elevated border border-border text-[11px] text-fg-muted">
              {device === 'Mobile' ? 'Mobile View (375 × 812)' : `${device} View`}
            </span>
          </div>
          <div className="flex-1 p-5 overflow-auto">
            <div ref={containerRef} className="h-full" />
          </div>
        </div>

        {/* 4. Right Inspector (Canva-style) */}
        <aside className="w-[288px] bg-bg-elevated border-l border-border flex flex-col shrink-0">
          {!selectedCmp ? (
            <div className="flex-1 flex flex-col">
              <div className="px-4 py-3 border-b border-border text-xs font-bold uppercase tracking-wider text-fg-muted">
                Inspector
              </div>
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="text-xs font-semibold text-fg">No element selected</div>
                <p className="text-[11px] text-fg-muted leading-relaxed">
                  Click any section, text, or button on the artboard to inspect and tweak styling.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-border">
                <div>
                  <div className="text-sm font-semibold text-fg">Block</div>
                  <div className="text-[11px] text-fg-muted">Change how this looks</div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => selectedCmp.clone()}
                    className="text-fg-muted hover:text-fg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      selectedCmp.remove();
                      setSelectedCmp(null);
                    }}
                    className="text-danger hover:opacity-80 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-fg-muted mb-1">Text color</label>
                  <input
                    type="color"
                    onChange={(e) => updateSelectedStyle('color', e.target.value)}
                    className="w-full h-8 rounded border border-border cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block font-medium text-fg-muted mb-1">Background color</label>
                  <input
                    type="color"
                    onChange={(e) => updateSelectedStyle('background-color', e.target.value)}
                    className="w-full h-8 rounded border border-border cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block font-medium text-fg-muted mb-1">Alignment</label>
                  <select
                    onChange={(e) => updateSelectedStyle('text-align', e.target.value)}
                    className="w-full rounded-md border border-border bg-bg-elevated px-2.5 py-1.5"
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-medium text-fg-muted mb-1">Width</label>
                    <input
                      placeholder="e.g. 100%"
                      onBlur={(e) => e.target.value && updateSelectedStyle('width', e.target.value)}
                      className="w-full rounded-md border border-border px-2 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-fg-muted mb-1">Border radius</label>
                    <input
                      placeholder="e.g. 12px"
                      onBlur={(e) =>
                        e.target.value && updateSelectedStyle('border-radius', e.target.value)
                      }
                      className="w-full rounded-md border border-border px-2 py-1.5"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-border">
                  <div className="font-medium text-fg-muted mb-2">Move on page</div>
                  <div className="grid grid-cols-3 gap-1.5 max-w-[140px] mx-auto">
                    <div />
                    <button
                      type="button"
                      onClick={() => updateSelectedStyle('margin-top', '-8px')}
                      className="p-1.5 rounded border border-border flex justify-center hover:bg-bg-muted cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <div />
                    <button
                      type="button"
                      onClick={() => updateSelectedStyle('margin-left', '-8px')}
                      className="p-1.5 rounded border border-border flex justify-center hover:bg-bg-muted cursor-pointer"
                    >
                      <ArrowLeftIcon className="w-3.5 h-3.5" />
                    </button>
                    <div className="text-[10px] text-fg-subtle flex items-center justify-center">
                      Move
                    </div>
                    <button
                      type="button"
                      onClick={() => updateSelectedStyle('margin-right', '-8px')}
                      className="p-1.5 rounded border border-border flex justify-center hover:bg-bg-muted cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <div />
                    <button
                      type="button"
                      onClick={() => updateSelectedStyle('margin-bottom', '-8px')}
                      className="p-1.5 rounded border border-border flex justify-center hover:bg-bg-muted cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <div />
                  </div>
                </div>

                <label className="flex items-center gap-2 pt-2 border-t border-border cursor-pointer">
                  <input
                    type="checkbox"
                    checked={advancedOpen}
                    onChange={(e) => setAdvancedOpen(e.target.checked)}
                    className="rounded border-border text-accent"
                  />
                  <span className="font-medium text-fg">Advanced styling options</span>
                </label>

                <div className={advancedOpen ? 'block space-y-2' : 'hidden'}>
                  <div id="gjs-styles" />
                  <div id="gjs-traits" />
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
