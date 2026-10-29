import {RecoveryForm} from '@/components/recovery';
export const metadata={title:'Reset password',robots:{index:false,follow:false},referrer:'no-referrer' as const};
export default function Page(){return <div className="login-page"><RecoveryForm reset/></div>}
