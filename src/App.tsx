
import {useEffect,useMemo,useState} from "react";
import emailjs from "@emailjs/browser";
import {supabase,api,money,currencyCodes} from "./lib";
import {Heart,Sparkles,Video,CalendarDays,LogOut,Menu,X,ArrowRight,Ticket,Star,Globe2} from "lucide-react";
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
 booking_code?:string;
 preferred_date?:string;
 tiktok_username?:string;
};

const usdPrices={
 consultation:1000,
 one_day:100,
 three_days:250,
 one_week:500,
 one_month:5000
};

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

 const isAdmin=
  session?.user.email?.toLowerCase()==="leedehandsome@gmail.com";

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
 // ==========================================

 async function loadData(){
  if(!session){
   setBookings([]);
   return;
  }

  const {data,error}=await supabase
   .from("bookings")
   .select("*")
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
     .select("*")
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
  setTimeout(()=>setNotice(""),5000);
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
 // ADMIN ACTIONS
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
 // NAVIGATION
 // ==========================================

 const nav=(p:string)=>{
  setPage(p);
  setMobile(false);
  setNotice("");
  setError("");
  window.scrollTo(0,0);
 };

 // ==========================================
 // DASHBOARD COUNTS
 // ==========================================

 const selectedHistory=useMemo(
  ()=>bookings.filter(b=>b.status==="selected").slice(0,10),
  [bookings]
 );

 const verifiedCount=useMemo(
  ()=>bookings.filter(b=>b.payment_status==="completed").length,
  [bookings]
 );

 const awaitingCount=useMemo(
  ()=>bookings.filter(b=>b.payment_status!=="completed").length,
  [bookings]
 );

 // ==========================================
 // APPLICATION FORM
 // Reused inside the customer dashboard
 // ==========================================

 const bookingForm=(
  <form className="panel booking-form" onSubmit={submitBooking}>
   <div className="service-switch">
    <button type="button" className={service==="consultation"?"active":""} onClick={()=>setService("consultation")}>
     <CalendarDays/> Consultation
    </button>

    <button type="button" className={service==="wife_week"?"active":""} onClick={()=>setService("wife_week")}>
     <Heart/> Wife of the Week
    </button>
   </div>

   <div className="form-grid">
    <label>
     Full name
     <input value={fullName} onChange={e=>setFullName(e.target.value)} placeholder={profile?.full_name||"Your name"}/>
    </label>

    <label>
     Customer email
     <input type="email" required value={customerEmail} onChange={e=>setCustomerEmail(e.target.value)} placeholder="you@example.com"/>
    </label>

    <label>
     Country
     <input required value={country} onChange={e=>setCountry(e.target.value)} placeholder="Enter your country"/>
    </label>

    {service==="wife_week"&&<>
     <label>
      Package
      <select value={duration} onChange={e=>setDuration(e.target.value)}>
       <option value="one_day">1 day — $100</option>
       <option value="three_days">3 days — $250</option>
       <option value="one_week">7 days — $500</option>
       <option value="one_month">1 month — $5,000</option>
      </select>
     </label>

     <label>
      TikTok username
      <input required value={tiktok} onChange={e=>setTiktok(e.target.value)} placeholder="@yourusername"/>
     </label>
    </>}

    <label>
     Preferred currency
     <select value={currency} onChange={e=>{
      setCurrency(e.target.value);

      supabase.from("profiles").upsert({
       id:session!.user.id,
       currency:e.target.value
      }).then(({error})=>{
       if(error)console.error("Currency preference error:",error);
      });
     }}>
      {currencyCodes.map(c=><option key={c} value={c}>{c}</option>)}
     </select>
    </label>

    <label>
     Payment method
     <select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)}>
      <option value="bank_transfer">Bank transfer</option>
      <option value="dogecoin">Dogecoin (DOGE)</option>
      <option value="bnb_bep20">BNB Smart Chain (BEP-20)</option>
     </select>
    </label>

    <label>
     Preferred date
     <input type="date" value={date} onChange={e=>setDate(e.target.value)}/>
    </label>

    <label className="span-two">
     Additional details
     <textarea rows={4} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Tell us anything we should know…"/>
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

    <small>Indicative conversion only. USD is the accounting price. Payment instructions and accepted settlement currency will be confirmed privately.</small>
   </div>

   <label className="check">
    <input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>
    I confirm that my information is accurate and understand that submission does not mean selection or payment confirmation.
   </label>

   <button className="primary full" disabled={busy}>
    {busy?"Submitting…":"Send request"} <ArrowRight/>
   </button>
  </form>
 );

 return <div className="app">



  
 <div id="google_translate_element" style={{display:"none"}}/>

 <header className="topbar">
  <a className="brand" onClick={()=>nav("home")}>
   <span className="brand-mark"><Heart fill="currentColor"/></span>
   <span>funlove<span className="brand-accent">show</span><small>CONNECTIONS IN THE SPOTLIGHT</small></span>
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

 {page==="home"&&<>
  <section className="hero">
   <div className="hero-bg"/>
   <div className="hero-content">
    <div className="eyebrow"><Sparkles size={15}/> A DIFFERENT KIND OF LIVE EXPERIENCE</div>
    <h1>Where real stories<br/><em>take the spotlight.</em></h1>
    <p>Meet personalities, share moments and experience love-inspired entertainment. The real show happens live on TikTok — funloveshow is where your journey begins.</p>

    <div className="hero-actions">
     <button className="primary" onClick={()=>nav("about")}>
      Discover the experience <ArrowRight size={17}/>
     </button>
     <button className="secondary" onClick={()=>nav(session?"dashboard":"auth")}>
      Join the show
     </button>
    </div>

    <div className="hero-foot">
     <span><span className="live-dot"/> REAL PEOPLE. REAL MOMENTS.</span>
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
    <div className="floating-tag tag-a"><Star size={14}/> A moment worth sharing</div>
    <div className="floating-tag tag-b"><Video size={14}/> Live on TikTok</div>
   </div>
  </section>

  <section className="intro section">
   <div className="section-kicker">WELCOME TO FUNLOVESHOW</div>
   <h2>More than a booking.<br/><em>An experience.</em></h2>
   <p className="lead">funloveshow brings people together through personality-led entertainment, conversation and carefully hosted TikTok experiences.</p>

   <div className="feature-grid">
    <article className="feature">
     <div className="feature-icon"><Video/></div>
     <h3>The live experience</h3>
     <p>Follow the action on the host's personal TikTok account. The website is your place to discover the show and participate.</p>
    </article>

    <article className="feature">
     <div className="feature-icon"><Heart/></div>
     <h3>Wife of the Week</h3>
     <p>Apply to take part in a playful, entertainment-based series. Applications are reviewed and participants are selected by the host.</p>
    </article>

    <article className="feature">
     <div className="feature-icon"><Sparkles/></div>
     <h3>Private consultation</h3>
     <p>Book a separate consultation service with its own request, schedule and payment process.</p>
    </article>
   </div>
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

 {page==="about"&&
  <section className="section page">
   <div className="section-kicker">THE FUNLOVESHOW VISION</div>
   <h1 className="page-title">Understanding love.<br/><em>Building better partnerships.</em></h1>

   <p className="lead">
    FunLoveShow is an entertainment, educational and relationship-development community built around conversations about marriage, companionship, family life and the future of people living together.
   </p>

   <p>
    Ladies take the spotlight and have the opportunity to demonstrate their understanding of love, marriage, commitment, communication, partnership and family responsibilities. Each week, a featured participant is presented as the Wife of the Week.
   </p>

   <p>
    Every featured participant receives a husband-and-wife campaign banner featuring the host and the lady taking part. The banner introduces the campaign, while the actual show is a written exchange of discussions between the host and the featured lady. The discussion is presented for everyone to read, follow and participate in through comments.
   </p>

   <div className="about-panels">
    <div>
     <h3>01 / The spotlight</h3>
     <p>Meet the Wife of the Week and discover her thoughts, values and understanding of marriage and family life.</p>
    </div>

    <div>
     <h3>02 / The discussion</h3>
     <p>Read the written exchange between the host and the featured participant. Follow the conversation and contribute your own perspective.</p>
    </div>

    <div>
     <h3>03 / Real questions</h3>
     <p>Explore questions about one wife and one husband versus polygamy, having children before marriage, commitment, communication and family responsibility.</p>
    </div>

    <div>
     <h3>04 / A learning community</h3>
     <p>Different experiences and opinions can be shared respectfully. The aim is to encourage understanding, discussion, connection and learning without forcing everyone to reach the same conclusion.</p>
    </div>
   </div>

   <p>
    FunLoveShow gives people a place to read, discuss, connect, meet others and learn from different perspectives about building meaningful partnerships and families. It is a written discussion experience, not a live video or live-stream show.
   </p>

   <p className="disclaimer">
    Wife of the Week is a featured entertainment and discussion role. It does not create a legal marriage, partnership or personal relationship.
   </p>

   <button className="primary" onClick={()=>nav(session?"dashboard":"auth")}>
    Get started <ArrowRight/>
   </button>
  </section>
 }

 {page==="auth"&&
  <section className="auth-wrap">
   <div className="auth-art">
    <div className="section-kicker">YOUR STORY STARTS HERE</div>
    <h2>Come as you are.<br/><em>Be part of the moment.</em></h2>
    <p>Create an account to manage your applications, bookings and payment updates.</p>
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

 {page==="dashboard"&&
  <section className="section page">
   <div className="dashboard-head">
    <div>
     <div className="section-kicker">YOUR PRIVATE SPACE</div>
     <h1 className="page-title">My <em>dashboard.</em></h1>
     <p>{session?.user.email}</p>
    </div>

    <button className="primary" onClick={()=>{
     setShowBookingForm(!showBookingForm);
     window.setTimeout(()=>{
      document.getElementById("dashboard-booking-form")?.scrollIntoView({
       behavior:"smooth",
       block:"start"
      });
     },100);
    }}>
     {showBookingForm?"Close application":"New request"} <ArrowRight/>
    </button>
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
     <p className="muted">No requests yet. Your journey starts with your first application.</p>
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
         <td>{b.request_type==="consultation"?"Consultation":"Wife of the Week"}</td>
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
      <p>Enter the FLS booking code sent to you by the host through email.</p>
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
     <p className="muted">Your selected history will appear here when applicable.</p>
    }
   </div>
  </section>
 }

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
          <td>{b.request_type}</td>
          <td>{b.duration}</td>
          <td>{money(Number(b.display_amount||b.price_usd||0),b.currency||"USD")}</td>
          <td>{b.payment_status}</td>
          <td>{b.status}</td>

          <td className="actions">
           {b.payment_status==="completed"&&b.request_type==="wife_week"&&
            <button className="small-btn" onClick={()=>adminAction(b.id,"select-participant")}>
             Mark selected
            </button>
           }
          </td>
         </tr>)}
        </tbody>
       </table>
      </div>
     </div>
    </>
   }
  </section>
 }

 <footer className="footer">
  <div className="brand">
   <span className="brand-mark"><Heart fill="currentColor"/></span>
   <span>funlove<span className="brand-accent">show</span><small>CONNECTIONS IN THE SPOTLIGHT</small></span>
  </div>

  <p>Entertainment hosted on TikTok. Applications and bookings managed here.</p>

  <div className="footer-bottom">
   <span>© {new Date().getFullYear()} funloveshow</span>
   <span>Respect · Transparency · Entertainment</span>
  </div>
 </footer>
 </div>
}
