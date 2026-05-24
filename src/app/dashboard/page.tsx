'use strict';
'use client';

import React, { useState, useEffect, useRef } from 'react';

interface Lead {
  _id: string;
  name: string;
  phoneNumber: string;
  city: string;
  description: string;
  service: string;
  createdAt: string;
}

interface Provider {
  _id: string;
  providerId: number;
  name: string;
  quota: number;
  leadsReceived: number;
  lastAssignedAt: string | null;
  leads: Lead[];
}

export default function DashboardPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'sse' | 'polling' | 'failed'>('connecting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // To track polling fallback
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  // Load data function for polling fallback
  async function fetchProvidersData() {
    try {
      const res = await fetch('/api/providers');
      const data = await res.json();
      if (data.success) {
        setProviders(data.providers);
        setErrorMsg(null);
      } else {
        setErrorMsg(data.error || 'Failed to fetch provider data');
      }
    } catch (err) {
      console.error('Error polling provider data:', err);
      setErrorMsg('Failed to connect to database. Retrying...');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // 1. Attempt Server-Sent Events (SSE) connection
    function connectSSE() {
      try {
        setConnectionStatus('connecting');
        const es = new EventSource('/api/providers/sse');
        eventSourceRef.current = es;

        es.onopen = () => {
          setConnectionStatus('sse');
          setLoading(false);
          setErrorMsg(null);
          console.log('SSE connection established');
        };

        es.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.success) {
              setProviders(data.providers);
            } else {
              console.error('SSE data error:', data.error);
            }
          } catch (parseErr) {
            console.error('Error parsing SSE data:', parseErr);
          }
        };

        es.onerror = (err) => {
          console.warn('SSE connection failed or closed. Falling back to polling.', err);
          es.close();
          eventSourceRef.current = null;
          startPollingFallback();
        };
      } catch (err) {
        console.error('Error initializing EventSource:', err);
        startPollingFallback();
      }
    }

    // 2. Fallback to Polling
    function startPollingFallback() {
      setConnectionStatus('polling');
      fetchProvidersData(); // Initial load
      
      // Poll every 3 seconds
      pollingIntervalRef.current = setInterval(() => {
        fetchProvidersData();
      }, 3000);
    }

    connectSSE();

    // Clean up connections on unmount
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  // Format Date
  const formatTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (e) {
      return dateStr;
    }
  };

  // Helper to determine quota badge styling
  const getQuotaBadgeStyle = (quota: number) => {
    if (quota === 0) return 'badge-danger';
    if (quota <= 3) return 'badge-warning';
    return 'badge-success';
  };

  return (
    <div className="container">
      {/* Header and Connection Status */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '2rem',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '1.5rem',
        }}
      >
        <div>
          <h1 className="gradient-text" style={{ fontSize: '2.25rem', marginBottom: '0.25rem' }}>
            Provider Dashboard
          </h1>
          <p>Real-time overview of service provider quotas, lead status, and assignments.</p>
        </div>

        {/* Live Indicator */}
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {connectionStatus === 'sse' && (
            <div className="live-indicator">
              <span className="pulse-dot"></span>
              <span>Live (SSE)</span>
            </div>
          )}
          {connectionStatus === 'polling' && (
            <div className="live-indicator" style={{ color: 'var(--warning)' }}>
              <span className="pulse-dot" style={{ backgroundColor: 'var(--warning)' }}></span>
              <span>Live (Polling)</span>
            </div>
          )}
          {connectionStatus === 'connecting' && (
            <div className="live-indicator" style={{ color: 'var(--text-muted)' }}>
              <span>Connecting real-time feed...</span>
            </div>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="alert alert-danger" style={{ marginBottom: '2rem' }}>
          <span>⚠️</span>
          <div>{errorMsg}</div>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '5rem 0' }}>
          <div style={{ fontSize: '1.5rem', color: 'var(--text-muted)' }}>Loading dashboard data...</div>
        </div>
      ) : (
        <div className="dashboard-grid">
          {providers.map((provider) => (
            <div key={provider.providerId} className="card provider-card">
              <div className="provider-header">
                <h3 className="provider-name">{provider.name}</h3>
                <span className={`badge ${getQuotaBadgeStyle(provider.quota)}`}>
                  {provider.quota === 0 ? 'Exhausted' : `${provider.quota} Left`}
                </span>
              </div>

              <div className="provider-stats">
                <div className="stat-box">
                  <div className="stat-label">Leads</div>
                  <div className="stat-value" style={{ color: 'var(--secondary)' }}>
                    {provider.leadsReceived}
                  </div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Quota</div>
                  <div className="stat-value" style={{ color: provider.quota === 0 ? 'var(--danger)' : '#FFFFFF' }}>
                    {provider.quota}/10
                  </div>
                </div>
              </div>

              <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#FFFFFF', marginBottom: '0.5rem' }}>
                Assigned Leads ({provider.leads.length})
              </div>

              <div className="leads-list-container">
                {provider.leads.length === 0 ? (
                  <div className="empty-leads">No leads assigned yet.</div>
                ) : (
                  provider.leads.map((lead) => (
                    <div key={lead._id} className="lead-item">
                      <div className="lead-header">
                        <span className="lead-client">{lead.name}</span>
                        <span className="lead-service-badge">{lead.service}</span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#9CA3AF', margin: '0.1rem 0' }}>
                        📞 {lead.phoneNumber} | 📍 {lead.city}
                      </div>
                      <div
                        style={{
                          fontSize: '0.78rem',
                          color: '#D1D5DB',
                          margin: '0.4rem 0',
                          lineHeight: 1.4,
                          background: 'rgba(255,255,255,0.015)',
                          padding: '0.35rem 0.5rem',
                          borderRadius: '4px',
                          borderLeft: '2px solid rgba(99, 102, 241, 0.4)',
                        }}
                      >
                        {lead.description}
                      </div>
                      <div className="lead-meta">
                        <span>🕒 {formatTime(lead.createdAt)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
