"use client";

import Link from 'next/link';
import LanguageSelector from '@/components/common/LanguageSelector';

const LoginHeader = () => {

    return (
        <header className="login-header" style={{
            height: '72px',
            display: 'flex',
            alignItems: 'center',
            backgroundColor: 'white',
            borderBottom: '1px solid #E2E8F0',
            width: '100%'
        }}>
            <div className="container login-header-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {/* Logo (tightly cropped to remove excessive transparent padding in logo.png) */}
                <Link href="/" style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', textDecoration: 'none', height: '48px', overflow: 'hidden' }}>
                    <img src="/logo.png" alt="Real Proxy" className="login-header-logo" style={{ height: '108px', width: 'auto', display: 'block', marginTop: '4px' }} />
                </Link>

                {/* Language Selector */}
                <LanguageSelector />
            </div>

            <style jsx>{`
                @media (max-width: 600px) {
                    .login-header {
                        height: 62px !important;
                    }
                    .login-header-inner {
                        padding: 0 14px !important;
                    }
                    .login-header :global(a) {
                        height: 40px !important;
                    }
                    .login-header-logo {
                        height: 90px !important;
                        margin-top: 3px !important;
                    }
                }
            `}</style>
        </header>
    );
};

export default LoginHeader;
