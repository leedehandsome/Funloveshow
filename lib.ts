import { createClient } from "@supabase/supabase-js";
const url = import.meta.env.VITE_SUPABASE_URL || "";
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
export const supabase = createClient(url || "https://placeholder.supabase.co", key || "placeholder-key");
export const api = async (path:string, token:string, body:unknown={}) => {
  const r=await fetch(`/api/${path}`,{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${token}`},body:JSON.stringify(body)});
  const data=await r.json().catch(()=>({error:"Unexpected server response"}));
  if(!r.ok) throw new Error(data.error || "Request failed");
  return data;
};
export const money=(amount:number,currency:string)=>new Intl.NumberFormat(undefined,{style:"currency",currency,maximumFractionDigits:2}).format(amount);
export const currencyCodes=(()=>{try{return (Intl as any).supportedValuesOf("currency") as string[]}catch{return ["USD","GBP","EUR","NGN","CAD","AUD","KRW","JPY","CHF","INR","GHS","KES","ZAR","AED","SAR","CNY","SGD","NZD"]}})();
