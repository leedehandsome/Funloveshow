import {useEffect,useMemo,useState} from "react";
import emailjs from "@emailjs/browser";
import {supabase,api,money,currencyCodes} from "./lib";
import {
 Heart,Sparkles,Video,CalendarDays,LogOut,Menu,X,ArrowRight,
 Ticket,Star,Globe2,BookOpen,MessageCircle,ExternalLink,
 Pencil,Upload,Eye,EyeOff,Users
} from "lucide-react";
import type {Session} from "@supabase/supabase-js";

declare global {
 interface Window {
  googleTranslateElementInit?:()=>void;
  google?:any;
 }
}

type Booking = {
 id:string;
 user_id?:string;
 full_name:string;
 request_type:string;
 duration:string;
 status:string;
 payment_status:string;
 created_at:string;
 price_usd:number;
 currency:string;
 display_amount:number;
 preferred_date?:string;
 tiktok_username?:string;
};

type Episode = {
 id:string;
 title:string;
 subtitle?:string|null;
 participant_name:string;
 episode_date:string;
 banner_url?:string|null;
 summary?:string|null;
 discussion:string;
 published:boolean;
 created_at:string;
 updated_at:string;
};

const usdPrices={
 consultation:1000,
 one_day:100,
 three_days:250,
 one_week:500,
 two_weeks:2000,
 one_month:5000
};

const HOST_TIKTOK="https://www.tiktok.com/@greatlee91";
const ADMIN_EMAIL="leedehandsome@gmail.com";

const languageOptions=[
 ["en","English"],["af","Afrikaans"],["sq","Albanian"],
 ["am","Amharic"],["ar","Arabic"],["hy","Armenian"],
 ["az","Azerbaijani"],["eu","Basque"],["be","Belarusian"],
 ["bn","Bengali"],["bs","Bosnian"],["bg","Bulgarian"],
 ["my","Burmese"],["ca","Catalan"],["ceb","Cebuano"],
 ["zh-CN","Chinese (Simplified)"],["zh-TW","Chinese (Traditional)"],
 ["co","Corsican"],["hr","Croatian"],["cs","Czech"],
 ["da","Danish"],["nl","Dutch"],["eo","Esperanto"],
 ["et","Estonian"],["tl","Filipino"],["fi","Finnish"],
 ["fr","French"],["fy","Frisian"],["gl","Galician"],
 ["ka","Georgian"],["de","German"],["el","Greek"],
 ["gu","Gujarati"],["ht","Haitian Creole"],["ha","Hausa"],
 ["haw","Hawaiian"],["iw","Hebrew"],["hi","Hindi"],
 ["hmn","Hmong"],["hu","Hungarian"],["is","Icelandic"],
 ["ig","Igbo"],["id","Indonesian"],["ga","Irish"],
 ["it","Italian"],["ja","Japanese"],["jv","Javanese"],
 ["kn","Kannada"],["kk","Kazakh"],["km","Khmer"],
 ["rw","Kinyarwanda"],["ko","Korean"],["ku","Kurdish"],
 ["ky","Kyrgyz"],["lo","Lao"],["la","Latin"],
 ["lv","Latvian"],["lt","Lithuanian"],["lb","Luxembourgish"],
 ["mk","Macedonian"],["mg","Malagasy"],["ms","Malay"],
 ["ml","Malayalam"],["mt","Maltese"],["mi","Maori"],
 ["mr","Marathi"],["mn","Mongolian"],["ne","Nepali"],
 ["no","Norwegian"],["ny","Nyanja"],["or","Odia"],
 ["ps","Pashto"],["fa","Persian"],["pl","Polish"],
 ["pt","Portuguese"],["pa","Punjabi"],["ro","Romanian"],
 ["ru","Russian"],["sm","Samoan"],["gd","Scots Gaelic"],
 ["sr","Serbian"],["st","Sesotho"],["sn","Shona"],
 ["sd","Sindhi"],["si","Sinhala"],["sk","Slovak"],
 ["sl","Slovenian"],["so","Somali"],["es","Spanish"],
 ["su","Sundanese"],["sw","Swahili"],["sv","Swedish"],
 ["tg","Tajik"],["ta","Tamil"],["tt","Tatar"],
 ["te","Telugu"],["th","Thai"],["tr","Turkish"],
 ["tk","Turkmen"],["uk","Ukrainian"],["ur","Urdu"],
 ["ug","Uyghur"],["uz","Uzbek"],["vi","Vietnamese"],
 ["cy","Welsh"],["xh","Xhosa"],["yi","Yiddish"],
 ["yo","Yoruba"],["zu","Zulu"]
];

function getInitialLanguage(){
 try{
  const saved=localStorage.getItem("funloveshow_language");
  if(saved)return saved;

  const browser=(navigator.language||"en").split("-")[0].toLowerCase();
  const match=languageOptions.find(x=>x[0]===browser);

  return match?match[0]:"en";
 }catch{
  return "en";
 }
}

export default function App(){
 const [session,setSession]=useState<Session|null>(null);
 const [page,setPage]=useState("home");
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [error,setError]=useState("");
 const [mobile,setMobile]=useState(false);
 const [profile,setProfile]=useState<any>(null);
 const [bookings,setBookings]=useState<Booking[]>([]);
 const [currency,setCurrency]=useState("USD");
 const [rates,setRates]=useState<Record<string,number>>({USD:1});
 const [authMode,setAuthMode]=useState<"login"|"signup">("signup");
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [fullName,setFullName]=useState("");
 const [customerEmail,setCustomerEmail]=useState("");
 const [service,setService]=useState("consultation");
 const [duration,setDuration]=useState("one_day");
 const [country,setCountry]=useState("");
 const [tiktok,setTiktok]=useState("");
 const [date,setDate]=useState("");
 const [message,setMessage]=useState("");
 const [paymentMethod,setPaymentMethod]=useState("bank_transfer");
 const [consent,setConsent]=useState(false);
 const [adminRows,setAdminRows]=useState<any[]>([]);
 const [verifyBooking,setVerifyBooking]=useState("");
 const [language,setLanguage]=useState(getInitialLanguage);
 const [showBookingForm,setShowBookingForm]=useState(false);

 // Show Library state
 const [episodes,setEpisodes]=useState<Episode[]>([]);
 const [selectedEpisode,setSelectedEpisode]=useState<Episode|null>(null);
 const [episodeTitle,setEpisodeTitle]=useState("");
 const [episodeSubtitle,setEpisodeSubtitle]=useState("");
 const [episodeParticipant,setEpisodeParticipant]=useState("");
 const [episodeDate,setEpisodeDate]=useState(new Date().toISOString().slice(0,10));
 const [episodeSummary,setEpisodeSummary]=useState("");
 const [episodeDiscussion,setEpisodeDiscussion]=useState("");
 const [episodeBanner,setEpisodeBanner]=useState<File|null>(null);
 const [episodeBannerUrl,setEpisodeBannerUrl]=useState("");
 const [episodePublished,setEpisodePublished]=useState(false);
 const [editingEpisode,setEditingEpisode]=useState<string|null>(null);
 const [showEpisodeEditor,setShowEpisodeEditor]=useState(false);

 const isAdmin=
  session?.user.email?.toLowerCase()===ADMIN_EMAIL;

 const price=
  service==="consultation"
   ?usdPrices.consultation
   :usdPrices[duration as keyof typeof usdPrices];

 const amount=price*(rates[currency]||1);

 // ==========================================
 // FREE WEBSITE TRANSLATION
 // ==========================================

 useEffect(()=>{
  const saved=localStorage.getItem("funloveshow_language");
  const detected=(navigator.language||"en").split("-")[0].toLowerCase();

  const initial=saved||
   (languageOptions.some(x=>x[0]===detected)?detected:"en");

  setLanguage(initial);

  if(!document.getElementById("funloveshow-google-translate")){
   window.googleTranslateElementInit=()=>{
    if(window.google?.translate?.TranslateElement){
     new window.google.translate.TranslateElement({
      pageLanguage:"en",
      autoDisplay:false
     },"google_translate_element");
    }
   };

   const script=document.createElement("script");
   script.id="funloveshow-google-translate";
   script.src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
   script.async=true;
   document.head.appendChild(script);
  }
 },[]);

 function changeLanguage(next:string){
  setLanguage(next);

  try{
   localStorage.setItem("funloveshow_language",next);
   const cookieValue=next==="en"?"":`/en/${next}`;

   document.cookie=
    `googtrans=${cookieValue};path=/;max-age=31536000;SameSite=Lax`;

   window.location.reload();
  }catch(e){
   console.error("Language preference error:",e);
  }
 }

 // ==========================================
 // AUTHENTICATION
 // ==========================================

 useEffect(()=>{
  let mounted=true;

  supabase.auth.getSession().then(({data,error})=>{
   if(error){
    console.error("Session loading error:",error);
    return;
   }

   if(mounted&&data.session){
    setSession(data.session);
    setPage("dashboard");
   }
  });

  const {data:{subscription}}=
   supabase.auth.onAuthStateChange((event,newSession)=>{
    if(mounted){
     setSession(newSession);

     if(event==="SIGNED_IN"&&newSession){
      setPage("dashboard");
     }

     if(event==="SIGNED_OUT"){
      setPage("home");
      setSelectedEpisode(null);
     }
    }
   });

  return()=>{
   mounted=false;
   subscription.unsubscribe();
  };
 },[]);

 // ==========================================
 // CUSTOMER BOOKINGS
 // Do not retrieve booking_code for customers
 // ==========================================

 async function loadData(){
  if(!session){
   setBookings([]);
   return;
  }

  const {data,error}=await supabase
   .from("bookings")
   .select("id,user_id,full_name,request_type,duration,status,payment_status,created_at,price_usd,currency,display_amount,preferred_date,tiktok_username")
   .eq("user_id",session.user.id)
   .order("created_at",{ascending:false});

  if(error){
   console.error("Booking dashboard refresh failed:",error);
   throw error;
  }

  setBookings(data||[]);
 }

 useEffect(()=>{
  if(!session){
   setBookings([]);
   setProfile(null);
   return;
  }

  let active=true;

  async function refreshBookings(){
   try{
    const {data,error}=await supabase
     .from("bookings")
     .select("id,user_id,full_name,request_type,duration,status,payment_status,created_at,price_usd,currency,display_amount,preferred_date,tiktok_username")
     .eq("user_id",session!.user.id)
     .order("created_at",{ascending:false});

    if(error)throw error;
    if(active)setBookings(data||[]);
   }catch(e){
    console.error("Unable to load customer bookings:",e);
   }
  }

  refreshBookings();

  return()=>{
   active=false;
  };
 },[session]);

 // ==========================================
 // CUSTOMER PROFILE
 // ==========================================

 useEffect(()=>{
  if(!session)return;

  supabase
   .from("profiles")
   .select("*")
   .eq("id",session.user.id)
   .maybeSingle()
   .then(({data,error})=>{
    if(error){
     console.error("Profile loading error:",error);
     return;
    }

    if(data){
     setProfile(data);
     setCurrency(data.currency||"USD");
     if(data.full_name)setFullName(data.full_name);
    }
   });
 },[session]);

 // ==========================================
 // EXCHANGE RATES
 // ==========================================

 useEffect(()=>{
  fetch("https://open.er-api.com/v6/latest/USD")
   .then(r=>r.json())
   .then(d=>{
    if(d.rates)setRates({USD:1,...d.rates});
   })
   .catch(e=>console.error("Exchange rate error:",e));
 },[]);

 // ==========================================
 // NOTIFICATIONS
 // ==========================================

 function flash(s:string){
  setNotice(s);
  setError("");
  window.setTimeout(()=>setNotice(""),5000);
 }

 function fail(e:any){
  setError(e?.message||"Something went wrong.");
  setNotice("");
 }

 // ==========================================
 // SIGN IN / SIGN UP
 // ==========================================

 async function auth(e:React.FormEvent){
  e.preventDefault();
  setBusy(true);
  setError("");

  try{
   if(authMode==="signup"){
    const {error}=await supabase.auth.signUp({
     email,
     password,
     options:{data:{full_name:fullName}}
    });

    if(error)throw error;

    flash("Account created. Check your email to verify your address before signing in.");
    setAuthMode("login");
   }else{
    const {error}=await supabase.auth.signInWithPassword({
     email,
     password
    });

    if(error)throw error;
    setPage("dashboard");
   }
  }catch(e){
   fail(e);
  }finally{
   setBusy(false);
  }
 }

 // ==========================================
 // SUBMIT BOOKING
 // Wife and Husband use the same booking API
 // ==========================================

 async function submitBooking(e:React.FormEvent){
  e.preventDefault();

  if(!session){
   setPage("auth");
   return;
  }

  if(!consent){
   return fail(new Error("Please confirm the application declaration."));
  }

  if(!customerEmail.trim()){
   return fail(new Error("Please enter your email address."));
  }

  setBusy(true);
  setError("");

  try{
   const bookingResult=await api(
    "create-booking",
    session.access_token,
    {
     request_type:service,
     duration:service==="consultation"?"consultation":duration,
     payment_method:paymentMethod,
     consent:true,
     full_name:fullName||session.user.user_metadata.full_name||"",
     country,
     tiktok_username:tiktok,
     preferred_date:date||"",
     message,
     currency,
     exchange_rate:rates[currency]||1,
     display_amount:amount
    }
   );

   const bookingCode=
    bookingResult.booking_code||
    bookingResult.booking?.booking_code||
    bookingResult.reference;

   if(!bookingCode){
    throw new Error("Booking reference was not returned by the server.");
   }

   const booking=bookingResult.booking||{};

   try{
    const result=await emailjs.send(
     "service_uipkkoi",
     "template_ucdzebp",
     {
      full_name:fullName||session.user.user_metadata.full_name||"",
      customer_email:customerEmail.trim(),
      country,
      tiktok_username:tiktok,
      request_type:service,
      duration:service==="consultation"?"consultation":duration,
      preferred_date:date||"",
      payment_method:paymentMethod,
      message,
      consent:"Confirmed",
      booking_code:bookingCode,
      selected_amount:money(
       Number(booking.display_amount??amount),
       booking.currency||currency
      )
     },
     "gmR2WCIcV7ImtwHKB"
    );

    if(result.status!==200){
     throw new Error("Email submission failed.");
    }
   }catch(emailError){
    console.error("EmailJS error:",emailError);

    try{
     await loadData();
    }catch(refreshError){
     console.error("Booking refresh error:",refreshError);
    }






        flash("Booking saved, but the notification email could not be sent. Please try again later.");
    return;
   }

   try{
    await loadData();
   }catch(refreshError){
    console.error("Booking refresh error:",refreshError);
   }

   flash("Your application has been submitted successfully. Please check your email for further updates.");

   setConsent(false);
   setMessage("");
   setDate("");
   setTiktok("");
   setCustomerEmail("");
   setShowBookingForm(false);
   setPage("dashboard");

  }catch(e:any){
   console.error("Booking error:",e);

   fail(new Error(
    e?.message||"Booking could not be submitted. Please try again."
   ));
  }finally{
   setBusy(false);
  }
 }

 // ==========================================
 // CUSTOMER BOOKING CODE VERIFICATION
 // EXISTING WORKER PROCESS UNCHANGED
 // ==========================================

 async function verify(){
  if(!verifyBooking.trim()){
   return fail(new Error("Please enter your FLS booking code."));
  }

  if(!session){
   return fail(new Error("Please sign in again."));
  }

  setBusy(true);
  setError("");

  try{
   const d=await api(
    "verify-ticket",
    session.access_token,
    {booking_code:verifyBooking.trim()}
   );

   await loadData();
   setVerifyBooking("");

   flash(d.message||"Booking code verified successfully.");

  }catch(e:any){
   fail(e);
  }finally{
   setBusy(false);
  }
 }

 // ==========================================
 // ADMIN BOOKING ACTIONS
 // ==========================================

 async function adminAction(id:string,action:string){
  if(!session)return;

  setBusy(true);

  try{
   const d=await api(
    action,
    session.access_token,
    {booking_id:id}
   );

   flash(d.message||"Updated.");
   await loadAdmin();
   await loadData();

  }catch(e){
   fail(e);
  }finally{
   setBusy(false);
  }
 }

 async function loadAdmin(){
  if(!session)return;

  const data=await api(
   "admin-list",
   session.access_token,
   {}
  );

  setAdminRows(data.bookings||[]);
 }

 useEffect(()=>{
  if(isAdmin&&page==="admin"){
   loadAdmin().catch(fail);
  }
 },[page,isAdmin]);

 // ==========================================
 // SHOW LIBRARY
 // Published episodes are public
 // ==========================================

 async function loadEpisodes(adminView=false){
  let query=supabase
   .from("show_episodes")
   .select("*")
   .order("episode_date",{ascending:false});

  if(!adminView){
   query=query.eq("published",true);
  }

  const {data,error}=await query;

  if(error){
   console.error("Show Library loading error:",error);
   throw error;
  }

  setEpisodes(data||[]);
 }

 useEffect(()=>{
  if(page==="library"){
   loadEpisodes(isAdmin).catch(fail);
  }
 },[page,isAdmin]);

 function openEpisode(episode:Episode){
  setSelectedEpisode(episode);
  nav("episode");
 }

 function resetEpisodeEditor(){
  setEditingEpisode(null);
  setEpisodeTitle("");
  setEpisodeSubtitle("");
  setEpisodeParticipant("");
  setEpisodeDate(new Date().toISOString().slice(0,10));
  setEpisodeSummary("");
  setEpisodeDiscussion("");
  setEpisodeBanner(null);
  setEpisodeBannerUrl("");
  setEpisodePublished(false);
  setShowEpisodeEditor(false);
 }

 function editEpisode(episode:Episode){
  setEditingEpisode(episode.id);
  setEpisodeTitle(episode.title||"");
  setEpisodeSubtitle(episode.subtitle||"");
  setEpisodeParticipant(episode.participant_name||"");
  setEpisodeDate(episode.episode_date||new Date().toISOString().slice(0,10));
  setEpisodeSummary(episode.summary||"");
  setEpisodeDiscussion(episode.discussion||"");
  setEpisodeBannerUrl(episode.banner_url||"");
  setEpisodeBanner(null);
  setEpisodePublished(episode.published);
  setShowEpisodeEditor(true);
  window.scrollTo({top:0,behavior:"smooth"});
 }

 async function saveEpisode(e:React.FormEvent){
  e.preventDefault();

  if(!isAdmin||!session){
   return fail(new Error("Administrator access required."));
  }

  if(!episodeTitle.trim()||!episodeParticipant.trim()||!episodeDiscussion.trim()){
   return fail(new Error("Please enter the episode title, participant and discussion."));
  }

  setBusy(true);
  setError("");

  try{
   let bannerUrl=episodeBannerUrl;

   if(episodeBanner){
    const extension=episodeBanner.name.split(".").pop()||"jpg";
    const filePath=`episodes/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

    const {error:uploadError}=await supabase.storage
     .from("show-library")
     .upload(filePath,episodeBanner,{upsert:false});

    if(uploadError)throw uploadError;

    const {data:publicData}=supabase.storage
     .from("show-library")
     .getPublicUrl(filePath);

    bannerUrl=publicData.publicUrl;
   }

   const episodeData={
    title:episodeTitle.trim(),
    subtitle:episodeSubtitle.trim(),
    participant_name:episodeParticipant.trim(),
    episode_date:episodeDate,
    banner_url:bannerUrl||null,
    summary:episodeSummary.trim(),
    discussion:episodeDiscussion.trim(),
    published:episodePublished,
    updated_at:new Date().toISOString()
   };

   if(editingEpisode){
    const {error:updateError}=await supabase
     .from("show_episodes")
     .update(episodeData)
     .eq("id",editingEpisode);

    if(updateError)throw updateError;
   }else{
    const {error:insertError}=await supabase
     .from("show_episodes")
     .insert(episodeData);

    if(insertError)throw insertError;
   }

   await loadEpisodes(true);
   resetEpisodeEditor();
   flash("Show Library episode saved successfully.");

  }catch(e){
   fail(e);
  }finally{
   setBusy(false);
  }
 }

 async function deleteEpisode(id:string){
  if(!isAdmin||!session)return;

  if(!window.confirm("Delete this Show Library episode permanently?"))return;

  setBusy(true);

  try{
   const {error}=await supabase
    .from("show_episodes")
    .delete()
    .eq("id",id);

   if(error)throw error;

   if(selectedEpisode?.id===id){
    setSelectedEpisode(null);
    setPage("library");
   }

   await loadEpisodes(true);
   flash("Episode deleted.");
  }catch(e){
   fail(e);
  }finally{
   setBusy(false);
  }
 }






  async function toggleEpisodePublished(episode:Episode){
  if(!isAdmin)return;

  setBusy(true);

  try{
   const {error}=await supabase
    .from("show_episodes")
    .update({
     published:!episode.published,
     updated_at:new Date().toISOString()
    })
    .eq("id",episode.id);

   if(error)throw error;

   await loadEpisodes(true);

   flash(
    episode.published
     ?"Episode unpublished."
     :"Episode published successfully."
   );

  }catch(e){
   fail(e);
  }finally{
   setBusy(false);
  }
 }

 // ==========================================
 // PAGE NAVIGATION
 // ==========================================

 function nav(nextPage:string){
  setPage(nextPage);
  setMobile(false);

  if(nextPage!=="episode"){
   setSelectedEpisode(null);
  }

  window.scrollTo({top:0,behavior:"smooth"});
 }

 // ==========================================
 // DASHBOARD COUNTS
 // ==========================================

 const verifiedCount=
  bookings.filter(b=>b.payment_status==="completed").length;

 const awaitingCount=
  bookings.filter(b=>b.payment_status!=="completed").length;

 const selectedHistory=
  bookings.filter(b=>b.status==="selected");

 // ==========================================
 // CUSTOMER BOOKING FORM
 // ==========================================

 const bookingForm=(
  <form
   className="booking-form panel"
   onSubmit={submitBooking}
  >
   <div className="form-grid">

    <label>
     Full name
     <input
      required
      value={fullName}
      onChange={e=>setFullName(e.target.value)}
      placeholder="Enter your full name"
     />
    </label>

    <label>
     Email address
     <input
      required
      type="email"
      value={customerEmail}
      onChange={e=>setCustomerEmail(e.target.value)}
      placeholder="Enter your email address"
     />
    </label>

    <label>
     Country
     <input
      required
      value={country}
      onChange={e=>setCountry(e.target.value)}
      placeholder="Your country"
     />
    </label>

    <label>
     TikTok username
     <input
      value={tiktok}
      onChange={e=>setTiktok(e.target.value)}
      placeholder="@yourusername"
     />
    </label>

    <label>
     Participation type
     <select
      value={service}
      onChange={e=>setService(e.target.value)}
     >
      <option value="consultation">Consultation</option>
      <option value="wife_week">Wife of the Week</option>
      <option value="husband_week">Husband of the Week</option>
     </select>
    </label>

    {service!=="consultation"&&
     <label>
      Participation duration
      <select
       value={duration}
       onChange={e=>setDuration(e.target.value)}
      >
       <option value="one_day">One day — $100</option>
       <option value="three_days">Three days — $250</option>
       <option value="one_week">One week — $500</option>
       <option value="two_weeks">Two weeks — $2,000</option>
       <option value="one_month">One month — $5,000</option>
      </select>
     </label>
    }

    <label>
     Display currency
     <select
      value={currency}
      onChange={e=>setCurrency(e.target.value)}
     >
      {currencyCodes.map((code:any)=>
       <option key={code} value={code}>{code}</option>
      )}
     </select>
    </label>




        <label>
     Payment method
     <select
      value={paymentMethod}
      onChange={e=>setPaymentMethod(e.target.value)}
     >
      <option value="bank_transfer">Bank transfer</option>
      <option value="dogecoin">Dogecoin (DOGE)</option>
      <option value="bnb_bep20">BNB Smart Chain (BEP-20)</option>
     </select>
    </label>

    <label>
     Preferred date
     <input
      type="date"
      value={date}
      onChange={e=>setDate(e.target.value)}
     />
    </label>

    <label className="span-two">
     Additional details
     <textarea
      rows={4}
      value={message}
      onChange={e=>setMessage(e.target.value)}
      placeholder="Tell us anything we should know…"
     />
    </label>

   </div>

   <div className="price-summary">
    <div>
     <span>Price in USD</span>
     <strong>{money(price,"USD")}</strong>
    </div>

    <div>
     <span>Estimated display amount</span>
     <strong>{money(amount,currency)}</strong>
    </div>
   </div>

   <small>
    Indicative conversion only. USD is the accounting price.
    Payment instructions and accepted settlement currency
    will be confirmed privately.
   </small>

   <label className="check">
    <input
     type="checkbox"
     checked={consent}
     onChange={e=>setConsent(e.target.checked)}
    />
    I confirm that my information is accurate and understand
    that submission does not mean selection or payment confirmation.
   </label>

   <button
    className="primary full"
    disabled={busy}
   >
    {busy?"Submitting…":"Send request"}
    <ArrowRight/>
   </button>

  </form>
 );

 // ==========================================
 // MAIN WEBSITE DISPLAY
 // ==========================================



 return <div className="app">

  <div id="google_translate_element" style={{display:"none"}}/>

  <header className="topbar">
   <a className="brand" onClick={()=>nav("home")}>
    <span className="brand-mark"><Heart fill="currentColor"/></span>
    <span>funlove<span className="brand-accent">show</span><small>HOME OF THE FUN, SPOTLIGHT &amp; MODELING</small></span>
   </a>

   <div className="language-control">
    <Globe2 size={17}/>
    <select
     aria-label="Choose website language"
     value={language}
     onChange={e=>changeLanguage(e.target.value)}
    >
     {languageOptions.map(([code,name])=>
      <option key={code} value={code}>{name}</option>
     )}
    </select>
   </div>

   <button className="mobile-toggle" onClick={()=>setMobile(!mobile)}>
    {mobile?<X/>:<Menu/>}
   </button>

   <nav className={mobile?"nav open":"nav"}>
    <a onClick={()=>nav("home")}>Home</a>
    <a onClick={()=>nav("about")}>The experience</a>
    <a onClick={()=>nav("library")}>Show Library</a>

    {session?<>
     <a onClick={()=>nav("dashboard")}>My dashboard</a>
     {isAdmin&&<a onClick={()=>nav("admin")}>Admin</a>}

     <button className="nav-cta" onClick={async()=>{
      await supabase.auth.signOut();
      nav("home");
     }}>
      Sign out <LogOut size={15}/>
     </button>
    </>:<button className="nav-cta" onClick={()=>nav("auth")}>
     Sign in <ArrowRight size={15}/>
    </button>}
   </nav>
  </header>

  {(notice||error)&&
   <div className={error?"alert error":"alert success"}>
    {error||notice}
    <button onClick={()=>{
     setError("");
     setNotice("");
    }}>×</button>
   </div>
  }

  {/* HOME PAGE */}

  {page==="home"&&<>
   <section className="hero">
    <div className="hero-bg"/>
    <div className="hero-content">
     <div className="eyebrow"><Sparkles size={15}/> REAL CONVERSATIONS. MEANINGFUL DISCUSSIONS.</div>
     <h1>Home of the Fun,<br/><em>Spotlight &amp; Modeling.</em></h1>
     <p>
      FunLoveShow brings fun and laughter while giving people a spotlight
      to share positive perspectives and practical approaches to marriage,
      relationships, commitment, family responsibilities and sustaining
      partnerships. Written discussions take place on the host's personal
      TikTok account.
     </p>

     <div className="hero-actions">
      <button className="primary" onClick={()=>nav("about")}>
       Discover the experience <ArrowRight size={17}/>
      </button>









            <button className="secondary" onClick={()=>nav("library")}>
       Explore past discussions
      </button>
      <a className="secondary" href={HOST_TIKTOK} target="_blank" rel="noreferrer">
       Follow the Host <ExternalLink size={16}/>
      </a>
     </div>

     <div className="hero-foot">
      <span>REAL PEOPLE. REAL PERSPECTIVES.</span>
      <span>HOSTED ON TIKTOK</span>
     </div>
    </div>

    <div className="hero-side">
     <div className="orbit orbit-one"/>
     <div className="orbit orbit-two"/>
     <div className="hero-heart">
      <Heart fill="currentColor" size={76}/>
      <span>YOUR STORY<br/>STARTS HERE</span>
     </div>
     <div className="floating-tag tag-a"><Star size={14}/> A conversation worth sharing</div>
     <div className="floating-tag tag-b"><MessageCircle size={14}/> Written discussions</div>
    </div>
   </section>

   <section className="intro section">
    <div className="section-kicker">WELCOME TO FUNLOVESHOW</div>
    <h2>More than a booking.<br/><em>A conversation.</em></h2>
    <p className="lead">
     FunLoveShow creates a space for meaningful discussions about
     relationships, marriage, family responsibilities and the values
     that help people build better partnerships.
    </p>

    <div className="feature-grid">
     <article className="feature">
      <div className="feature-icon"><MessageCircle/></div>
      <h3>The TikTok discussion</h3>
      <p>
       Follow the host's personal TikTok account and read the written
       exchanges between the host and the selected participant.
      </p>
     </article>

     <article className="feature">
      <div className="feature-icon"><Heart/></div>
      <h3>Wife of the Week</h3>
      <p>
       A featured participant takes the spotlight as a discussion
       role model for the week. This is an entertainment role, not
       a personal or legal marriage.
      </p>
     </article>

     <article className="feature">
      <div className="feature-icon"><Users/></div>
      <h3>Husband of the Week</h3>
      <p>
       The host normally takes the husband role. Another husband can
       apply for the same weekly participation opportunity through
       the website.
      </p>
     </article>
    </div>
   </section>

   <section className="section">
    <div className="section-kicker">THE SHOW LIBRARY</div>
    <h2>Past conversations.<br/><em>Open for everyone.</em></h2>
    <p className="lead">
     Explore previous campaigns and read the complete written
     discussions. Published episodes are free to read without
     creating an account.
    </p>
    <button className="primary" onClick={()=>nav("library")}>
     Explore the Show Library <BookOpen/>
    </button>
   </section>

   <section className="cta-band">
    <div>
     <div className="section-kicker">READY WHEN YOU ARE</div>
     <h2>Your next chapter<br/>could start here.</h2>
    </div>
    <button className="primary" onClick={()=>nav(session?"dashboard":"auth")}>
     Create your account <ArrowRight/>
    </button>
   </section>
  </>}

  {/* ABOUT PAGE */}

  {page==="about"&&
   <section className="section page">
    <div className="section-kicker">THE FUNLOVESHOW VISION</div>
    <h1 className="page-title">
     Understanding love.<br/><em>Building better partnerships.</em>
    </h1>

    <p className="lead">
     FunLoveShow is the home of fun, spotlight and modeling. It brings
     people together through written discussions about marriage,
     relationships, companionship, family life and the responsibilities
     that help partnerships grow and last.
    </p>

    <p>
     Fun brings people together, the spotlight gives participants room
     to share their perspectives, and modeling means showcasing positive
     examples and practical approaches to commitment, communication,
     responsibility and family life.
    </p>

    <p>
     Ladies have the opportunity to demonstrate their understanding
     of love, marriage, commitment, communication, partnership and
     family responsibilities. Each week, a featured participant is
     presented as the Wife of the Week.
    </p>

    <p>
     The host normally plays the husband role. A different husband
     can take that role by applying for Husband of the Week. Both
     participation roles use the same application, booking and
     payment process on this website.
    </p>

    <p>
     Every featured participant receives a husband-and-wife campaign
     banner featuring the host and the lady taking part, or the
     participating husband where applicable. The banner introduces
     the campaign. The actual show is a written exchange of
     discussions between the host and the featured participant.
    </p>

    <p>
     The written discussion takes place through comments on the
     host's personal TikTok account. The audience can follow the
     discussion, read the exchanges and contribute their own
     perspectives.
    </p>

    <p>
     After a discussion has finished, the host transfers the
     completed discussion to the FunLoveShow website and publishes
     it in the Show Library. Visitors can then read the complete
     discussion freely, including its published campaign details.
    </p>

    <div className="about-panels">
     <div>
      <h3>01 / The spotlight</h3>
      <p>
       Meet the Wife of the Week and discover her thoughts, values
       and understanding of marriage and family life.
      </p>
     </div>

     <div>
      <h3>02 / The discussion</h3>
      <p>
       Read the written exchange between the host and the featured
       participant on the host's personal TikTok account.
      </p>
     </div>

     <div>
      <h3>03 / Real questions</h3>
      <p>
       Explore questions about one wife and one husband versus
       polygamy, having children before marriage, commitment,
       communication and family responsibility.
      </p>
     </div>

     <div>
      <h3>04 / A learning community</h3>
      <p>
       Different experiences and opinions can be shared respectfully.
       The aim is to encourage understanding, discussion, connection
       and learning without forcing everyone to reach the same
       conclusion.
      </p>
     </div>

     <div>
      <h3>05 / The Show Library</h3>
      <p>
       Completed discussions are manually published by the host.
       Everyone can access published episodes and read the full
       discussions without signing in.
      </p>
     </div>

     <div>
      <h3>06 / The host's TikTok</h3>
      <p>
       The campaign and written exchanges are hosted on the host's
       personal TikTok account.
       <a href={HOST_TIKTOK} target="_blank" rel="noreferrer">
        Visit the TikTok account <ExternalLink size={14}/>
       </a>
      </p>
     </div>
    </div>

    <p>
     FunLoveShow gives people a place to read, discuss, connect,
     meet others and learn from different perspectives about
     building meaningful partnerships and families. It is a
     written discussion experience, not a live video or
     livestream show.
    </p>

    <p className="disclaimer">
     Wife of the Week and Husband of the Week are featured
     entertainment and discussion roles. They do not create a
     legal marriage, partnership or personal relationship.
    </p>

    <button className="primary" onClick={()=>nav(session?"dashboard":"auth")}>
     Get started <ArrowRight/>
    </button>
   </section>
  }

  {/* PUBLIC SHOW LIBRARY */}

  {page==="library"&&
   <section className="section page">
    <div className="section-kicker">THE FUNLOVESHOW ARCHIVE</div>
    <h1 className="page-title">The Show <em>Library.</em></h1>
    <p className="lead">
     Discover previous participants, campaigns and written
     discussions. Every published episode is available to read
     freely. No account or ticket is required.
    </p>

    <div className="library-intro">
     <BookOpen size={32}/>
     <div>
      <h3>Every conversation has a story.</h3>
      <p>
       Choose an episode below and open the complete discussion.
       New episodes are added after the host has completed and
       published each discussion.
      </p>
     </div>
    </div>

    {episodes.length===0?
     <div className="panel">
      <p className="muted">
       There are no published episodes yet. Please check back
       when the first discussion has been added.
      </p>
     </div>
     :
     <div className="episode-grid">
      {episodes.map(episode=>
       <article className="episode-card" key={episode.id}>
        {episode.banner_url?
         <img
          className="episode-banner"
          src={episode.banner_url}
          alt={`${episode.title} campaign banner`}
         />
         :
         <div className="episode-banner-placeholder">
          <Heart size={42}/>
          <span>FUNLOVESHOW</span>
         </div>
        }

        <div className="episode-card-content">
         <div className="section-kicker">
          {episode.episode_date?
           new Date(`${episode.episode_date}T00:00:00`).toLocaleDateString()
           :"PAST DISCUSSION"}
         </div>

         <h3>{episode.title}</h3>

         {episode.subtitle&&<p>{episode.subtitle}</p>}

         <p>
          Featured participant: <strong>{episode.participant_name}</strong>
         </p>

         {episode.summary&&<p>{episode.summary}</p>}

         <button className="primary" onClick={()=>openEpisode(episode)}>
          Read more <ArrowRight/>
         </button>
        </div>
       </article>
      )}
     </div>
    }

    <div className="library-footer">
     <p>Follow the host's personal TikTok account for new discussions.</p>
     <a href={HOST_TIKTOK} target="_blank" rel="noreferrer">
      Visit FunLoveShow on TikTok <ExternalLink size={15}/>
     </a>
    </div>
   </section>
  }

  {/* FULL EPISODE READER - PUBLIC ACCESS */}

  {page==="episode"&&
   <section className="section page">
    {!selectedEpisode?
     <div className="panel">
      <h2>Episode not selected</h2>
      <p>Please return to the Show Library and choose an episode.</p>
      <button className="primary" onClick={()=>nav("library")}>
       Back to Show Library <ArrowRight/>
      </button>
     </div>
     :
     <>
      <button className="text-button" onClick={()=>nav("library")}>
       ← Back to Show Library
      </button>

      <div className="episode-reader">
       {selectedEpisode.banner_url&&
        <img
         className="episode-reader-banner"
         src={selectedEpisode.banner_url}
         alt={`${selectedEpisode.title} campaign banner`}
        />
       }

       <div className="section-kicker">
        FUNLOVESHOW PAST DISCUSSION
       </div>

       <h1 className="page-title">{selectedEpisode.title}</h1>

       {selectedEpisode.subtitle&&
        <h2>{selectedEpisode.subtitle}</h2>
       }

       <div className="episode-meta">
        <span>
         <Users size={16}/>
         {selectedEpisode.participant_name}
        </span>
        <span>
         <CalendarDays size={16}/>
         {new Date(`${selectedEpisode.episode_date}T00:00:00`).toLocaleDateString()}
        </span>
       </div>

       {selectedEpisode.summary&&
        <div className="episode-summary">
         <h3>About this discussion</h3>
         <p>{selectedEpisode.summary}</p>
        </div>
       }

       <div className="episode-discussion">
        <h2>The discussion</h2>
        <div className="discussion-text">
         {selectedEpisode.discussion}
        </div>
       </div>

       <div className="episode-tiktok-link">
        <p>
         Continue following FunLoveShow discussions on the host's
         personal TikTok account.
        </p>
        <a href={HOST_TIKTOK} target="_blank" rel="noreferrer">
         Visit TikTok <ExternalLink size={16}/>
        </a>
       </div>
      </div>
     </>
    }
   </section>
  }

  {/* AUTHENTICATION PAGE */}

  {page==="auth"&&
   <section className="auth-wrap">
    <div className="auth-art">
     <div className="section-kicker">YOUR STORY STARTS HERE</div>
     <h2>Come as you are.<br/><em>Be part of the moment.</em></h2>
     <p>
      Create an account to manage your applications, bookings
      and payment updates.
     </p>
     <Heart size={90} fill="currentColor"/>
    </div>

    <form className="panel auth-form" onSubmit={auth}>
     <div className="section-kicker">
      {authMode==="signup"?"JOIN FUNLOVESHOW":"WELCOME BACK"}
     </div>

     <h2>{authMode==="signup"?"Create your account":"Sign in"}</h2>

     {authMode==="signup"&&
      <label>
       Full name
       <input required value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your name"/>
      </label>
     }

     <label>
      Email address
      <input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/>
     </label>

     <label>
      Password
      <input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/>
     </label>

     <button className="primary full" disabled={busy}>
      {busy?"Please wait…":authMode==="signup"?"Create account":"Sign in"}
      <ArrowRight size={16}/>
     </button>

     <button type="button" className="text-button" onClick={()=>
      setAuthMode(authMode==="signup"?"login":"signup")
     }>
      {authMode==="signup"?"Already have an account? Sign in":"New here? Create an account"}
     </button>








          <button type="button" className="text-button muted" onClick={async()=>{
      if(!email)return fail(new Error("Enter your email address first."));

      const {error}=await supabase.auth.resetPasswordForEmail(
       email,
       {redirectTo:location.origin}
      );

      if(error)fail(error);
      else flash("Password reset email requested.");
     }}>
      Forgot password?
     </button>
    </form>
   </section>
  }

  {/* CUSTOMER DASHBOARD */}

  {page==="dashboard"&&
   <section className="section page">
    <div className="dashboard-head">
     <div>
      <div className="section-kicker">YOUR PRIVATE SPACE</div>
      <h1 className="page-title">My <em>dashboard.</em></h1>
      <p>{session?.user.email}</p>
     </div>

     <div className="dashboard-actions" style={{display:"flex",gap:"12px",flexWrap:"wrap"}}>
      <button className="primary" onClick={()=>{
       setShowBookingForm(!showBookingForm);
       window.setTimeout(()=>{
        document.getElementById("dashboard-booking-form")?.scrollIntoView({behavior:"smooth",block:"start"});
       },100);
      }}>
       {showBookingForm?"Close application":"Create New Request"} <ArrowRight/>
      </button>
      <button className="secondary" onClick={()=>nav("library")}>
       <BookOpen size={16}/> Show Library
      </button>
     </div>
    </div>

    <div className="stats">
     <div>
      <span>Total requests</span>
      <b>{bookings.length}</b>
     </div>

     <div>
      <span>Verified bookings</span>
      <b>{verifiedCount}</b>
     </div>

     <div>
      <span>Awaiting verification</span>
      <b>{awaitingCount}</b>
     </div>
    </div>

    {showBookingForm&&
     <div id="dashboard-booking-form">
      <div className="section-kicker">MAKE YOUR REQUEST</div>
      <h2 className="page-title">Choose your <em>experience.</em></h2>
      {bookingForm}
     </div>
    }

    <div className="panel">
     <h2>Your bookings and applications</h2>

     {bookings.length===0?
      <p className="muted">
       No requests yet. Your journey starts with your first application.
      </p>
      :
      <div className="table-wrap">
       <table>
        <thead>
         <tr>
          <th>Service</th>
          <th>Submitted</th>
          <th>Amount</th>
          <th>Payment</th>
          <th>Application</th>
         </tr>
        </thead>

        <tbody>
         {bookings.map(b=><tr key={b.id}>
          <td>
           {b.request_type==="consultation"?"Consultation":
            b.request_type==="husband_week"?"Husband of the Week":
            "Wife of the Week"}
          </td>
          <td>{new Date(b.created_at).toLocaleDateString()}</td>
          <td>{money(b.display_amount||b.price_usd,b.currency||"USD")}</td>
          <td><span className="status">{b.payment_status}</span></td>
          <td>{b.status}</td>
         </tr>)}
        </tbody>
       </table>
      </div>
     }
    </div>

    <div className="panel verify-panel">
     <div>
      <Ticket/>
      <div>
       <h3>Verify your booking code</h3>
       <p>
        Enter the FLS booking code sent to you by the host through email.
       </p>
      </div>
     </div>

     <input
      value={verifyBooking}
      onChange={e=>setVerifyBooking(e.target.value.toUpperCase())}
      placeholder="Enter your FLS booking code"
      autoComplete="off"
     />

     <button className="primary" disabled={busy||!verifyBooking.trim()} onClick={verify}>
      {busy?"Verifying…":"Verify booking code"}
     </button>
    </div>

    <div className="panel">
     <h2>Selected participants history</h2>

     {selectedHistory.length?
      selectedHistory.map(b=>
       <p key={b.id}>
        {b.full_name} · {new Date(b.created_at).toLocaleDateString()}
       </p>
      )
      :
      <p className="muted">
       Your selected history will appear here when applicable.
      </p>
     }
    </div>

    <div className="panel">
     <h2>Account details</h2>
     <p><strong>Email:</strong> {session?.user.email}</p>
     <p><strong>Name:</strong> {profile?.full_name||fullName||"Not provided"}</p>
     <p><strong>Preferred currency:</strong> {currency}</p>
    </div>
   </section>
  }









             {/* ADMIN CONTROL ROOM */}

  {page==="admin"&&
   <section className="section page">
    <div className="section-kicker">RESTRICTED ACCESS</div>
    <h1 className="page-title">Admin <em>control room.</em></h1>

    {!isAdmin?
     <p>Administrator access required.</p>
     :
     <>
      <div className="stats">
       <div>
        <span>All requests</span>
        <b>{adminRows.length}</b>
       </div>

       <div>
        <span>Verified bookings</span>
        <b>{adminRows.filter(b=>b.payment_status==="completed").length}</b>
       </div>

       <div>
        <span>Awaiting verification</span>
        <b>{adminRows.filter(b=>b.payment_status!=="completed").length}</b>
       </div>
      </div>

      {/* BOOKING ADMINISTRATION */}

      <div className="panel">
       <h2>Applications & bookings</h2>

       <div className="table-wrap">
        <table>
         <thead>
          <tr>
           <th>Applicant</th>
           <th>Booking code</th>
           <th>Service</th>
           <th>Duration</th>
           <th>Amount</th>
           <th>Payment</th>
           <th>Status</th>
           <th>Admin actions</th>
          </tr>
         </thead>

         <tbody>
          {adminRows.map(b=><tr key={b.id}>
           <td>
            {b.full_name}
            <small>{b.tiktok_username}</small>
           </td>

           <td>{b.booking_code||"Not available"}</td>

           <td>
            {b.request_type==="consultation"?"Consultation":
             b.request_type==="husband_week"?"Husband of the Week":
             "Wife of the Week"}
           </td>

           <td>{b.duration}</td>

           <td>
            {money(
             Number(b.display_amount||b.price_usd||0),
             b.currency||"USD"
            )}
           </td>

           <td>{b.payment_status}</td>
           <td>{b.status}</td>

           <td className="actions">
            {b.payment_status==="completed"&&
             (b.request_type==="wife_week"||b.request_type==="husband_week")&&
             b.status!=="selected"&&
             <button
              className="small-btn"
              disabled={busy}
              onClick={()=>adminAction(b.id,"select-participant")}
             >
              Mark selected
             </button>
            }
           </td>
          </tr>)}
         </tbody>
        </table>
       </div>

       <button
        className="secondary"
        disabled={busy}
        onClick={()=>loadAdmin().catch(fail)}
       >
        Refresh bookings
       </button>
      </div>

      {/* SHOW LIBRARY ADMINISTRATION */}

      <div className="panel admin-library">
       <div className="admin-library-head">
        <div>
         <div className="section-kicker">PUBLISH AND MANAGE</div>
         <h2>Show Library management</h2>
         <p>
          Add completed discussions manually. Only published
          episodes appear in the public Show Library.
         </p>
        </div>

        <button
         className="primary"
         onClick={()=>{
          resetEpisodeEditor();
          setShowEpisodeEditor(true);
          window.scrollTo({top:0,behavior:"smooth"});
         }}
        >
         <Upload size={17}/> New episode
        </button>
       </div>

       {showEpisodeEditor&&
        <form className="episode-editor" onSubmit={saveEpisode}>
         <h3>
          {editingEpisode?"Edit episode":"Create a new episode"}
         </h3>

         <label>
          Episode title
          <input
           required
           value={episodeTitle}
           onChange={e=>setEpisodeTitle(e.target.value)}
           placeholder="Enter episode title"
          />
         </label>

         <label>
          Subtitle
          <input
           value={episodeSubtitle}
           onChange={e=>setEpisodeSubtitle(e.target.value)}
           placeholder="Optional subtitle"
          />
         </label>

         <label>
          Featured participant
          <input
           required
           value={episodeParticipant}
           onChange={e=>setEpisodeParticipant(e.target.value)}
           placeholder="Participant's display name"
          />
         </label>

         <label>
          Discussion date
          <input
           required
           type="date"
           value={episodeDate}
           onChange={e=>setEpisodeDate(e.target.value)}
          />
         </label>

         <label>
          Campaign banner image
          <input
           type="file"
           accept="image/*"
           onChange={e=>setEpisodeBanner(e.target.files?.[0]||null)}
          />
         </label>

         {(episodeBanner||episodeBannerUrl)&&
          <div className="episode-banner-preview">
           {episodeBanner?
            <p>Selected image: {episodeBanner.name}</p>
            :
            <img src={episodeBannerUrl} alt="Current campaign banner"/>
           }
          </div>
         }

         <label>
          Short introduction
          <textarea
           rows={4}
           value={episodeSummary}
           onChange={e=>setEpisodeSummary(e.target.value)}
           placeholder="Write a short introduction to this discussion."
          />
         </label>

         <label>
          Complete written discussion
          <textarea
           required
           rows={16}
           value={episodeDiscussion}
           onChange={e=>setEpisodeDiscussion(e.target.value)}
           placeholder="Paste the complete written discussion here. Include the host's contributions and the participant's replies."
          />
         </label>

         <label className="check">
          <input
           type="checkbox"
           checked={episodePublished}
           onChange={e=>setEpisodePublished(e.target.checked)}
          />
          Publish this episode publicly after saving.
         </label>

         <div className="episode-editor-actions">
          <button className="primary" disabled={busy}>
           {busy?"Saving…":editingEpisode?"Save changes":"Save episode"}
           <ArrowRight/>
          </button>

          <button
           type="button"
           className="secondary"
           onClick={resetEpisodeEditor}
          >
           Cancel
          </button>
         </div>
        </form>
       }

       <div className="admin-episode-list">
        <h3>Saved episodes</h3>

        {episodes.length===0?
         <p className="muted">
          No episodes have been created yet.
         </p>
         :
         episodes.map(episode=>
          <div className="admin-episode-row" key={episode.id}>
           <div className="admin-episode-info">
            {episode.banner_url?
             <img src={episode.banner_url} alt="Episode banner"/>
             :
             <div className="admin-episode-placeholder">
              <BookOpen/>
             </div>
            }

            <div>
             <strong>{episode.title}</strong>
             <span>{episode.participant_name}</span>
             <span>{episode.episode_date}</span>
             <span className="status">
              {episode.published?"Published":"Draft"}
             </span>
            </div>
           </div>

           <div className="admin-episode-actions">
            <button
             className="small-btn"
             onClick={()=>openEpisode(episode)}
            >
             <Eye size={15}/> View
            </button>

            <button
             className="small-btn"
             onClick={()=>editEpisode(episode)}
            >
             <Pencil size={15}/> Edit
            </button>

            <button
             className="small-btn"
             disabled={busy}
             onClick={()=>toggleEpisodePublished(episode)}
            >
             {episode.published?
              <><EyeOff size={15}/> Unpublish</>:
              <><Eye size={15}/> Publish</>
             }
            </button>

            <button
             className="small-btn danger-btn"
             disabled={busy}
             onClick={()=>deleteEpisode(episode.id)}
            >
             Delete
            </button>
           </div>
          </div>
         )
        }
       </div>

       <button
        className="secondary"
        disabled={busy}
        onClick={()=>loadEpisodes(true).catch(fail)}
       >
        Refresh Show Library
       </button>
      </div>
     </>
    }
   </section>
  }

  {/* WEBSITE FOOTER */}

  <footer className="footer">
   <div className="brand">
    <span className="brand-mark"><Heart fill="currentColor"/></span>
    <span>
     funlove<span className="brand-accent">show</span>
     <small>HOME OF THE FUN, SPOTLIGHT &amp; MODELING</small>
    </span>
   </div>

   <p>
    Written discussions hosted on the host's personal TikTok account.
    Applications, bookings and the Show Library are managed here.
   </p>

   <div className="footer-links">
    <a onClick={()=>nav("home")}>Home</a>
    <a onClick={()=>nav("about")}>The experience</a>
    <a onClick={()=>nav("library")}>Show Library</a>
    <a href={HOST_TIKTOK} target="_blank" rel="noreferrer">
     Follow the Host <ExternalLink size={14}/>
    </a>
   </div>

   <div className="footer-bottom">
    <span>© {new Date().getFullYear()} funloveshow</span>
    <span>Fun · Spotlight · Modeling · Respect · Responsibility</span>
   </div>
  </footer>
 </div>
  }
