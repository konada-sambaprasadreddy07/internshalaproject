'use strict';
'use client';

import React, { useState } from 'react';

interface LogEntry {
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

export default function TestToolsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState<string | null>(null);

  // Helper to add logs to the on-screen console
  const addLog = (message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    const time = new Date().toLocaleTimeString([], { hour12: false });
    setLogs((prev) => [{ timestamp: time, message, type }, ...prev]);
  };

  const clearLogs = () => setLogs([]);

  // 1. Reset Provider Quota (simulate successful payment webhook)
  const handleResetQuota = async () => {
    setLoading('reset');
    const randomEventId = `evt_pay_${Math.random().toString(36).substring(2, 11)}_${Date.now()}`;
    addLog(`Initiating quota reset webhook. Generating event ID: ${randomEventId}`, 'info');

    try {
      const res = await fetch('/api/webhooks/reset-quota', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId: randomEventId }),
      });
      const data = await res.json();

      if (data.success) {
        addLog(`[Webhook Success] Status: ${data.status}. Message: ${data.message}`, 'success');
      } else {
        addLog(`[Webhook Failed] Error: ${data.error}`, 'error');
      }
    } catch (err: any) {
      addLog(`[Webhook Error] Failed to send request: ${err.message}`, 'error');
    } finally {
      setLoading(null);
    }
  };

  // 2. Call Webhook Multiple Times (test idempotency)
  const handleTestIdempotency = async () => {
    setLoading('idempotency');
    const duplicateEventId = `evt_pay_idem_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`;
    addLog(`Testing webhook idempotency. Re-using event ID: ${duplicateEventId}`, 'info');
    addLog(`Firing 3 consecutive POST requests with the same event ID...`, 'info');

    // Trigger 3 calls sequentially to read their statuses
    for (let i = 1; i <= 3; i++) {
      addLog(`Sending Request #${i}...`, 'info');
      try {
        const res = await fetch('/api/webhooks/reset-quota', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventId: duplicateEventId }),
        });
        const data = await res.json();
        
        if (data.success) {
          const logType = data.status === 'processed' ? 'success' : 'warning';
          addLog(`Request #${i} Response: success=${data.success}, status=${data.status}, msg="${data.message}"`, logType);
        } else {
          addLog(`Request #${i} Response: failed, error=${data.error}`, 'error');
        }
      } catch (err: any) {
        addLog(`Request #${i} Network Error: ${err.message}`, 'error');
      }
    }
    setLoading(null);
  };

  // 3. Generate 10 Leads Instantly (test concurrency)
  const handleTestConcurrency = async () => {
    setLoading('concurrency');
    addLog('Initiating concurrency test. Dispatching 10 lead creation jobs simultaneously...', 'info');

    try {
      const res = await fetch('/api/test/generate-leads', {
        method: 'POST',
      });
      const data = await res.json();

      if (data.success) {
        addLog(`[Concurrency Success] ${data.message}`, 'success');
        
        // Print each result
        if (data.results && Array.isArray(data.results)) {
          data.results.forEach((res: any, idx: number) => {
            if (res.success) {
              const providersStr = res.assignedProviders.map((p: any) => `P${p.providerId} (${p.quota}/10)`).join(', ');
              addLog(`Lead #${idx+1} (${res.name} -> ${res.service}): Allocated to ${providersStr}`, 'success');
            } else {
              addLog(`Lead #${idx+1} (${res.name}): Failed allocation: ${res.error}`, 'error');
            }
          });
        }
      } else {
        addLog(`[Concurrency Failed] Error: ${data.error}`, 'error');
      }
    } catch (err: any) {
      addLog(`[Concurrency Error] Request failed: ${err.message}`, 'error');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '950px' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 className="gradient-text" style={{ fontSize: '2.25rem', marginBottom: '0.5rem' }}>
          Webhook & Concurrency Testing Panel
        </h1>
        <p>Run simulated system scenarios to verify allocation rules, webhook idempotency, and concurrent request handling.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        {/* Test Card 1: Reset Quota Webhook */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem', color: 'var(--success)' }}>1. Quota Reset Webhook</h3>
            <p style={{ fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              Simulates a payment gateway confirmation (subscription payment success). Resets all providers' quotas to 10.
            </p>
          </div>
          <button
            className="btn btn-primary"
            onClick={handleResetQuota}
            disabled={loading !== null}
            style={{ width: '100%' }}
          >
            {loading === 'reset' ? 'Sending Webhook...' : 'Reset Quotas to 10'}
          </button>
        </div>

        {/* Test Card 2: Webhook Idempotency */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem', color: 'var(--warning)' }}>2. Webhook Idempotency</h3>
            <p style={{ fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              Fires the quota reset webhook 3 times with the exact same event ID. The first succeeds; the next 2 should be safely ignored.
            </p>
          </div>
          <button
            className="btn btn-secondary"
            onClick={handleTestIdempotency}
            disabled={loading !== null}
            style={{ width: '100%' }}
          >
            {loading === 'idempotency' ? 'Testing...' : 'Test Webhook Idempotency'}
          </button>
        </div>

        {/* Test Card 3: Concurrency */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem', color: 'var(--secondary)' }}>3. Concurrency Test</h3>
            <p style={{ fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              Dispatches 10 service request allocations simultaneously. Verifies Mutex locks and fair allocation under heavy concurrency.
            </p>
          </div>
          <button
            className="btn btn-primary"
            onClick={handleTestConcurrency}
            disabled={loading !== null}
            style={{ width: '100%', background: 'linear-gradient(135deg, var(--secondary) 0%, var(--accent) 100%)', boxShadow: '0 4px 14px rgba(236, 72, 153, 0.3)' }}
          >
            {loading === 'concurrency' ? 'Generating Leads...' : 'Generate 10 Leads'}
          </button>
        </div>
      </div>

      {/* Virtual Terminal Console */}
      <div className="card" style={{ padding: '1.5rem', background: '#070A13', border: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
          <h4 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontFamily: 'monospace', color: '#A5B4FC' }}>
            <span style={{ display: 'inline-block', width: '10px', height: '10px', backgroundColor: 'var(--secondary)', borderRadius: '50%' }}></span>
            SIMULATOR CONSOLE
          </h4>
          <button
            onClick={clearLogs}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'monospace' }}
            disabled={logs.length === 0}
          >
            [Clear Console]
          </button>
        </div>

        <div
          style={{
            height: '350px',
            overflowY: 'auto',
            background: 'rgba(0,0,0,0.3)',
            borderRadius: '8px',
            padding: '1rem',
            fontFamily: 'monospace',
            fontSize: '0.85rem',
            lineHeight: 1.5,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {logs.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', margin: 'auto', textAlign: 'center' }}>
              Console is idle. Trigger a test event to see diagnostic logs.
            </div>
          ) : (
            logs.map((log, index) => {
              let logColor = '#F3F4F6';
              if (log.type === 'success') logColor = '#34D399';
              if (log.type === 'warning') logColor = '#FBBF24';
              if (log.type === 'error') logColor = '#F87171';
              
              return (
                <div key={index} style={{ marginBottom: '0.4rem', borderBottom: '1px solid rgba(255,255,255,0.02)', paddingBottom: '0.2rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>[{log.timestamp}]</span>{' '}
                  <span style={{ color: logColor }}>{log.message}</span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
