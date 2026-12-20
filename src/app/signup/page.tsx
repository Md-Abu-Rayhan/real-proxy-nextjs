"use client";

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import Link from 'next/link';
import {
    Eye,
    EyeOff,
    Globe,
    ShieldCheck,
    Zap,
    Loader2,
    User,
    Mail,
    Lock,
    Tag,
    ArrowLeft,
    ArrowRight,
} from 'lucide-react';
import LoginHeader from '@/components/layout/LoginHeader';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { API_URL } from '@/lib/config';
import CountryPhoneInput from '@/components/ui/CountryPhoneInput';
import { DEFAULT_COUNTRY, WORLD_COUNTRIES, WorldCountry, validateAndFormatPhone } from '@/lib/countries';

const BLOCKED_EMAIL_DOMAINS = [
    'example.com', 'example.org', 'example.net', 'test.com', 'test.org',
    'mailinator.com', 'guerrillamail.com', '10minutemail.com', 'tempmail.com',
    'temp-mail.org', 'yopmail.com', 'yopmail.fr', 'yopmail.net', 'getnada.com',
    'trashmail.com', 'maildrop.cc', 'dispostable.com', 'fakeinbox.com', 'mohmal.com'
];

function validateEmail(rawEmail: string): { valid: boolean; error?: string } {
    const clean = rawEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
        return { valid: false, error: 'Please enter a valid email address.' };
    }
    const domain = clean.split('@')[1] || '';
    if (BLOCKED_EMAIL_DOMAINS.some((d) => domain === d || domain.endsWith('.' + d))) {
        return { valid: false, error: 'Temporary, test, or example email addresses are not allowed.' };
    }
    return { valid: true };
}

const RegisterPageContent = () => {
    const { t } = useLanguage();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [step, setStep] = useState<1 | 2>(1);
    const [otp, setOtp] = useState('');
    const [resendCooldown, setResendCooldown] = useState(0);
    const [honeypot, setHoneypot] = useState('');
    const [countries, setCountries] = useState<WorldCountry[]>(WORLD_COUNTRIES);
    const [selectedCountry, setSelectedCountry] = useState<WorldCountry>(DEFAULT_COUNTRY);
    const [formData, setFormData] = useState({
        fullName: '',
        phoneNumber: '',
        email: '',
        password: '',
        invitationCode: '',
        agree: false
    });

    useEffect(() => {
        if (resendCooldown <= 0) return;
        const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
        return () => clearTimeout(timer);
    }, [resendCooldown]);

    useEffect(() => {
        let active = true;
        axios
            .get<WorldCountry[]>(`${API_URL}/api/Auth/countries`)
            .then((res) => {
                if (active && Array.isArray(res.data) && res.data.length > 0) {
                    setCountries(res.data);
                }
            })
            .catch(() => {
                // Keep built-in WORLD_COUNTRIES list as fallback
            });
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        const token = localStorage.getItem('auth_token');
        if (token) {
            router.push('/dashboard');
            return;
        }

        const refCode = searchParams.get('ref');
        if (refCode) {
            setFormData(prev => ({
                ...prev,
                invitationCode: refCode
            }));
        }
    }, [searchParams, router]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const hasFullNameInput = formData.fullName.trim().length > 0;
    const fullNameError = hasFullNameInput && formData.fullName.trim().length < 2
        ? "Full Name must be at least 2 characters."
        : null;

    const phoneCheck = useMemo(
        () => validateAndFormatPhone(formData.phoneNumber, selectedCountry),
        [formData.phoneNumber, selectedCountry]
    );
    const hasPhoneInput = formData.phoneNumber.trim().length > 0;
    const phoneError = hasPhoneInput && !phoneCheck.valid
        ? (phoneCheck.error || "Please enter a valid phone number.")
        : null;
    const phoneValid = hasPhoneInput && phoneCheck.valid;

    const hasEmailInput = formData.email.trim().length > 0;
    const emailValidation = useMemo(
        () => (hasEmailInput ? validateEmail(formData.email) : { valid: true }),
        [formData.email, hasEmailInput]
    );
    const emailError = hasEmailInput && !emailValidation.valid ? emailValidation.error : null;

    const hasPasswordInput = formData.password.length > 0;
    const passwordError = hasPasswordInput && formData.password.length < 6
        ? "Password must be at least 6 characters long."
        : null;

    const extractApiError = (error: any, fallback: string) => {
        const data = error.response?.data;
        const firstValidationError =
            typeof data === 'object' && data?.errors
                ? Object.values(data.errors).flat().find((v) => typeof v === 'string')
                : null;
        return (
            (typeof data === 'object' && data?.message) ||
            (typeof firstValidationError === 'string' && firstValidationError) ||
            (typeof data === 'string' && data) ||
            fallback
        );
    };

    const validateStepOne = () => {
        const cleanFullName = formData.fullName.trim();
        if (cleanFullName.length < 2) {
            toast.error("Full Name is required (at least 2 characters).");
            return null;
        }

        if (!hasPhoneInput) {
            toast.error("Phone Number is required.");
            return null;
        }

        if (!phoneCheck.valid) {
            toast.error(phoneCheck.error || "Please enter a valid phone number.");
            return null;
        }

        const cleanEmail = formData.email.trim().toLowerCase();
        if (!cleanEmail || !formData.password) {
            toast.error("Please fill in all required fields.");
            return null;
        }

        const emailCheck = validateEmail(cleanEmail);
        if (!emailCheck.valid) {
            toast.error(emailCheck.error || "Please enter a valid email.");
            return null;
        }

        if (formData.password.length < 6 || formData.password.length > 128) {
            toast.error("Password must be between 6 and 128 characters.");
            return null;
        }

        if (!formData.agree) {
            toast.error("You must agree to the Terms and Privacy Policy.");
            return null;
        }

        return { cleanFullName, cleanEmail };
    };

    const sendSignupOtp = async (isResend = false) => {
        const valid = validateStepOne();
        if (!valid) return;

        if (isResend && resendCooldown > 0) return;

        setIsLoading(true);
        try {
            const response = await axios.post(`${API_URL}/api/Auth/register/send-otp`, {
                email: valid.cleanEmail,
                fullName: valid.cleanFullName,
                phoneNumber: phoneCheck.formatted,
                countryCode: selectedCountry.code,
                password: formData.password,
                invitationCode: formData.invitationCode.trim(),
                website: honeypot
            });

            if (response.status === 200) {
                toast.success(response.data?.message || "Verification code sent to your email!");
                setStep(2);
                setOtp('');
                setResendCooldown(60);
            }
        } catch (error: any) {
            console.error("Send signup OTP error:", error);
            toast.error(extractApiError(error, "Failed to send verification code. Please try again."));
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (step === 1) {
            await sendSignupOtp(false);
            return;
        }

        const valid = validateStepOne();
        if (!valid) {
            setStep(1);
            return;
        }

        const cleanOtp = otp.replace(/\D/g, '');
        if (!/^\d{6}$/.test(cleanOtp)) {
            toast.error("Please enter the 6-digit verification code sent to your email.");
            return;
        }

        setIsLoading(true);
        try {
            const response = await axios.post(`${API_URL}/api/Auth/register`, {
                email: valid.cleanEmail,
                fullName: valid.cleanFullName,
                phoneNumber: phoneCheck.formatted,
                countryCode: selectedCountry.code,
                password: formData.password,
                otp: cleanOtp,
                invitationCode: formData.invitationCode.trim(),
                website: honeypot
            });

            if (response.status === 200 || response.status === 201) {
                let authData = response.data;
                if (!authData?.token) {
                    try {
                        const loginRes = await axios.post(`${API_URL}/api/Auth/login`, {
                            email: valid.cleanEmail,
                            password: formData.password
                        });
                        authData = loginRes.data;
                    } catch (loginErr) {
                        console.error("Auto-login after signup failed:", loginErr);
                    }
                }

                if (authData?.token) {
                    localStorage.setItem('auth_token', authData.token);
                    localStorage.setItem('user_email', valid.cleanEmail);
                    if (authData.user) {
                        if (authData.user.id) localStorage.setItem('user_id', String(authData.user.id));
                        if (authData.user.fullName?.trim()) localStorage.setItem('user_name', authData.user.fullName.trim());
                        else localStorage.removeItem('user_name');
                        if (authData.user.phoneNumber?.trim()) localStorage.setItem('user_phone', authData.user.phoneNumber.trim());
                        else localStorage.removeItem('user_phone');
                    }
                    toast.success("Email verified! Redirecting to dashboard...");
                    router.push('/dashboard');
                } else {
                    toast.success("Email verified! Account created successfully.");
                    router.push('/login');
                }
            }
        } catch (error: any) {
            console.error("Registration error:", error);
            toast.error(extractApiError(error, "Registration failed. Please try again."));
        } finally {
            setIsLoading(false);
        }
    };

    const getFieldStateClass = (hasError: boolean, isValid: boolean) =>
        hasError ? 'is-error' : isValid ? 'is-valid' : '';

    return (
        <main className="signup-page">
            <LoginHeader />

            <section className="signup-section">
                <div className="container signup-shell">
                    {/* Left Brand Column (Desktop) */}
                    <aside className="signup-brand" aria-label="Real Proxy highlights">
                        <div className="brand-copy">
                            <h1>
                                {t.register.startJourney}{' '}
                                <span className="brand-accent">Real Proxy</span>
                            </h1>
                            <p className="brand-lead">{t.register.joinUsers}</p>

                            <ul className="brand-features">
                                <li>
                                    <span className="feature-icon" aria-hidden="true">
                                        <Zap size={18} strokeWidth={2} />
                                    </span>
                                    <span>{t.register.marketing1}</span>
                                </li>
                                <li>
                                    <span className="feature-icon" aria-hidden="true">
                                        <Globe size={18} strokeWidth={2} />
                                    </span>
                                    <span>{t.register.marketing2}</span>
                                </li>
                                <li>
                                    <span className="feature-icon" aria-hidden="true">
                                        <ShieldCheck size={18} strokeWidth={2} />
                                    </span>
                                    <span>{t.register.marketing3}</span>
                                </li>
                            </ul>
                        </div>

                        <div className="brand-proof">
                            <div className="proof-item">
                                <span className="proof-value">4.8/5</span>
                                <span className="proof-label">Trustpilot</span>
                            </div>
                            <span className="proof-divider" aria-hidden="true" />
                            <div className="proof-item">
                                <span className="proof-value">G2</span>
                                <span className="proof-label">Leader 2024</span>
                            </div>
                            <span className="proof-divider" aria-hidden="true" />
                            <div className="proof-item">
                                <span className="proof-value">195+</span>
                                <span className="proof-label">Locations</span>
                            </div>
                        </div>
                    </aside>

                    {/* Right Form Column */}
                    <div className="signup-form-wrap">
                        <div className="signup-card">
                            <div className="signup-card-head">
                                <h2>{step === 2 ? 'Verify Your Email' : t.register.title}</h2>
                                {step === 1 ? (
                                    <p className="signup-subtitle">
                                        Get started with Real Proxy in under a minute.
                                    </p>
                                ) : (
                                    <p className="signup-subtitle">
                                        We sent a 6-digit code to{' '}
                                        <span className="email-chip">{formData.email.trim().toLowerCase()}</span>
                                        . Expires in 5 minutes.
                                    </p>
                                )}

                                <div className="step-track" aria-label={`Step ${step} of 2`}>
                                    <span className={`step-bar ${step >= 1 ? 'active' : ''}`} />
                                    <span className={`step-bar ${step >= 2 ? 'active' : ''}`} />
                                </div>
                            </div>

                            <form onSubmit={handleSubmit} className="signup-form">
                                {/* Honeypot anti-bot field */}
                                <input
                                    type="text"
                                    name="website"
                                    value={honeypot}
                                    onChange={(e) => setHoneypot(e.target.value)}
                                    tabIndex={-1}
                                    autoComplete="off"
                                    aria-hidden="true"
                                    className="honeypot"
                                />

                                {step === 1 ? (
                                    <>
                                        <div className="field">
                                            <label htmlFor="fullName">
                                                Full Name <span className="req">*</span>
                                            </label>
                                            <div className="input-wrap">
                                                <User size={17} strokeWidth={1.8} className="input-icon" aria-hidden="true" />
                                                <input
                                                    id="fullName"
                                                    type="text"
                                                    name="fullName"
                                                    value={formData.fullName}
                                                    placeholder="Enter your full name"
                                                    autoComplete="name"
                                                    className={`field-input has-icon ${getFieldStateClass(!!fullNameError, hasFullNameInput && !fullNameError)}`}
                                                    onChange={handleChange}
                                                    required
                                                />
                                            </div>
                                            {fullNameError && <p className="field-error">{fullNameError}</p>}
                                        </div>

                                        <div className="field">
                                            <label>
                                                Phone Number <span className="req">*</span>
                                            </label>
                                            <CountryPhoneInput
                                                value={formData.phoneNumber}
                                                country={selectedCountry}
                                                countries={countries}
                                                onChange={(val) => setFormData((prev) => ({ ...prev, phoneNumber: val }))}
                                                onCountryChange={(c) => setSelectedCountry(c)}
                                                error={phoneError}
                                                isValid={phoneValid}
                                                required
                                            />
                                        </div>

                                        <div className="field">
                                            <label htmlFor="email">
                                                {t.register.email} <span className="req">*</span>
                                            </label>
                                            <div className="input-wrap">
                                                <Mail size={17} strokeWidth={1.8} className="input-icon" aria-hidden="true" />
                                                <input
                                                    id="email"
                                                    type="email"
                                                    name="email"
                                                    value={formData.email}
                                                    placeholder={t.register.emailPlaceholder}
                                                    autoComplete="email"
                                                    className={`field-input has-icon ${getFieldStateClass(!!emailError, hasEmailInput && emailValidation.valid)}`}
                                                    onChange={handleChange}
                                                    required
                                                />
                                            </div>
                                            {emailError && <p className="field-error">{emailError}</p>}
                                        </div>

                                        <div className="field">
                                            <label htmlFor="password">
                                                {t.register.password} <span className="req">*</span>
                                            </label>
                                            <div className="input-wrap">
                                                <Lock size={17} strokeWidth={1.8} className="input-icon" aria-hidden="true" />
                                                <input
                                                    id="password"
                                                    type={showPassword ? 'text' : 'password'}
                                                    name="password"
                                                    value={formData.password}
                                                    placeholder={t.register.passwordPlaceholder}
                                                    autoComplete="new-password"
                                                    className={`field-input has-icon has-toggle ${getFieldStateClass(!!passwordError, hasPasswordInput && !passwordError)}`}
                                                    onChange={handleChange}
                                                    required
                                                    maxLength={128}
                                                />
                                                <button
                                                    type="button"
                                                    className="eye-btn"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                                >
                                                    {showPassword ? <EyeOff size={18} strokeWidth={1.8} /> : <Eye size={18} strokeWidth={1.8} />}
                                                </button>
                                            </div>
                                            {passwordError && <p className="field-error">{passwordError}</p>}
                                        </div>

                                        <div className="field">
                                            <label htmlFor="invitationCode">
                                                {t.register.invitationCode}
                                            </label>
                                            <div className="input-wrap">
                                                <Tag size={17} strokeWidth={1.8} className="input-icon" aria-hidden="true" />
                                                <input
                                                    id="invitationCode"
                                                    type="text"
                                                    name="invitationCode"
                                                    value={formData.invitationCode}
                                                    placeholder={t.register.invitationCodePlaceholder}
                                                    className="field-input has-icon"
                                                    onChange={handleChange}
                                                />
                                            </div>
                                        </div>

                                        <label htmlFor="agree" className="agree-row">
                                            <input
                                                type="checkbox"
                                                name="agree"
                                                id="agree"
                                                checked={formData.agree}
                                                onChange={handleChange}
                                                className="agree-check"
                                            />
                                            <span className="agree-text">
                                                {t.register.agreeText}{' '}
                                                <a href="#" className="inline-link">{t.register.terms}</a>{' '}
                                                {t.common.and}{' '}
                                                <a href="#" className="inline-link">{t.register.privacy}</a>.
                                            </span>
                                        </label>
                                    </>
                                ) : (
                                    <div className="field">
                                        <label htmlFor="otp" className="otp-label">
                                            Verification Code (OTP) <span className="req">*</span>
                                        </label>
                                        <input
                                            id="otp"
                                            type="text"
                                            name="otp"
                                            inputMode="numeric"
                                            autoComplete="one-time-code"
                                            maxLength={6}
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                            placeholder="000000"
                                            className={`otp-input ${otp.length === 6 ? 'is-valid' : ''}`}
                                            required
                                        />
                                        <div className="otp-actions">
                                            <button
                                                type="button"
                                                className="otp-back-btn"
                                                onClick={() => { setStep(1); setOtp(''); }}
                                            >
                                                <ArrowLeft size={14} strokeWidth={2} />
                                                Edit details
                                            </button>
                                            <button
                                                type="button"
                                                className="otp-resend-btn"
                                                disabled={isLoading || resendCooldown > 0}
                                                onClick={() => sendSignupOtp(true)}
                                            >
                                                {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend code'}
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="submit-btn"
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="animate-spin" size={18} />
                                            <span>{step === 1 ? 'Sending code...' : 'Verifying...'}</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>{step === 1 ? 'Send Verification Code' : 'Verify & Create Account'}</span>
                                            <ArrowRight size={17} strokeWidth={2.2} />
                                        </>
                                    )}
                                </button>

                                <p className="login-switch">
                                    {t.register.alreadyAccount}{' '}
                                    <Link href="/login" style={{ color: '#0077E6', fontWeight: 600, textUnderlineOffset: '3px' }}>
                                        {t.nav.login}
                                    </Link>
                                </p>
                            </form>
                        </div>
                    </div>
                </div>
            </section>

            <style jsx>{`
                .signup-page {
                    min-height: 100vh;
                    background: linear-gradient(180deg, #F6F9FD 0%, #EEF4FB 100%);
                    color: #0F274A;
                }

                .signup-page ::selection {
                    background: rgba(0, 134, 255, 0.18);
                    color: #0B1E38;
                }

                .signup-section {
                    padding: 40px 0 96px;
                }

                .signup-shell {
                    display: grid;
                    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
                    align-items: center;
                    gap: 64px;
                    max-width: 1200px;
                    min-height: calc(100vh - 210px);
                }

                .signup-brand {
                    display: flex;
                    flex-direction: column;
                    gap: 36px;
                    padding-right: 16px;
                }

                .brand-copy {
                    display: flex;
                    flex-direction: column;
                    gap: 18px;
                }

                .brand-copy h1 {
                    font-size: clamp(34px, 3.2vw, 46px);
                    line-height: 1.15;
                    font-weight: 700;
                    letter-spacing: -0.025em;
                    color: #0F274A;
                    margin: 0;
                }

                .brand-accent {
                    color: #0086FF;
                }

                .brand-lead {
                    font-size: 16px;
                    line-height: 1.65;
                    color: #4A5E7A;
                    margin: 0;
                    max-width: 46ch;
                }

                .brand-features {
                    list-style: none;
                    padding: 0;
                    margin: 10px 0 0;
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                }

                .brand-features li {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    font-size: 15px;
                    font-weight: 500;
                    color: #163561;
                }

                .feature-icon {
                    width: 40px;
                    height: 40px;
                    border-radius: 12px;
                    background: #FFFFFF;
                    border: 1px solid #D9E5F4;
                    color: #0086FF;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    box-shadow: 0 4px 12px rgba(15, 39, 74, 0.05);
                }

                .brand-proof {
                    display: flex;
                    align-items: center;
                    gap: 26px;
                    padding-top: 24px;
                    border-top: 1px solid #D7E2F0;
                    max-width: 420px;
                }

                .proof-item {
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                }

                .proof-value {
                    font-size: 21px;
                    font-weight: 700;
                    color: #0F274A;
                    font-variant-numeric: tabular-nums;
                    line-height: 1.2;
                }

                .proof-label {
                    font-size: 12px;
                    color: #64748B;
                }

                .proof-divider {
                    width: 1px;
                    height: 30px;
                    background: #CBD5E1;
                }

                .signup-form-wrap {
                    display: flex;
                    align-items: center;
                    justify-content: flex-end;
                }

                .signup-card {
                    width: 100%;
                    max-width: 460px;
                    background: #FFFFFF;
                    border: 1px solid #E2E8F0;
                    border-radius: 20px;
                    padding: 36px 36px 32px;
                    box-shadow: 0 18px 40px -24px rgba(15, 39, 74, 0.18), 0 2px 6px rgba(15, 39, 74, 0.04);
                }

                .signup-card-head {
                    text-align: center;
                    margin-bottom: 24px;
                }

                .signup-card-head h2 {
                    font-size: 26px;
                    font-weight: 700;
                    letter-spacing: -0.025em;
                    color: #0F274A;
                    margin: 0 0 6px;
                    line-height: 1.25;
                }

                .signup-subtitle {
                    font-size: 14px;
                    line-height: 1.5;
                    color: #526581;
                    margin: 0;
                }

                .email-chip {
                    font-weight: 600;
                    color: #0F274A;
                    word-break: break-all;
                }

                .step-track {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 6px;
                    max-width: 96px;
                    margin: 16px auto 0;
                }

                .step-bar {
                    height: 4px;
                    border-radius: 999px;
                    background: #E2E8F0;
                    transition: background-color 0.25s ease;
                }

                .step-bar.active {
                    background: #0086FF;
                }

                .signup-form {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }

                .honeypot {
                    position: absolute;
                    left: -9999px;
                    opacity: 0;
                    pointer-events: none;
                    height: 0;
                    width: 0;
                }

                .field {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }

                .field label {
                    font-size: 13px;
                    font-weight: 600;
                    color: #1E3A5F;
                    line-height: 1.3;
                }

                .req {
                    color: #EF4444;
                }

                .input-wrap {
                    position: relative;
                    display: flex;
                    align-items: center;
                }

                .input-wrap :global(.input-icon) {
                    position: absolute;
                    left: 14px;
                    color: #8294AD;
                    pointer-events: none;
                    flex-shrink: 0;
                }

                .field-input {
                    width: 100%;
                    height: 46px;
                    padding: 0 14px;
                    border-radius: 10px;
                    border: 1px solid #CBD5E1;
                    background-color: #FFFFFF;
                    font-size: 15px;
                    color: #0F274A;
                    caret-color: #0086FF;
                    outline: none;
                    transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
                }

                .field-input.has-icon {
                    padding-left: 42px;
                }

                .field-input.has-toggle {
                    padding-right: 46px;
                }

                .field-input::placeholder {
                    color: #8A9BB2;
                }

                .field-input:hover {
                    border-color: #94A3B8;
                }

                .field-input:focus {
                    border-color: #0086FF;
                    box-shadow: 0 0 0 3px rgba(0, 134, 255, 0.14);
                }

                .field-input.is-valid {
                    border-color: #10B981;
                }

                .field-input.is-valid:focus {
                    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.14);
                }

                .field-input.is-error {
                    border-color: #EF4444;
                }

                .field-input.is-error:focus {
                    box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.14);
                }

                .eye-btn {
                    position: absolute;
                    right: 8px;
                    top: 50%;
                    transform: translateY(-50%);
                    width: 34px;
                    height: 34px;
                    border-radius: 8px;
                    border: none;
                    background: transparent;
                    color: #64748B;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    transition: color 0.15s ease, background-color 0.15s ease;
                }

                .eye-btn:hover {
                    color: #0F274A;
                    background-color: #F1F5F9;
                }

                .eye-btn:focus-visible {
                    outline: 2px solid #0086FF;
                    outline-offset: 1px;
                }

                .field-error {
                    margin: 0;
                    font-size: 12px;
                    color: #DC2626;
                    line-height: 1.4;
                }

                .agree-row {
                    display: flex;
                    align-items: flex-start;
                    gap: 10px;
                    margin-top: 2px;
                    cursor: pointer;
                }

                .agree-check {
                    width: 17px;
                    height: 17px;
                    margin-top: 2px;
                    flex-shrink: 0;
                    accent-color: #0086FF;
                    cursor: pointer;
                }

                .agree-text {
                    font-size: 13px;
                    line-height: 1.48;
                    color: #526581;
                }

                .inline-link {
                    color: #0077E6;
                    font-weight: 500;
                    text-underline-offset: 3px;
                }

                .inline-link:hover {
                    text-decoration: underline;
                }

                .otp-label {
                    text-align: center;
                }

                .otp-input {
                    width: 100%;
                    height: 58px;
                    padding: 0 16px;
                    border-radius: 12px;
                    border: 1px solid #CBD5E1;
                    background: #F8FAFC;
                    font-size: 24px;
                    font-weight: 700;
                    letter-spacing: 10px;
                    text-indent: 10px;
                    text-align: center;
                    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
                    font-variant-numeric: tabular-nums;
                    color: #0F274A;
                    caret-color: #0086FF;
                    outline: none;
                    transition: border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
                }

                .otp-input:focus {
                    background: #FFFFFF;
                    border-color: #0086FF;
                    box-shadow: 0 0 0 3px rgba(0, 134, 255, 0.14);
                }

                .otp-input.is-valid {
                    border-color: #10B981;
                    background: #FFFFFF;
                }

                .otp-actions {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 8px;
                    margin-top: 6px;
                }

                .otp-back-btn,
                .otp-resend-btn {
                    background: none;
                    border: none;
                    padding: 4px 0;
                    font-size: 13px;
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    cursor: pointer;
                }

                .otp-back-btn {
                    color: #526581;
                    font-weight: 500;
                }

                .otp-back-btn:hover {
                    color: #0F274A;
                }

                .otp-resend-btn {
                    color: #0077E6;
                    font-weight: 600;
                }

                .otp-resend-btn:disabled {
                    color: #94A3B8;
                    cursor: not-allowed;
                }

                .submit-btn {
                    width: 100%;
                    height: 48px;
                    margin-top: 6px;
                    border-radius: 10px;
                    border: none;
                    background: #0086FF;
                    color: #FFFFFF;
                    font-size: 15px;
                    font-weight: 600;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    box-shadow: 0 8px 20px -8px rgba(0, 134, 255, 0.65);
                    cursor: pointer;
                    transition: background-color 0.18s ease, transform 0.12s ease, box-shadow 0.18s ease, opacity 0.18s ease;
                }

                .submit-btn:hover:not(:disabled) {
                    background: #0073DC;
                    box-shadow: 0 10px 24px -8px rgba(0, 115, 220, 0.72);
                }

                .submit-btn:active:not(:disabled) {
                    transform: scale(0.99);
                }

                .submit-btn:focus-visible {
                    outline: 2px solid #0F274A;
                    outline-offset: 2px;
                }

                .submit-btn:disabled {
                    opacity: 0.7;
                    cursor: not-allowed;
                }

                .login-switch {
                    text-align: center;
                    font-size: 14px;
                    color: #526581;
                    margin: 6px 0 0;
                }

                .animate-spin {
                    animation: spin 1s linear infinite;
                }

                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }

                :global(input:-webkit-autofill),
                :global(input:-webkit-autofill:hover),
                :global(input:-webkit-autofill:focus) {
                    -webkit-box-shadow: 0 0 0 1000px #FFFFFF inset !important;
                    -webkit-text-fill-color: #0F274A !important;
                    transition: background-color 5000s ease-in-out 0s;
                }

                @media (max-width: 1024px) {
                    .signup-section {
                        padding: 24px 0 96px;
                    }

                    .signup-shell {
                        grid-template-columns: minmax(0, 1fr);
                        gap: 0;
                        min-height: auto;
                    }

                    .signup-brand {
                        display: none;
                    }

                    .signup-form-wrap {
                        justify-content: center;
                    }

                    .signup-card {
                        max-width: 480px;
                    }
                }

                @media (max-width: 600px) {
                    .signup-section {
                        padding: 14px 0 92px;
                    }

                    .signup-shell {
                        padding: 0 12px !important;
                    }

                    .signup-card {
                        padding: 24px 18px 22px;
                        border-radius: 16px;
                        box-shadow: 0 10px 28px -18px rgba(15, 39, 74, 0.2);
                    }

                    .signup-card-head {
                        margin-bottom: 18px;
                    }

                    .signup-card-head h2 {
                        font-size: 22px;
                    }

                    .signup-subtitle {
                        font-size: 13px;
                    }

                    .signup-form {
                        gap: 13px;
                    }

                    .signup-card :global(input:not([type="checkbox"])) {
                        font-size: 16px !important;
                    }

                    .field-input {
                        height: 44px;
                    }

                    .otp-input {
                        height: 52px;
                        font-size: 21px;
                        letter-spacing: 7px;
                        text-indent: 7px;
                    }
                }

                @media (max-width: 380px) {
                    .signup-shell {
                        padding: 0 8px !important;
                    }

                    .signup-card {
                        padding: 20px 14px 18px;
                    }
                }
            `}</style>
        </main>
    );
};

const RegisterPage = () => {
    return (
        <Suspense
            fallback={
                <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#EDF3FA' }}>
                    <Loader2 className="animate-spin" size={40} color="#0086FF" />
                </div>
            }
        >
            <RegisterPageContent />
        </Suspense>
    );
};

export default RegisterPage;
