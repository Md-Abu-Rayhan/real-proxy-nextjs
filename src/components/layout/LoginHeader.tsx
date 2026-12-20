"use client";

import Link from 'next/link';
import LanguageSelector from '@/components/common/LanguageSelector';

const LoginHeader = () => {

    return (
        <header className="login-header" style={{
            height: '80px',
            display: 'flex',
            alignItems: 'center',
            backgroundColor: 'white',
            borderBottom: '1px solid #f0f0f0',
            width: '100%'
        }}>
            <div className="container login-header-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {/* Logo */}
                <Link href="/" style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', textDecoration: 'none' }}>
                    <img src="/logo.png" alt="Logo" className="login-header-logo" style={{ height: '55px', width: 'auto' }} />
                </Link>

                {/* Language Selector */}
                <LanguageSelector />
            </div>

            <style jsx>{`
                @media (max-width: 600px) {
                    .login-header {
                        height: 64px !important;
                    }
                    .login-header-inner {
                        padding: 0 14px !important;
                    }
                    .login-header-logo {
                        height: 40px !important;
                    }
                }
            `}</style>
        </header>
    );
};

export default LoginHeader;
