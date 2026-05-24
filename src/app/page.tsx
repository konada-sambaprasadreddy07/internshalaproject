import React from 'react';

export default function HomePage() {
  return (
    <div className="container" style={{ maxWidth: '900px', padding: '3.5rem 1.5rem' }}>
      {/* Hero Section */}
      <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'rgba(99, 102, 241, 0.1)',
            border: '1px solid rgba(99, 102, 241, 0.2)',
            borderRadius: '9999px',
            padding: '0.4rem 1rem',
            marginBottom: '1.5rem',
            fontSize: '0.85rem',
            color: '#A5B4FC',
            fontWeight: 600,
          }}
        >
          <span>🎯</span> Full-Stack Developer Assignment
        </div>
        <h1 className="gradient-text" style={{ fontSize: '3rem', marginBottom: '1.25rem', lineHeight: 1.15 }}>
          Prowider Mini Lead Distribution System
        </h1>
        <p style={{ fontSize: '1.15rem', maxWidth: '700px', margin: '0 auto', color: '#9CA3AF' }}>
          An automated, real-time lead generation and distribution engine designed for database consistency, fair allocation, and high concurrency resilience.
        </p>
      </div>

      {/* Grid of Pages */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '1.5rem',
          marginBottom: '3.5rem',
        }}
      >
        <a href="/request-service" className="card" style={{ textDecoration: 'none' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📝</div>
          <h3 style={{ fontSize: '1.35rem', marginBottom: '0.5rem', color: '#FFFFFF' }}>Customer Form</h3>
          <p style={{ fontSize: '0.9rem' }}>
            Submit a service request as a customer. Enforces the database-level duplicate rule (same phone number cannot submit twice for the same service).
          </p>
        </a>

        <a href="/dashboard" className="card" style={{ textDecoration: 'none' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📊</div>
          <h3 style={{ fontSize: '1.35rem', marginBottom: '0.5rem', color: '#FFFFFF' }}>Provider Dashboard</h3>
          <p style={{ fontSize: '0.9rem' }}>
            Monitor quotas, lead counts, and assigned leads for all 8 providers in real-time. Automatically updates via Server-Sent Events (SSE).
          </p>
        </a>

        <a href="/test-tools" className="card" style={{ textDecoration: 'none' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>⚙️</div>
          <h3 style={{ fontSize: '1.35rem', marginBottom: '0.5rem', color: '#FFFFFF' }}>Testing Panel</h3>
          <p style={{ fontSize: '0.9rem' }}>
            Simulate payment gateway webhooks to reset quotas (idempotency check) and generate 10 leads concurrently (concurrency testing).
          </p>
        </a>
      </div>

      {/* Rules Explanatory Section */}
      <div className="card" style={{ background: 'rgba(17, 24, 39, 0.4)' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '0.75rem' }}>
          Business Rules & Allocation Logic
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
          <div>
            <h4 style={{ color: '#A5B4FC', marginBottom: '0.5rem', fontSize: '1rem' }}>1. Mandatory Assignments</h4>
            <p style={{ fontSize: '0.85rem' }}>
              • <strong>Service 1</strong> → Provider 1 must always receive.<br />
              • <strong>Service 2</strong> → Provider 5 must always receive.<br />
              • <strong>Service 3</strong> → Providers 1 & 4 must always receive.<br />
              (Subject to quota availability).
            </p>
          </div>
          <div>
            <h4 style={{ color: '#06B6D4', marginBottom: '0.5rem', fontSize: '1rem' }}>2. Fair Allocation Pools</h4>
            <p style={{ fontSize: '0.85rem' }}>
              Remaining slots up to 3 total allocations are filled fairly from service pools:<br />
              • <strong>Service 1</strong>: Providers 2, 3, 4<br />
              • <strong>Service 2</strong>: Providers 6, 7, 8<br />
              • <strong>Service 3</strong>: Providers 2, 3, 5, 6, 7, 8
            </p>
          </div>
          <div>
            <h4 style={{ color: '#F59E0B', marginBottom: '0.5rem', fontSize: '1rem' }}>3. Concurrency & Fairness</h4>
            <p style={{ fontSize: '0.85rem' }}>
              • Round-robin logic is sorted by <code>lastAssignedAt</code> ascending (oldest first).<br />
              • Quotas are strictly capped at 10.<br />
              • A Mutex locks critical code blocks during allocation, ensuring complete safety.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
