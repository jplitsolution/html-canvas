import React from 'react';
import Button from '../../../ui/Button';
import Input from '../../../ui/Input';
import {
  DEFAULT_SEND_PIN_BODY,
  DEFAULT_VERIFY_PIN_BODY,
} from './asiacellBeecellConfig';

const TEMPLATE_VARS = [
  '{{msisdn}}',
  '{{pin}}',
  '{{trackerRequestId}}',
  '{{antiFrauduniqId}}',
  '{{pinRequestId}}',
];

function MethodSelect({ value, onChange, ariaLabel }) {
  return (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 rounded-lg border border-border bg-bg-elevated px-2.5 text-xs font-semibold text-fg focus:outline-none focus:ring-2 focus:ring-accent/40"
    >
      <option value="GET">GET</option>
      <option value="POST">POST</option>
    </select>
  );
}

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
          Configure the Java Spring Boot gateway, HTTP methods, endpoint paths/URLs,
          JSON request bodies, and success matching rules.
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-3">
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
            HTTP Timeout (ms)
          </label>
          <Input
            type="number"
            min={15000}
            value={asiacellConfig.timeoutMs ?? 20000}
            onChange={(e) => setField('timeoutMs', Number(e.target.value))}
          />
          {timeoutValue < 15000 && (
            <p className="mt-1 text-[11px] text-amber-600">
              Recommended &gt;= 15000ms (Java Beecell read-timeout is 15000ms).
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

      {/* Template Variables */}
      <div className="rounded-lg border border-border/70 bg-bg-subtle/60 p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-fg mb-1.5">
          Available Template Variables
        </p>
        <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
          {TEMPLATE_VARS.map((v) => (
            <span
              key={v}
              className="rounded border border-accent/25 bg-accent/10 px-2 py-0.5 text-accent"
            >
              {v}
            </span>
          ))}
        </div>
      </div>

      {/* 1. Get Anti-Fraud JS */}
      <div className="rounded-xl border border-border bg-bg-elevated/40 p-3.5 space-y-2.5">
        <p className="text-xs font-semibold text-fg">1. Get Anti-Fraud JS API</p>
        <div className="flex gap-2">
          <MethodSelect
            ariaLabel="Get JS method"
            value={asiacellConfig.jsMethod || 'GET'}
            onChange={(v) => setField('jsMethod', v)}
          />
          <div className="flex-1">
            <Input
              value={asiacellConfig.jsPath ?? '/api/v1/otp/js'}
              onChange={(e) => setField('jsPath', e.target.value)}
              placeholder="/api/v1/otp/js"
            />
          </div>
        </div>
      </div>

      {/* 2. Send PIN */}
      <div className="rounded-xl border border-border bg-bg-elevated/40 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-fg">2. Send PIN API</p>
          <button
            type="button"
            onClick={() => setField('sendPinBody', DEFAULT_SEND_PIN_BODY)}
            className="text-[11px] text-accent hover:underline"
          >
            Reset body
          </button>
        </div>
        <div className="flex gap-2">
          <MethodSelect
            ariaLabel="Send PIN method"
            value={asiacellConfig.sendPinMethod || 'POST'}
            onChange={(v) => setField('sendPinMethod', v)}
          />
          <div className="flex-1">
            <Input
              value={asiacellConfig.sendPinPath ?? '/api/v1/otp/send-pin'}
              onChange={(e) => setField('sendPinPath', e.target.value)}
              placeholder="/api/v1/otp/send-pin"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-fg-muted">
            Send PIN Request Body (JSON)
          </label>
          <textarea
            rows={4}
            value={asiacellConfig.sendPinBody ?? DEFAULT_SEND_PIN_BODY}
            onChange={(e) => setField('sendPinBody', e.target.value)}
            className="w-full rounded-lg border border-border bg-bg-elevated px-3 py-2 font-mono text-xs text-fg focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
      </div>

      {/* 3. Verify PIN */}
      <div className="rounded-xl border border-border bg-bg-elevated/40 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-fg">3. Verify PIN API</p>
          <button
            type="button"
            onClick={() => setField('verifyPinBody', DEFAULT_VERIFY_PIN_BODY)}
            className="text-[11px] text-accent hover:underline"
          >
            Reset body
          </button>
        </div>
        <div className="flex gap-2">
          <MethodSelect
            ariaLabel="Verify PIN method"
            value={asiacellConfig.verifyPinMethod || 'POST'}
            onChange={(v) => setField('verifyPinMethod', v)}
          />
          <div className="flex-1">
            <Input
              value={asiacellConfig.verifyPinPath ?? '/api/v1/otp/verify-pin'}
              onChange={(e) => setField('verifyPinPath', e.target.value)}
              placeholder="/api/v1/otp/verify-pin"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-fg-muted">
            Verify PIN Request Body (JSON)
          </label>
          <textarea
            rows={4}
            value={asiacellConfig.verifyPinBody ?? DEFAULT_VERIFY_PIN_BODY}
            onChange={(e) => setField('verifyPinBody', e.target.value)}
            className="w-full rounded-lg border border-border bg-bg-elevated px-3 py-2 font-mono text-xs text-fg focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
      </div>

      {/* 4. Subscriber Info */}
      <div className="rounded-xl border border-border bg-bg-elevated/40 p-3.5 space-y-2.5">
        <p className="text-xs font-semibold text-fg">4. Subscriber Info API</p>
        <div className="flex gap-2">
          <MethodSelect
            ariaLabel="Subscriber Info method"
            value={asiacellConfig.infoMethod || 'GET'}
            onChange={(v) => setField('infoMethod', v)}
          />
          <div className="flex-1">
            <Input
              value={
                asiacellConfig.infoPath ??
                '/api/v1/subscribers/{msisdn}/info?serviceId=13237'
              }
              onChange={(e) => setField('infoPath', e.target.value)}
              placeholder="/api/v1/subscribers/{msisdn}/info?serviceId=13237"
            />
          </div>
        </div>
      </div>

      {/* Success Rule */}
      <div className="rounded-xl border border-border bg-bg-elevated/40 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-fg">Success rule</p>
          <span className="text-[11px] text-fg-muted">
            For Beecell: Key = <code>success</code>, Value = <code>true</code>
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-fg-muted">
              Key
            </label>
            <Input
              value={asiacellConfig.successKey ?? 'success'}
              onChange={(e) => setField('successKey', e.target.value)}
              placeholder="success"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-fg-muted">
              Value
            </label>
            <Input
              value={asiacellConfig.successValue ?? 'true'}
              onChange={(e) => setField('successValue', e.target.value)}
              placeholder="true"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
