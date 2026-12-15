import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, ChevronDown, CheckCircle2 } from 'lucide-react';
import Button from '../../shared/components/Button.jsx';
import { campaignsApi } from '../../services/api/campaigns.api.js';
import { templatesApi } from '../../services/api/templates.api.js';
import { FUNNEL_PAGE_TYPES } from '../../shared/constants.js';
import { useStore } from '../../store/useStore.js';
import { TemplateEditor } from './TemplateEditor.jsx';
import { mergeOtpStepsIfNeeded } from './otpStepMerge.js';

export function PageEditorPage() {
  const { id, pageType, countryCode, operatorCode } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useStore();

  const otpStep = searchParams.get('step') || 'number';
  const [campaign, setCampaign] = useState(null);
  const [pageData, setPageData] = useState(null);
  const [prebuilt, setPrebuilt] = useState([]);
  const [saving, setSaving] = useState(false);
  const [pagesMenuOpen, setPagesMenuOpen] = useState(false);

  const basePath =
    countryCode && operatorCode
      ? `/markets/${countryCode}/${operatorCode}/campaigns/${id}`
      : `/campaigns/${id}`;

  useEffect(() => {
    Promise.all([
      campaignsApi.get(id),
      campaignsApi.getPage(id, pageType),
      templatesApi.listPrebuilt(),
    ])
      .then(([camp, page, tplList]) => {
        setCampaign(camp);
        setPageData(page.data);
        setPrebuilt(tplList || []);
      })
      .catch((err) => addToast(err.message, 'error'));
  }, [id, pageType, addToast]);

  const handleSave = async (payload, andPreview = false) => {
    setSaving(true);
    try {
      let finalPayload = payload;
      if (String(pageType).toUpperCase() === 'OTP') {
        const merged = mergeOtpStepsIfNeeded({
          step: otpStep,
          currentHtml: payload.html,
          currentCss: payload.css,
          previousHtml: pageData?.html || '',
          previousCss: pageData?.css || '',
        });
        if (merged.merged) {
          finalPayload = { ...payload, html: merged.html, css: merged.css };
        }
      }
      const saved = await campaignsApi.savePage(id, pageType, finalPayload);
      setPageData(saved.data);
      addToast(`${pageType} page saved`, 'success');
      if (andPreview && campaign?.trackingId) {
        window.open(`/flow/${campaign.trackingId}`, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const configuredPages = new Set(
    (campaign?.pages || [])
      .filter((p) => p.template?.data?.html?.trim())
      .map((p) => p.pageType),
  );

  const toolbarLeft = (
    <Link to={basePath}>
      <Button variant="outline" size="sm">
        <ArrowLeft className="w-3.5 h-3.5" />
      </Button>
    </Link>
  );

  const toolbarRight = (
    <>
      <div className="relative">
        <button
          type="button"
          onClick={() => setPagesMenuOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border bg-bg-elevated hover:bg-bg-muted text-xs font-medium text-fg cursor-pointer"
        >
          <span>{String(pageType).toUpperCase()}</span>
          <ChevronDown className="w-3.5 h-3.5 text-fg-muted" />
        </button>
        {pagesMenuOpen && (
          <div className="absolute right-0 top-full mt-1 w-52 py-1 bg-bg-elevated border border-border rounded-lg shadow-lg z-50">
            {FUNNEL_PAGE_TYPES.map((step) => {
              const active = step.id === String(pageType).toUpperCase();
              const hasContent = configuredPages.has(step.id);
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => {
                    setPagesMenuOpen(false);
                    navigate(`${basePath}/edit/${step.id}`);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium cursor-pointer ${
                    active ? 'bg-accent-muted text-accent' : 'text-fg hover:bg-bg-subtle'
                  }`}
                >
                  <span>{step.label}</span>
                  {hasContent && <CheckCircle2 className="w-3.5 h-3.5 text-success" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {String(pageType).toUpperCase() === 'OTP' && (
        <div className="inline-flex items-center bg-bg-muted p-0.5 rounded-md border border-border text-xs font-medium">
          <button
            type="button"
            onClick={() => setSearchParams({ step: 'number' })}
            className={`px-2 py-1 rounded cursor-pointer ${
              otpStep === 'number' ? 'bg-bg-elevated text-fg shadow-sm' : 'text-fg-muted'
            }`}
          >
            Number
          </button>
          <button
            type="button"
            onClick={() => setSearchParams({ step: 'otp' })}
            className={`px-2 py-1 rounded cursor-pointer ${
              otpStep === 'otp' ? 'bg-bg-elevated text-fg shadow-sm' : 'text-fg-muted'
            }`}
          >
            PIN
          </button>
        </div>
      )}

      {campaign && (
        <a href={`/flow/${campaign.trackingId}`} target="_blank" rel="noreferrer">
          <Button variant="outline" size="sm">
            <ExternalLink className="w-3.5 h-3.5" />
            Preview
          </Button>
        </a>
      )}
    </>
  );

  return (
    <div className="h-screen flex flex-col">
      <TemplateEditor
        initialData={pageData}
        pageType={String(pageType).toUpperCase()}
        otpStep={otpStep}
        onSave={handleSave}
        saving={saving}
        prebuiltTemplates={prebuilt}
        toolbarLeft={toolbarLeft}
        toolbarRight={toolbarRight}
      />
    </div>
  );
}
