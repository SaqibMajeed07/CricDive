'use client';
export default function ErrorPage({reset}:{reset:()=>void}){return <div className="error-page"><span className="eyebrow">A SHORT RAIN DELAY</span><h1>We’ll be back in play soon.</h1><p>This page could not load. Please try again in a moment.</p><button className="button" onClick={reset}>Try again</button></div>}
