import {redirect} from 'next/navigation';
import {currentUser} from '@/lib/auth';
import {LoginForm} from '@/components/login';
export const metadata={title:'Sign in',robots:{index:false,follow:false}};
export default async function Page(){if(await currentUser())redirect('/admin');return <div className="login-page"><LoginForm/></div>}
