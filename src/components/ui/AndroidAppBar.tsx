"use client";

import React from 'react';

const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.realproxy.connect';

export function AndroidAppBar() {
    return (
        <div className="rp-android-bar">
            <div className="rp-android-bar-left">
                <span className="rp-android-bar-icon">
                    <img src="/logo.png" alt="Real Proxy" />
                </span>
                <span className="rp-android-bar-text">
                    Using Android? Skip manual setup with <strong>Real Proxy App</strong>
                </span>
            </div>
            <a
                href={PLAY_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="rp-android-bar-link"
            >
                Google Play &#8599;
            </a>

            <style jsx>{`
                .rp-android-bar {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    padding: 12px 16px;
                    border-radius: 12px;
                    background-color: #f8fafc;
                    border: 1px solid #e5e7eb;
                }
                .rp-android-bar-left {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    min-width: 0;
                }
                .rp-android-bar-icon {
                    width: 32px;
                    height: 32px;
                    border-radius: 8px;
                    background-color: #ffffff;
                    border: 1px solid #e5e7eb;
                    padding: 4px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                }
                .rp-android-bar-icon img {
                    width: 100%;
                    height: 100%;
                    object-fit: contain;
                    display: block;
                }
                .rp-android-bar-text {
                    font-size: 13px;
                    color: #475569;
                    line-height: 1.4;
                }
                .rp-android-bar-text strong {
                    color: #0f172a;
                    font-weight: 600;
                }
                .rp-android-bar-link {
                    font-size: 13px;
                    font-weight: 500;
                    color: #0086ff;
                    text-decoration: none;
                    white-space: nowrap;
                    flex-shrink: 0;
                    padding: 6px 12px;
                    border-radius: 8px;
                    background-color: #eff6ff;
                    border: 1px solid #dbeafe;
                    transition: background-color 0.15s ease, border-color 0.15s ease;
                }
                .rp-android-bar-link:hover {
                    background-color: #dbeafe;
                    border-color: #bfdbfe;
                }
                :global(body.dark-mode) .rp-android-bar {
                    background-color: #111827;
                    border-color: rgba(255, 255, 255, 0.08);
                }
                :global(body.dark-mode) .rp-android-bar-text {
                    color: #94a3b8;
                }
                :global(body.dark-mode) .rp-android-bar-text strong {
                    color: #f1f5f9;
                }
                :global(body.dark-mode) .rp-android-bar-link {
                    background-color: rgba(0, 134, 255, 0.14);
                    border-color: rgba(56, 189, 248, 0.25);
                    color: #38bdf8;
                }
                :global(body.dark-mode) .rp-android-bar-link:hover {
                    background-color: rgba(0, 134, 255, 0.24);
                }
                @media (max-width: 640px) {
                    .rp-android-bar {
                        flex-direction: column;
                        align-items: flex-start;
                    }
                    .rp-android-bar-link {
                        align-self: stretch;
                        text-align: center;
                    }
                }
            `}</style>
        </div>
    );
}
