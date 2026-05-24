'use strict';
'use client';

import React, { useState, useEffect } from 'react';

interface Service {
  _id: string;
  name: string;
  code: string;
}

interface AssignedProvider {
  providerId: number;
  name: string;
  quota: number;
}

export default function RequestServicePage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [assignedProviders, setAssignedProviders] = useState<AssignedProvider[]>([]);

  // Form State
  const [form, setForm] = useState({
    name: '',
    phoneNumber: '',
    city: '',
    serviceId: '',
    description: '',
  });

  // Fetch services for the dropdown on mount
  useEffect(() => {
    async function fetchServices() {
      try {
        const res = await fetch('/api/services');
        const data = await res.json();
        if (data.success) {
          setServices(data.services);
          // Set first service as default if available
          if (data.services.length > 0) {
            setForm((prev) => ({ ...prev, serviceId: data.services[0]._id }));
          }
        } else {
          console.error('Failed to load services:', data.error);
        }
      } catch (err) {
        console.error('Error fetching services:', err);
      } finally {
        setLoadingServices(false);
      }
    }

    fetchServices();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setAssignedProviders([]);

    // Simple client-side validation
    if (!form.name.trim() || !form.phoneNumber.trim() || !form.city.trim() || !form.serviceId || !form.description.trim()) {
      setStatusMessage({ type: 'error', text: 'All fields are required.' });
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (data.success) {
        setStatusMessage({
          type: 'success',
          text: `Thank you! Your service enquiry was received successfully.`,
        });
        setAssignedProviders(data.assignedProviders || []);
        // Reset form except serviceId
        setForm((prev) => ({
          name: '',
          phoneNumber: '',
          city: '',
          serviceId: prev.serviceId,
          description: '',
        }));
      } else {
        setStatusMessage({
          type: 'error',
          text: data.error || 'Failed to submit service request. Please try again.',
        });
      }
    } catch (err: any) {
      console.error('Error submitting form:', err);
      setStatusMessage({ type: 'error', text: 'A network error occurred. Please check your connection.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '650px' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 className="gradient-text" style={{ fontSize: '2.25rem', marginBottom: '0.5rem' }}>
          Request a Service
        </h1>
        <p>Submit your service enquiry and get matched with top local providers instantly.</p>
      </div>

      <div className="card">
        {statusMessage && (
          <div className={`alert ${statusMessage.type === 'success' ? 'alert-success' : 'alert-danger'}`}>
            <span style={{ fontSize: '1.25rem' }}>{statusMessage.type === 'success' ? '✅' : '❌'}</span>
            <div>{statusMessage.text}</div>
          </div>
        )}

        {assignedProviders.length > 0 && (
          <div
            style={{
              background: 'rgba(99, 102, 241, 0.1)',
              border: '1px solid rgba(99, 102, 241, 0.2)',
              borderRadius: '12px',
              padding: '1.25rem',
              marginBottom: '1.5rem',
            }}
          >
            <h4 style={{ color: '#A5B4FC', marginBottom: '0.75rem', fontSize: '0.95rem', fontWeight: 600 }}>
              ⚡ Lead Allocated In Real-Time To:
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
              {assignedProviders.map((prov) => (
                <div
                  key={prov.providerId}
                  style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '8px',
                    padding: '0.75rem',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>{prov.name}</div>
                  <div style={{ fontSize: '0.7rem', color: '#9CA3AF', marginTop: '0.25rem' }}>
                    Quota: {prov.quota}/10 left
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="name">
              Full Name
            </label>
            <input
              type="text"
              id="name"
              name="name"
              className="form-input"
              placeholder="e.g., John Doe"
              value={form.name}
              onChange={handleChange}
              disabled={submitting}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="phoneNumber">
              Phone Number
            </label>
            <input
              type="tel"
              id="phoneNumber"
              name="phoneNumber"
              className="form-input"
              placeholder="e.g., 9876543210"
              value={form.phoneNumber}
              onChange={handleChange}
              disabled={submitting}
              required
            />
            <small style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              Duplicate rule: Cannot submit multiple times for the same service with this number.
            </small>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="city">
              City
            </label>
            <input
              type="text"
              id="city"
              name="city"
              className="form-input"
              placeholder="e.g., Los Angeles"
              value={form.city}
              onChange={handleChange}
              disabled={submitting}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="serviceId">
              Service Type
            </label>
            {loadingServices ? (
              <select className="form-input" disabled>
                <option>Loading services...</option>
              </select>
            ) : (
              <select
                id="serviceId"
                name="serviceId"
                className="form-input"
                value={form.serviceId}
                onChange={handleChange}
                disabled={submitting}
                required
              >
                {services.map((service) => (
                  <option key={service._id} value={service._id}>
                    {service.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label className="form-label" htmlFor="description">
              Enquiry Description
            </label>
            <textarea
              id="description"
              name="description"
              className="form-input"
              placeholder="Describe the service requirements in detail..."
              value={form.description}
              onChange={handleChange}
              disabled={submitting}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Allocating Providers...' : 'Submit Enquiry'}
          </button>
        </form>
      </div>
    </div>
  );
}
