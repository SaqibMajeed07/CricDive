import 'server-only';
import nodemailer from 'nodemailer';
export function mailConfigured(){return !!(process.env.SMTP_HOST&&process.env.SMTP_USER&&process.env.SMTP_PASSWORD&&process.env.SMTP_FROM);}
export async function sendPasswordReset(to:string,token:string){
 if(!mailConfigured())throw new Error('SMTP_NOT_CONFIGURED');
 const port=Number(process.env.SMTP_PORT||587);const secure=process.env.SMTP_SECURE==='true'||port===465;
 const transport=nodemailer.createTransport({host:process.env.SMTP_HOST,port,secure,requireTLS:!secure,auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD},tls:{minVersion:'TLSv1.2'},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:20000,disableFileAccess:true,disableUrlAccess:true,logger:false,debug:false});
 const base=new URL(process.env.SITE_URL||'https://cricdive.com');
 if(base.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(base.hostname))throw new Error('HTTPS_REQUIRED');
 const link=new URL('/reset-password',base);link.hash=`token=${token}`;
 const result=await transport.sendMail({from:{name:'CricDive',address:process.env.SMTP_FROM!},to,subject:'Reset your CricDive password',text:`You requested a password reset for your CricDive account.\n\nChoose a new password using this link:\n${link.href}\n\nThis link expires in 30 minutes and can only be used once. If you did not request this, you can ignore this email. Your password has not changed.\n\nCricDive\nhttps://cricdive.com`});
 if(!result.accepted?.length)throw new Error('MAIL_NOT_ACCEPTED');
}
