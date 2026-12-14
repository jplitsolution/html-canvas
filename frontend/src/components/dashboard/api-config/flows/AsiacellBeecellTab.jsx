import React from 'react';
import Button from '../../../ui/Button';
import Input from '../../../ui/Input';

export function AsiacellBeecellTab({ asiacellConfig, setAsiacellConfig }) {
  const setField = (key, value) => {
    setAsiacellConfig((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (url) => {
    setField('baseUrl', url);
  };

  const timeoutValue = Number(asiacellConfig.timeoutMs) || 20000;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-border bg-bg-subtle/60 px-4 py-3">
        <p className="text-sm font-semibold text-fg">
          Asiacell Iraq / Wellness360 (Beecell Java Gateway)
        </p>
        <p className="mt-1 text-xs leading-relaxed text-fg-muted">
          Configure the Java Spring Boot gateway base URL and external Beecell SID.
          Browser executes Anti-Fraud JS from <code>/api/v1/otp/js</code>, passes
          exact raw <code>antiFrauduniqId</code> (no trim) to <code>send-pin</code>,
          and confirms active status via <code>/subscribers/{'{msisdn}'}/info</code>.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => applyPreset('https://bilunipal.tickhighs.com/beecell-asiacell')}
          >
            Use Production Java URL
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => applyPreset('http://127.0.0.1:18830')}
          >
            Use Local Java (18830)
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              applyPreset(
                `${
                  typeof window !== 'undefined' && window.location.protocol === 'https:'
                    ? window.location.origin
                    : `http://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:${3000}`
                }/api/test/asiacell`,
              )
            }
          >
            Use Local Mock Simulator
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold text-fg">
            Java Gateway Base URL
          </label>
          <Input
            value={asiacellConfig.baseUrl || ''}
            onChange={(e) => setField('baseUrl', e.target.value)}
            placeholder="https://bilunipal.tickhighs.com/beecell-asiacell"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-fg">
            External Beecell Service ID (SID)
          </label>
          <Input
            value={asiacellConfig.serviceId || '13237'}
            onChange={(e) => setField('serviceId', e.target.value)}
            placeholder="13237"
          />
          <p className="mt-1 text-[11px] text-fg-muted">
            Use external SID (e.g. 13237), not internal DB <code>service_id=1</code>.
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-fg">
            HTTP Timeout (ms)
          </label>
          <Input
            type="number"
            min={15000}
            value={asiacellConfig.timeoutMs ?? 20000}
            onChange={(e) => setField('timeoutMs', Number(e.target.value))}
          />
          {timeoutValue < 15000 ? (
            <p className="mt-1 text-[11px] font-medium text-amber-600">
              Recommended &gt;= 15000ms (Java Beecell read-timeout is 15000ms).
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-fg-muted">
              Must be &gt;= 15000ms to avoid premature Axios timeouts.
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-fg">
            /info Poll Interval (ms)
          </label>
          <Input
            type="number"
            min={1000}
            value={asiacellConfig.pollIntervalMs ?? 2500}
            onChange={(e) => setField('pollIntervalMs', Number(e.target.value))}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-fg">
            /info Poll Timeout (ms)
          </label>
          <Input
            type="number"
            min={5000}
            value={asiacellConfig.pollTimeoutMs ?? 30000}
            onChange={(e) => setField('pollTimeoutMs', Number(e.target.value))}
          />
        </div>
      </div>
    </div>
  );
}
