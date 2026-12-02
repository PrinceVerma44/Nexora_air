import React, { useState } from 'react';
import { AlertCircle, Check, Copy, Info, Loader2, Send } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { API_BASE_URL, submitContactInquiry } from '../services/api';
import './ContactSection.css';

const INITIAL_FORM = {
  name: '',
  email: '',
  organisation: '',
  message: '',
  website: '', // honeypot field
};

export default function ContactSection() {
  const [ref, isVisible] = useScrollReveal();
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      next.name = 'Please enter your name (at least 2 characters).';
    }
    if (!form.email.trim()) {
      next.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!form.message.trim() || form.message.trim().length < 10) {
      next.message = 'Please enter a message (at least 10 characters).';
    }
    return next;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (submitError) setSubmitError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      organisation: form.organisation.trim() || null,
      message: form.message.trim(),
      website: form.website,
    };

    try {
      const response = await submitContactInquiry(payload);
      setSubmissionResult({
        savedToBackend: true,
        id: response.id,
        status: response.status,
        notice: response.email_notice,
        name: payload.name,
        email: payload.email,
        organisation: payload.organisation || 'Not specified',
        message: payload.message,
        createdAt: response.created_at,
      });
      setCopied(false);
    } catch (err) {
      if (err.isNetworkError) {
        // Running without backend server: honestly prepare locally without pretending it was saved
        setSubmissionResult({
          savedToBackend: false,
          id: null,
          status: 'offline_preview',
          notice: `Backend server (${API_BASE_URL}) is currently offline, so this inquiry was prepared locally and NOT saved to the database. You can copy it below or start the backend and retry.`,
          name: payload.name,
          email: payload.email,
          organisation: payload.organisation || 'Not specified',
          message: payload.message,
          createdAt: new Date().toISOString(),
        });
        setCopied(false);
      } else {
        setSubmitError(err.message || 'Unable to submit your inquiry. Please check your entries.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyPayload = async () => {
    const source = submissionResult || {
      name: form.name.trim(),
      email: form.email.trim(),
      organisation: form.organisation.trim() || 'Not specified',
      message: form.message.trim(),
    };
    const text = [
      'NEXORA Inquiry',
      `Name: ${source.name}`,
      `Email: ${source.email}`,
      `Organisation: ${source.organisation}`,
      `Message: ${source.message}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setErrors({});
    setSubmitError(null);
    setSubmissionResult(null);
    setCopied(false);
  };

  return (
    <section id="contact" className="section section--alt">
      <div className="container">
        <div ref={ref} className={`reveal ${isVisible ? 'is-visible' : ''}`}>
          <div className="contact-layout">
            <div className="contact-info">
              <div className="eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                <span>Connect</span>
              </div>
              <h2 className="section-title">Let&apos;s Build a Better Future.</h2>
              <p className="section-subtitle">
                Interested in environmental AI, roadside air-quality datasets, or early-stage
                research collaboration? Submit an inquiry using the form.
              </p>

              <div className="contact-notice" role="note">
                <Info size={18} className="contact-notice__icon" aria-hidden="true" />
                <div>
                  <strong>Backend Storage &amp; Notification Notice</strong>
                  <p>
                    Valid submissions are saved to the NEXORA backend database for review.
                    Automated outbound email notifications are not configured unless an email
                    provider is connected.
                  </p>
                </div>
              </div>
            </div>

            <div className="card contact-card">
              {!submissionResult ? (
                <form className="contact-form" onSubmit={handleSubmit} noValidate>
                  {/* Honeypot field hidden from human users */}
                  <div className="contact-honeypot" aria-hidden="true">
                    <label htmlFor="contact-website">Website</label>
                    <input
                      id="contact-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.website}
                      onChange={handleChange}
                    />
                  </div>

                  {submitError && (
                    <div className="contact-api-error" role="alert">
                      <AlertCircle size={17} aria-hidden="true" />
                      <div>
                        <strong>Submission Failed</strong>
                        <p>{submitError}</p>
                      </div>
                    </div>
                  )}

                  <div className="form-row">
                    <div className="form-field">
                      <label htmlFor="contact-name">
                        Name <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        placeholder="Your full name"
                        value={form.name}
                        onChange={handleChange}
                        disabled={submitting}
                        aria-invalid={Boolean(errors.name)}
                      />
                      {errors.name && (
                        <span className="form-error" role="alert">
                          <AlertCircle size={13} aria-hidden="true" /> {errors.name}
                        </span>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="contact-email">
                        Email <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={handleChange}
                        disabled={submitting}
                        aria-invalid={Boolean(errors.email)}
                      />
                      {errors.email && (
                        <span className="form-error" role="alert">
                          <AlertCircle size={13} aria-hidden="true" /> {errors.email}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="contact-org">Organisation (Optional)</label>
                    <input
                      id="contact-org"
                      name="organisation"
                      type="text"
                      placeholder="University, research group, or organisation"
                      value={form.organisation}
                      onChange={handleChange}
                      disabled={submitting}
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="contact-message">
                      Message <span aria-hidden="true">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      placeholder="Share your question, dataset interest, or collaboration idea..."
                      value={form.message}
                      onChange={handleChange}
                      disabled={submitting}
                      aria-invalid={Boolean(errors.message)}
                    />
                    {errors.message && (
                      <span className="form-error" role="alert">
                        <AlertCircle size={13} aria-hidden="true" /> {errors.message}
                      </span>
                    )}
                  </div>

                  <div className="contact-form__actions">
                    <button type="submit" className="btn btn--primary" disabled={submitting}>
                      {submitting ? (
                        <>
                          <Loader2 size={17} className="spin" aria-hidden="true" />
                          <span>Submitting Inquiry...</span>
                        </>
                      ) : (
                        <>
                          <Send size={17} aria-hidden="true" />
                          <span>Send Inquiry</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="contact-confirmation" role="status" aria-live="polite">
                  <span
                    className={`badge ${
                      submissionResult.savedToBackend ? 'badge--teal' : 'badge--violet'
                    }`}
                  >
                    {submissionResult.savedToBackend
                      ? `Saved · Submission #${submissionResult.id}`
                      : 'Offline Local Preview · Not Saved to Server'}
                  </span>
                  <h3>
                    {submissionResult.savedToBackend
                      ? 'Inquiry Recorded'
                      : 'Inquiry Prepared Locally'}
                  </h3>
                  <p className="contact-confirmation__desc">{submissionResult.notice}</p>

                  <div className="contact-payload">
                    <div>
                      <span>Name</span>
                      <strong>{submissionResult.name}</strong>
                    </div>
                    <div>
                      <span>Email</span>
                      <strong>{submissionResult.email}</strong>
                    </div>
                    <div>
                      <span>Organisation</span>
                      <strong>{submissionResult.organisation}</strong>
                    </div>
                    <div>
                      <span>Message</span>
                      <p>{submissionResult.message}</p>
                    </div>
                  </div>

                  <div className="contact-confirmation__actions">
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={handleCopyPayload}
                    >
                      {copied ? <Check size={15} /> : <Copy size={15} />}
                      <span>{copied ? 'Copied to Clipboard' : 'Copy Inquiry Copy'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={handleReset}
                    >
                      Submit Another Inquiry
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
