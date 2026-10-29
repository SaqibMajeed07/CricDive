import Link from 'next/link';
export default function NotFound(){return <div className="error-page"><span className="eyebrow">OUTSIDE THE BOUNDARY · 404</span><h1>This one got away.</h1><p>We couldn’t find that page or match.</p><Link className="button" href="/">Back to the pavilion</Link></div>}
