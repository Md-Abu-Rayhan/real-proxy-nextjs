"use client";

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, Globe, CheckCircle2, Loader2 } from 'lucide-react';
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
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
        confirmPassword: '',
        invitationCode: '',
        agree: false
    });

    useEffect(() => {
        if (resendCooldown <= 0) return;
        const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
        return () => clearTimeout(timer);
    }, [resendCooldown]);

    // Sync world countries from backend API if available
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

    // Redirect if already logged in and capture ref from URL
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
    const fullNameError = hasFullNameInput && formData.fullName.trim().length < 2 ? "Full Name must be at least 2 characters." : null;

    const phoneCheck = useMemo(
        () => validateAndFormatPhone(formData.phoneNumber, selectedCountry),
        [formData.phoneNumber, selectedCountry]
    );
    const hasPhoneInput = formData.phoneNumber.trim().length > 0;
    const phoneError = hasPhoneInput && !phoneCheck.valid ? (phoneCheck.error || "Please enter a valid phone number.") : null;
    const phoneValid = hasPhoneInput && phoneCheck.valid;

    const hasEmailInput = formData.email.trim().length > 0;
    const emailValidation = useMemo(
        () => (hasEmailInput ? validateEmail(formData.email) : { valid: true }),
        [formData.email, hasEmailInput]
    );
    const emailError = hasEmailInput && !emailValidation.valid ? emailValidation.error : null;

    const hasPasswordInput = formData.password.length > 0;
    const passwordError = hasPasswordInput && formData.password.length < 6 ? "Password must be at least 6 characters long." : null;

    const hasConfirmInput = formData.confirmPassword.length > 0;
    const confirmPasswordError = hasConfirmInput && formData.confirmPassword !== formData.password ? "Passwords do not match." : null;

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

        if (formData.password !== formData.confirmPassword) {
            toast.error("Passwords do not match!");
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

    return (
        <main style={{ backgroundColor: '#F8FAFC', minHeight: '100vh' }}>
            <LoginHeader />

            <section className="register-section">
                <div className="container register-container" style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '60px', alignItems: 'center', maxWidth: '1400px', minHeight: 'calc(100vh - 80px)' }}>

                    {/* Left Column: Marketing */}
                    <div className="register-marketing" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                        <div>
                            <h1 style={{ fontSize: '42px', color: '#163561', marginBottom: '12px', lineHeight: '1.2' }}>
                                {t.register.startJourney} <br />
                                <span style={{ color: '#0086FF' }}>Real Proxy</span>
                            </h1>
                            <p style={{ fontSize: '18px', color: '#666', lineHeight: '1.6' }}>
                                {t.register.joinUsers}
                            </p>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                <div style={{ backgroundColor: 'rgba(0, 134, 255, 0.1)', padding: '12px', borderRadius: '12px' }}>
                                    <CheckCircle2 color="#0086FF" size={24} />
                                </div>
                                <span style={{ fontWeight: '500', color: '#163561' }}>{t.register.marketing1}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                <div style={{ backgroundColor: 'rgba(0, 134, 255, 0.1)', padding: '12px', borderRadius: '12px' }}>
                                    <Globe color="#0086FF" size={24} />
                                </div>
                                <span style={{ fontWeight: '500', color: '#163561' }}>{t.register.marketing2}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                <div style={{ backgroundColor: 'rgba(0, 134, 255, 0.1)', padding: '12px', borderRadius: '12px' }}>
                                    <CheckCircle2 color="#0086FF" size={24} />
                                </div>
                                <span style={{ fontWeight: '500', color: '#163561' }}>{t.register.marketing3}</span>
                            </div>
                        </div>

                        {/* Social Proof */}
                        <div style={{ display: 'flex', gap: '30px', marginTop: '20px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontWeight: '800', fontSize: '24px', color: '#163561' }}>4.8/5</span>
                                <span style={{ fontSize: '12px', color: '#8898AA' }}>Trustpilot</span>
                            </div>
                            <div style={{ width: '1px', backgroundColor: '#E2E8F0' }} />
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontWeight: '800', fontSize: '24px', color: '#163561' }}>G2</span>
                                <span style={{ fontSize: '12px', color: '#8898AA' }}>Leader 2024</span>
                            </div>
                        </div>
                    </div>

                    <div className="register-card" style={{
                        backgroundColor: 'white',
                        padding: '32px 40px',
                        borderRadius: '24px',
                        boxShadow: '0 20px 40px rgba(0,0,0,0.05)',
                        border: '1px solid #F1F5F9',
                        width: '100%',
                        maxWidth: '540px',
                        margin: '20px 0'
                    }}>
                        <h2 style={{ fontSize: '24px', color: '#163561', marginBottom: step === 2 ? '8px' : '24px' }}>
                            {step === 2 ? 'Verify Your Email' : t.register.title}
                        </h2>
                        {step === 2 && (
                            <p style={{ fontSize: '14px', color: '#64748B', marginBottom: '20px', lineHeight: 1.5 }}>
                                We sent a 6-digit verification code to <strong style={{ color: '#163561' }}>{formData.email.trim().toLowerCase()}</strong>. The code expires in 5 minutes.
                            </p>
                        )}

                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            {/* Honeypot anti-bot field */}
                            <input
                                type="text"
                                name="website"
                                value={honeypot}
                                onChange={(e) => setHoneypot(e.target.value)}
                                tabIndex={-1}
                                autoComplete="off"
                                aria-hidden="true"
                                style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none', height: 0, width: 0 }}
                            />

                            {step === 1 ? (
                                <>
                            <div className="form-group">
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500', color: '#163561' }}>
                                    Full Name <span style={{ color: '#EF4444' }}>*</span>
                                </label>
                                <input
                                    type="text"
                                    name="fullName"
                                    value={formData.fullName}
                                    placeholder="Enter your full name"
                                    style={{
                                        width: '100%',
                                        padding: '12px 16px',
                                        borderRadius: '10px',
                                        border: `1px solid ${fullNameError ? '#EF4444' : hasFullNameInput && !fullNameError ? '#10B981' : '#E2E8F0'}`,
                                        backgroundColor: '#F8FAFC',
                                        fontSize: '15px',
                                        outline: 'none'
                                    }}
                                    onChange={handleChange}
                                    required
                                />
                                {fullNameError && (
                                    <p style={{ marginTop: '6px', fontSize: '12px', color: '#EF4444' }}>{fullNameError}</p>
                                )}
                            </div>

                            <div className="form-group">
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500', color: '#163561' }}>
                                    Phone Number <span style={{ color: '#EF4444' }}>*</span>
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

                            <div className="form-group">
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500', color: '#163561' }}>
                                    {t.register.email} <span style={{ color: '#EF4444' }}>*</span>
                                </label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    placeholder={t.register.emailPlaceholder}
                                    style={{
                                        width: '100%',
                                        padding: '12px 16px',
                                        borderRadius: '10px',
                                        border: `1px solid ${emailError ? '#EF4444' : hasEmailInput && emailValidation.valid ? '#10B981' : '#E2E8F0'}`,
                                        backgroundColor: '#F8FAFC',
                                        fontSize: '15px',
                                        outline: 'none'
                                    }}
                                    onChange={handleChange}
                                    required
                                />
                                {emailError && (
                                    <p style={{ marginTop: '6px', fontSize: '12px', color: '#EF4444' }}>{emailError}</p>
                                )}
                            </div>

                            <div className="form-group">
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500', color: '#163561' }}>
                                    {t.register.password} <span style={{ color: '#EF4444' }}>*</span>
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        value={formData.password}
                                        placeholder={t.register.passwordPlaceholder}
                                        style={{
                                            width: '100%',
                                            padding: '12px 48px 12px 16px',
                                            borderRadius: '10px',
                                            border: `1px solid ${passwordError ? '#EF4444' : hasPasswordInput && !passwordError ? '#10B981' : '#E2E8F0'}`,
                                            backgroundColor: '#F8FAFC',
                                            fontSize: '15px',
                                            outline: 'none'
                                        }}
                                        onChange={handleChange}
                                        required
                                        maxLength={128}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8', border: 'none', background: 'none', padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                    >
                                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                                {passwordError && (
                                    <p style={{ marginTop: '6px', fontSize: '12px', color: '#EF4444' }}>{passwordError}</p>
                                )}
                            </div>

                            <div className="form-group">
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500', color: '#163561' }}>
                                    {t.register.confirmPassword} <span style={{ color: '#EF4444' }}>*</span>
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        placeholder={t.register.confirmPasswordPlaceholder}
                                        style={{
                                            width: '100%',
                                            padding: '12px 48px 12px 16px',
                                            borderRadius: '10px',
                                            border: `1px solid ${confirmPasswordError ? '#EF4444' : hasConfirmInput && !confirmPasswordError ? '#10B981' : '#E2E8F0'}`,
                                            backgroundColor: '#F8FAFC',
                                            fontSize: '15px',
                                            outline: 'none'
                                        }}
                                        onChange={handleChange}
                                        required
                                        maxLength={128}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                                        style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8', border: 'none', background: 'none', padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                    >
                                        {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                                {confirmPasswordError && (
                                    <p style={{ marginTop: '6px', fontSize: '12px', color: '#EF4444' }}>{confirmPasswordError}</p>
                                )}
                            </div>

                            <div className="form-group">
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500', color: '#163561' }}>{t.register.invitationCode}</label>
                                <input
                                    type="text"
                                    name="invitationCode"
                                    value={formData.invitationCode}
                                    placeholder={t.register.invitationCodePlaceholder}
                                    style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', fontSize: '15px' }}
                                    onChange={handleChange}
                                />
                            </div>

                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', margin: '4px 0' }}>
                                <input
                                    type="checkbox"
                                    name="agree"
                                    id="agree"
                                    checked={formData.agree}
                                    style={{ width: '18px', height: '18px', borderRadius: '4px', flexShrink: 0, marginTop: '2px', cursor: 'pointer' }}
                                    onChange={handleChange}
                                />
                                <label htmlFor="agree" style={{ fontSize: '14px', color: '#666', lineHeight: 1.45, cursor: 'pointer' }}>
                                    {t.register.agreeText} <a href="#" style={{ color: '#0086FF' }}>{t.register.terms}</a> {t.common.and} <a href="#" style={{ color: '#0086FF' }}>{t.register.privacy}</a>.
                                </label>
                            </div>
                                </>
                            ) : (
                                <div className="form-group">
                                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500', color: '#163561' }}>
                                        Verification Code (OTP) <span style={{ color: '#EF4444' }}>*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="otp"
                                        className="otp-input"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        maxLength={6}
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        placeholder="000000"
                                        style={{
                                            width: '100%',
                                            padding: '14px 16px',
                                            borderRadius: '10px',
                                            border: `1px solid ${otp.length === 6 ? '#10B981' : '#E2E8F0'}`,
                                            backgroundColor: '#F8FAFC',
                                            fontSize: '22px',
                                            fontWeight: 700,
                                            letterSpacing: '8px',
                                            textAlign: 'center',
                                            fontFamily: 'monospace',
                                            color: '#163561',
                                            outline: 'none'
                                        }}
                                        required
                                    />
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginTop: '12px', fontSize: '13px' }}>
                                        <button
                                            type="button"
                                            onClick={() => { setStep(1); setOtp(''); }}
                                            style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', padding: 0 }}
                                        >
                                            Edit details
                                        </button>
                                        <button
                                            type="button"
                                            disabled={isLoading || resendCooldown > 0}
                                            onClick={() => sendSignupOtp(true)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                color: resendCooldown > 0 ? '#94A3B8' : '#0086FF',
                                                fontWeight: 600,
                                                cursor: resendCooldown > 0 ? 'not-allowed' : 'pointer',
                                                padding: 0
                                            }}
                                        >
                                            {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend code'}
                                        </button>
                                    </div>
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="btn-primary"
                                style={{
                                    width: '100%',
                                    padding: '14px',
                                    borderRadius: '10px',
                                    fontSize: '16px',
                                    fontWeight: '600',
                                    marginTop: '10px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px',
                                    opacity: isLoading ? 0.7 : 1,
                                    cursor: isLoading ? 'not-allowed' : 'pointer'
                                }}
                            >
                                {isLoading && <Loader2 className="animate-spin" size={20} />}
                                {step === 1
                                    ? (isLoading ? 'Sending code...' : 'Send Verification Code')
                                    : (isLoading ? 'Verifying...' : 'Verify & Create Account')}
                            </button>

                            <p style={{ textAlign: 'center', fontSize: '14px', color: '#666', marginTop: '16px' }}>
                                {t.register.alreadyAccount} <Link href="/login" style={{ color: '#0086FF', fontWeight: '600' }}>{t.nav.login}</Link>
                            </p>
                        </form>
                    </div>

                </div>
            </section>

            <style jsx>{`
                @media (max-width: 1024px) {
                    .register-section {
                        padding-bottom: 96px !important;
                    }
                    .register-container {
                        grid-template-columns: minmax(0, 1fr) !important;
                        gap: 0 !important;
                        justify-items: center !important;
                        align-items: start !important;
                        min-height: auto !important;
                    }
                    .register-marketing {
                        display: none !important;
                    }
                    .register-card {
                        margin: 24px auto !important;
                        min-width: 0 !important;
                        max-width: 540px !important;
                        width: 100% !important;
                        box-sizing: border-box !important;
                    }
                }

                @media (max-width: 600px) {
                    .register-section {
                        padding-bottom: 92px !important;
                    }
                    .register-container {
                        padding: 0 12px !important;
                    }
                    .register-card {
                        padding: 20px 16px !important;
                        border-radius: 16px !important;
                        margin: 14px auto !important;
                    }
                    .register-card h2 {
                        font-size: 21px !important;
                        margin-bottom: 16px !important;
                    }
                    .register-card form {
                        gap: 14px !important;
                    }
                    .register-card :global(input:not([type="checkbox"])) {
                        font-size: 16px !important;
                    }
                    .register-card :global(.otp-input) {
                        font-size: 20px !important;
                        letter-spacing: 6px !important;
                        padding: 12px !important;
                    }
                }

                @media (max-width: 380px) {
                    .register-container {
                        padding: 0 8px !important;
                    }
                    .register-card {
                        padding: 18px 14px !important;
                    }
                }

                .animate-spin {
                    animation: spin 1s linear infinite;
                }

                :global(input:-webkit-autofill),
                :global(input:-webkit-autofill:hover),
                :global(input:-webkit-autofill:focus) {
                    -webkit-box-shadow: 0 0 0 1000px #F8FAFC inset !important;
                    -webkit-text-fill-color: #163561 !important;
                    transition: background-color 5000s ease-in-out 0s;
                }

                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </main>
    );
};

const RegisterPage = () => {
    return (
        <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Loader2 className="animate-spin" size={48} color="#0086FF" /></div>}>
            <RegisterPageContent />
        </Suspense>
    );
};

export default RegisterPage;
