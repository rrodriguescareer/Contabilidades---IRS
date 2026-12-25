import type {NextRequest} from 'next/server';
import {irPara} from '@/lib/ir-para';
export async function GET(_:NextRequest,{params}:{params:Promise<{token:string}>}){
 const {token}=await params;if(!/^[a-f0-9]{64}$/.test(token))return irPara('/entrar?erro=Convite%20inválido.');
 const response=irPara('/convites/aceitar');
 response.cookies.set('rr_invite',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:604800});
 response.headers.set('Cache-Control','private, no-store');response.headers.set('Referrer-Policy','no-referrer');return response;
}
