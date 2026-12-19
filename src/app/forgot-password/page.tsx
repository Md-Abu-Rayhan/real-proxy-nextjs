"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Mail, Key, Lock, ArrowLeft, Loader2, Eye, EyeOff } from 'lucide-react';
import LoginHeader from '@/components/layout/LoginHeader';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { API_URL } from '@/lib/config';

const ForgotPasswordPage = () => {
    const { t } = useLanguage();
    const router = useRouter();
    const [step, setStep] = useState(1); // 1: Send OTP, 2: Reset Password
    const [isLoading, setIsLoading] = useState(false);

    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);
    const [honeypot, setHoneypot] = useState('');

    useEffect(() => {
        if (resendCooldown <= 0) return;
        const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
        return () => clearTimeout(timer);
    }, [resendCooldown]);

    const extractError = (error: any, fallback: string) => {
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

    const sendOtp = async (isResend = false) => {
        const cleanEmail = email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
            toast.error("Please enter a valid email address.");
            return;
        }
        if (isResend && resendCooldown > 0) return;

        setIsLoading(true);
        try {
            const response = await axios.post(`${API_URL}/api/Auth/forget-password/send-otp`, {
                email: cleanEmail,
                website: honeypot
            });

            toast.success(response.data?.message || 'If an account with that email exists, an OTP has been sent.');
            setStep(2);
            setOtp('');
            setResendCooldown(60);
        } catch (error: any) {
            console.error("Send OTP error:", error);
            toast.error(extractError(error, "Failed to send OTP."));
        } finally {
            setIsLoading(false);
        }
    };

    const handleSendOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        await sendOtp(false);
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        const cleanOtp = otp.replace(/\D/g, '');
        if (!/^\d{6}$/.test(cleanOtp)) {
            toast.error("Please enter the 6-digit verification code.");
            return;
        }
        if (newPassword.length < 6 || newPassword.length > 128) {
            toast.error("Password must be between 6 and 128 characters.");
            return;
        }
        if (newPassword !== confirmPassword) {
            toast.error("Passwords do not match.");
            return;
        }

        setIsLoading(true);
        try {
            const response = await axios.post(`${API_URL}/api/Auth/forget-password/reset-password`, {
                email: email.trim().toLowerCase(),
                otp: cleanOtp,
                newPassword,
                website: honeypot
            });

            toast.success(response.data?.message || 'Password reset successfully.');
            setTimeout(() => {
                router.push('/login');
            }, 1500);
        } catch (error: any) {
            console.error("Reset Password error:", error);
            toast.error(extractError(error, "Failed to reset password."));
        } finally {
            setIsLoading(false);
        }
    };

    const hasNewPw = newPassword.length > 0;
    const newPwError = hasNewPw && newPassword.length < 6 ? "Password must be at least 6 characters." : null;
    const hasConfirmPw = confirmPassword.length > 0;
    const confirmPwError = hasConfirmPw && confirmPassword !== newPassword ? "Passwords do not match." : null;

    return (
        <main style={{ backgroundColor: '#F8FBFF', minHeight: '100vh', position: 'relative', overflow: 'hidden' }}>
            <LoginHeader />
            <section className="login-section">
                <div className="container" style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    minHeight: 'calc(100vh - 60px)',
                    padding: '0 20px',
                    position: 'relative',
                    zIndex: 1
                }}>

                    <div className="login-card" style={{
                        backgroundColor: 'white',
                        padding: '40px',
                        borderRadius: '12px',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                        width: '100%',
                        maxWidth: '460px',
                        textAlign: 'center'
                    }}>
                        {step === 1 ? (
                            <>
                                <h2 style={{ fontSize: '26px', color: '#163561', marginBottom: '10px', fontWeight: '700' }}>{t.forgotPassword.title}</h2>
                                <p style={{ color: '#64748B', marginBottom: '32px', fontSize: '15px' }}>{t.forgotPassword.instruction}</p>

                                <form onSubmit={handleSendOtp} style={{ display: 'flex', flexDirection: 'column', gap: '20px', textAlign: 'left' }}>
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
                                    <div className="form-group">
                                        <label style={{ display: 'block', marginBottom: '8px', color: '#163561', fontWeight: '500', fontSize: '14px' }}>{t.forgotPassword.emailLabel}</label>
                                        <div style={{ position: 'relative' }}>
                                            <Mail size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                            <input
                                                type="email"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                placeholder={t.forgotPassword.emailPlaceholder}
                                                style={{ width: '100%', padding: '12px 16px 12px 48px', borderRadius: '8px', border: '1px solid #E2E8F0', backgroundColor: '#F8FBFF', fontSize: '15px', color: '#333' }}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={isLoading}
                                        className="btn-primary"
                                        style={{
                                            width: '100%',
                                            padding: '12px',
                                            borderRadius: '8px',
                                            fontSize: '16px',
                                            fontWeight: '600',
                                            backgroundColor: '#0086FF',
                                            color: 'white',
                                            border: 'none',
                                            marginTop: '10px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px',
                                            opacity: isLoading ? 0.7 : 1,
                                            cursor: isLoading ? 'not-allowed' : 'pointer',
                                            transition: 'opacity 0.2s'
                                        }}
                                    >
                                        {isLoading && <Loader2 className="animate-spin" size={18} />}
                                        {isLoading ? t.forgotPassword.sending : t.forgotPassword.sendCode}
                                    </button>
                                </form>
                            </>
                        ) : (
                            <>
                                <h2 style={{ fontSize: '26px', color: '#163561', marginBottom: '10px', fontWeight: '700' }}>{t.forgotPassword.resetTitle}</h2>
                                <p style={{ color: '#64748B', marginBottom: '24px', fontSize: '15px' }}>
                                    {t.forgotPassword.resetInstruction} <b>{email}</b> {t.forgotPassword.resetInstructionSuffix}
                                </p>

                                <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: '18px', textAlign: 'left' }}>
                                    <div className="form-group">
                                        <label style={{ display: 'block', marginBottom: '8px', color: '#163561', fontWeight: '500', fontSize: '14px' }}>{t.forgotPassword.otpLabel}</label>
                                        <div style={{ position: 'relative' }}>
                                            <Key size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                autoComplete="one-time-code"
                                                maxLength={6}
                                                value={otp}
                                                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                                placeholder="6-digit code"
                                                style={{
                                                    width: '100%',
                                                    padding: '12px 16px 12px 48px',
                                                    borderRadius: '8px',
                                                    border: `1px solid ${otp.length === 6 ? '#10B981' : '#E2E8F0'}`,
                                                    backgroundColor: '#F8FBFF',
                                                    fontSize: '16px',
                                                    letterSpacing: '4px',
                                                    fontFamily: 'monospace',
                                                    color: '#163561',
                                                    outline: 'none'
                                                }}
                                                required
                                            />
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', fontSize: '13px' }}>
                                            <button
                                                type="button"
                                                onClick={() => { setStep(1); setOtp(''); }}
                                                style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', padding: 0 }}
                                            >
                                                Change email
                                            </button>
                                            <button
                                                type="button"
                                                disabled={isLoading || resendCooldown > 0}
                                                onClick={() => sendOtp(true)}
                                                style={{
                                                    background: 'none',
                                                    border: 'none',
                                                    color: resendCooldown > 0 ? '#94A3B8' : '#0086FF',
                                                    fontWeight: 600,
                                                    cursor: resendCooldown > 0 ? 'not-allowed' : 'pointer',
                                                    padding: 0
                                                }}
                                            >
                                                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label style={{ display: 'block', marginBottom: '8px', color: '#163561', fontWeight: '500', fontSize: '14px' }}>{t.forgotPassword.newPasswordLabel}</label>
                                        <div style={{ position: 'relative' }}>
                                            <Lock size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                            <input
                                                type={showNewPassword ? "text" : "password"}
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                placeholder={t.forgotPassword.newPasswordPlaceholder}
                                                style={{
                                                    width: '100%',
                                                    padding: '12px 44px 12px 48px',
                                                    borderRadius: '8px',
                                                    border: `1px solid ${newPwError ? '#EF4444' : hasNewPw ? '#10B981' : '#E2E8F0'}`,
                                                    backgroundColor: '#F8FBFF',
                                                    fontSize: '15px',
                                                    color: '#333',
                                                    outline: 'none'
                                                }}
                                                required
                                                minLength={6}
                                                maxLength={128}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowNewPassword((p) => !p)}
                                                style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8', border: 'none', background: 'none' }}
                                            >
                                                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                            </button>
                                        </div>
                                        {newPwError && <p style={{ marginTop: '6px', fontSize: '12px', color: '#EF4444' }}>{newPwError}</p>}
                                    </div>

                                    <div className="form-group">
                                        <label style={{ display: 'block', marginBottom: '8px', color: '#163561', fontWeight: '500', fontSize: '14px' }}>Confirm New Password</label>
                                        <div style={{ position: 'relative' }}>
                                            <Lock size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                            <input
                                                type={showConfirmPassword ? "text" : "password"}
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                placeholder="Re-enter your new password"
                                                style={{
                                                    width: '100%',
                                                    padding: '12px 44px 12px 48px',
                                                    borderRadius: '8px',
                                                    border: `1px solid ${confirmPwError ? '#EF4444' : hasConfirmPw ? '#10B981' : '#E2E8F0'}`,
                                                    backgroundColor: '#F8FBFF',
                                                    fontSize: '15px',
                                                    color: '#333',
                                                    outline: 'none'
                                                }}
                                                required
                                                minLength={6}
                                                maxLength={128}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowConfirmPassword((p) => !p)}
                                                style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8', border: 'none', background: 'none' }}
                                            >
                                                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                            </button>
                                        </div>
                                        {confirmPwError && <p style={{ marginTop: '6px', fontSize: '12px', color: '#EF4444' }}>{confirmPwError}</p>}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isLoading}
                                        className="btn-primary"
                                        style={{
                                            width: '100%',
                                            padding: '12px',
                                            borderRadius: '8px',
                                            fontSize: '16px',
                                            fontWeight: '600',
                                            backgroundColor: '#0086FF',
                                            color: 'white',
                                            border: 'none',
                                            marginTop: '6px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px',
                                            opacity: isLoading ? 0.7 : 1,
                                            cursor: isLoading ? 'not-allowed' : 'pointer',
                                            transition: 'opacity 0.2s'
                                        }}
                                    >
                                        {isLoading && <Loader2 className="animate-spin" size={18} />}
                                        {isLoading ? t.forgotPassword.resetting : t.forgotPassword.resetButton}
                                    </button>
                                </form>
                            </>
                        )}

                        <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid #E2E8F0' }}>
                            <Link href="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#64748B', fontSize: '14px', fontWeight: '500', textDecoration: 'none' }}>
                                <ArrowLeft size={16} />
                                {t.forgotPassword.backToLogin}
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Decoration */}
                <div style={{
                    position: 'absolute',
                    bottom: '0',
                    left: '0',
                    width: '320px',
                    zIndex: 0,
                    pointerEvents: 'none'
                }}>
                    <img src="https://static.922proxy.com/img/login_bottom_left.png" alt="Decoration" style={{ width: '100%', display: 'block' }} />
                </div>
            </section>
            <style jsx>{`
                .animate-spin {
                    animation: spin 1s linear infinite;
                }
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </main>
    );
};

export default ForgotPasswordPage;
