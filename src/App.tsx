import {useEffect,useMemo,useState} from "react";
import emailjs from "@emailjs/browser";
import {supabase,api,money,currencyCodes} from "./lib";
import {Heart, Sparkles, Video, CalendarDays, ShieldCheck, UserRound, LogOut, Menu, X, ArrowRight, CheckCircle2, Clock3, Ticket, Wallet, LayoutDashboard, Star, Globe2} from "lucide-react";
import type {Session} from "@supabase/supabase-js";
type Booking = {
  id: string;
  full_name: string;
  request_type: string;
  duration: string;
  status: string;
  payment_status: string;
  created_at: string;
  price_usd: number;
  currency: string;
  display_amount: number;
  booking_code?: string;
  preferred_date?: string;
  tiktok_username?: string;
};

const usdPrices={consultation:1000,one_day:100,three_days:250,one_week:500,one_month:5000};
const durationLabel:Record<string,string>={one_day:"1 day",three_days:"3 days",one_week:"7 days",one_month:"1 month"};
export default function App(){
 const [session,setSession]=useState<Session|null>(null),[page,setPage]=useState("home"),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState(""),[mobile,setMobile]=useState(false),[profile,setProfile]=useState<any>(null),[bookings,setBookings]=useState<Booking[]>([]),[currency,setCurrency]=useState("USD"),[rates,setRates]=useState<Record<string,number>>({USD:1}),[authMode,setAuthMode]=useState<"login"|"signup">("signup"),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[fullName,setFullName]=useState(""),[customerEmail,setCustomerEmail]=useState(""),[service,setService]=useState("consultation"),[duration,setDuration]=useState("one_day"),[country,setCountry]=useState(""),[tiktok,setTiktok]=useState(""),[date,setDate]=useState(""),[message,setMessage]=useState(""),[paymentMethod,setPaymentMethod]=useState("bank_transfer"),[consent,setConsent]=useState(false),[adminRows,setAdminRows]=useState<any[]>([]),[ticket,setTicket]=useState(""),[verifyBooking,setVerifyBooking]=useState("");
 const isAdmin=session?.user.email?.toLowerCase()==="leedehandsome@gmail.com";
 const price=service==="consultation"?usdPrices.consultation:usdPrices[duration as keyof typeof usdPrices];
 const amount=price*(rates[currency]||1);
 useEffect(()=>{supabase.auth.getSession().then(({data})=>setSession(data.session));const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>subscription.unsubscribe()},[]);
 useEffect(()=>{if(!session){setBookings([]);return} loadData()},[session]);
 useEffect(()=>{if(!session)return;supabase.from("profiles").select("*").eq("id",session.user.id).maybeSingle().then(({data})=>{if(data){setProfile(data);setCurrency(data.currency||"USD")}})},[session]);
 useEffect(()=>{fetch("https://open.er-api.com/v6/latest/USD").then(r=>r.json()).then(d=>{if(d.rates)setRates({USD:1,...d.rates})}).catch(()=>{})},[]);
 async function loadData(){const {data}=await supabase.from("bookings").select("*").order("created_at",{ascending:false});setBookings(data||[])}
 function flash(s:string){setNotice(s);setError("");setTimeout(()=>setNotice(""),5000)}
 function fail(e:any){setError(e.message||"Something went wrong.");setNotice("")}
 async function auth(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");try{if(authMode==="signup"){const {error}=await supabase.auth.signUp({email,password,options:{data:{full_name:fullName}}});if(error)throw error;flash("Account created. Check your email to verify your address before signing in.");setAuthMode("login")}else{const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;setPage("dashboard")}}catch(e){fail(e)}finally{setBusy(false)}}


async function submitBooking(e: React.FormEvent) {
  e.preventDefault();

  if (!session) {
    setPage("auth");
    return;
  }

  if (!consent) {
    return fail(
      new Error("Please confirm the application declaration.")
    );
  }

  if (!customerEmail.trim()) {
    return fail(
      new Error("Please enter your email address.")
    );
  }

  setBusy(true);
  setError("");

  try {
    // First, save the booking in Supabase.
    const bookingResult = await api(
      "create-booking",
      session.access_token,
      {
        request_type: service,
        duration:
          service === "consultation"
            ? "consultation"
            : duration,
        payment_method: paymentMethod,
        consent: true,
        full_name:
          fullName ||
          session.user.user_metadata.full_name ||
          "",
        country,
        tiktok_username: tiktok,
        preferred_date: date || "",
        message,
        currency: "USD",
        exchange_rate: 1,
        display_amount: undefined
      }
    );

    const bookingCode =
      bookingResult.booking_code ||
      bookingResult.booking?.booking_code;

    if (!bookingCode) {
      throw new Error(
        "Booking was saved, but the booking code was not returned."
      );
    }

    const booking = bookingResult.booking;

    // Next, send the booking details by email.
    try {
      const result = await emailjs.send(
        "service_uipkkoi",
        "template_ucdzebp",
        {
          full_name:
            fullName ||
            session.user.user_metadata.full_name ||
            "",
          customer_email: customerEmail.trim(),
          country,
          tiktok_username: tiktok,
          request_type: service,
          duration:
            service === "consultation"
              ? "consultation"
              : duration,
          preferred_date: date || "",
          payment_method: paymentMethod,
          message,
          consent: "Confirmed",
          booking_code: bookingCode,
          selected_amount: money(
            Number(booking?.display_amount || booking?.price_usd || 0),
            booking?.currency || "USD"
          )
        },
        "gmR2WCIcV7ImtwHKB"
      );

      if (result.status !== 200) {
        throw new Error("Email submission failed.");
      }
    } catch (emailError: any) {
      console.error("EmailJS error:", emailError);

      flash(
        "Your booking was saved. Booking code: " +
        bookingCode +
        ". However, the notification email could not be sent."
      );

      return;
    }

async function submitBooking(e: React.FormEvent) {
  e.preventDefault();

  if (!session) {
    setPage("auth");
    return;
  }

  if (!consent) {
    return fail(new Error("Please confirm the application declaration."));
  }

  if (!customerEmail.trim()) {
    return fail(new Error("Please enter your email address."));
  }

  setBusy(true);
  setError("");

  try {
    const bookingResult = await api(
      "create-booking",
      session.access_token,
      {
        request_type: service,
        duration: service === "consultation" ? "consultation" : duration,
        payment_method: paymentMethod,
        consent: true,
        full_name: fullName || session.user.user_metadata.full_name || "",
        country,
        tiktok_username: tiktok,
        preferred_date: date || "",
        message,
        currency,
        exchange_rate: rates[currency] || 1,
        display_amount: amount
      }
    );


async function submitBooking(e: React.FormEvent) {
  e.preventDefault();

  if (!session) {
    setPage("auth");
    return;
  }

  if (!consent) {
    return fail(new Error("Please confirm the application declaration."));
  }

  if (!customerEmail.trim()) {
    return fail(new Error("Please enter your email address."));
  }

  setBusy(true);
  setError("");

  try {
    const bookingResult = await api(
      "create-booking",
      session.access_token,
      {
        request_type: service,
        duration: service === "consultation" ? "consultation" : duration,
        payment_method: paymentMethod,
        consent: true,
        full_name: fullName || session.user.user_metadata.full_name || "",
        country,
        tiktok_username: tiktok,
        preferred_date: date || "",
        message,
        currency,
        exchange_rate: rates[currency] || 1,
        display_amount: amount
      }
    );

    const bookingCode =
      bookingResult.booking_code ||
      bookingResult.booking?.booking_code ||
      bookingResult.reference;

    if (!bookingCode) {
      throw new Error("Booking reference was not returned by the server.");
    }

    const booking = bookingResult.booking || {};

    try {
      const result = await emailjs.send(
        "service_uipkkoi",
        "template_ucdzebp",
        {
          full_name: fullName || session.user.user_metadata.full_name || "",
          customer_email: customerEmail.trim(),
          country,
          tiktok_username: tiktok,
          request_type: service,
          duration: service === "consultation" ? "consultation" : duration,
          preferred_date: date || "",
          payment_method: paymentMethod,
          message,
          consent: "Confirmed",
          booking_code: bookingCode,
          selected_amount: money(
            Number(booking.display_amount ?? amount),
            booking.currency || currency
          )
        },
        "gmR2WCIcV7ImtwHKB"
      );

      if (result.status !== 200) {
        throw new Error("Email submission failed.");
      }

    } catch (emailError) {
      console.error("EmailJS error:", emailError);

      flash(
        "Booking saved. Reference: " + bookingCode +
        ". However, notification email failed."
      );
      return;
    }

    flash(
      "Your application has been submitted successfully. Booking code: " +
      bookingCode
    );

    setConsent(false);
    setMessage("");
    setDate("");
    setTiktok("");
    setCustomerEmail("");
    setPage("home");

  } catch (e: any) {
    console.error("Booking error:", e);
    fail(new Error(
      e?.message || "Booking could not be submitted. Please try again."
    ));
  } finally {
    setBusy(false);
  }
}
    

 
async function reportPayment(id:string){setBusy(true);try{const {error}=await supabase.rpc("report_payment",{p_booking_id:id});if(error)throw error;await loadData();flash("Payment report submitted. Please wait for manual verification.")}catch(e){fail(e)}finally{setBusy(false)}}
async function verify(){setBusy(true);try{const d=await api("verify-ticket",session!.access_token,{booking_id:verifyBooking,code:ticket});flash(d.message||"Ticket verified.");setTicket("");await loadData()}catch(e){fail(e)}finally{setBusy(false)}}


async function adminAction(id:string,action:string){
  setBusy(true);
  try{
    const d=await api(
      action,
      session!.access_token,
      {booking_id:id}
    );

    if(d.ticket_code){
      flash(
        `Private payment ticket created. Send this code to the customer: ${d.ticket_code}`
      );
    }else{
      flash(d.message||"Updated.");
    }

    await loadAdmin();
    await loadData();
  }catch(e){
    fail(e);
  }finally{
    setBusy(false);
  }
}

async function loadAdmin(){const data=await api("admin-list",session!.access_token,{});setAdminRows(data.bookings||[])}
useEffect(()=>{if(isAdmin&&page==="admin")loadAdmin().catch(fail)},[page,isAdmin]);
const nav=(p:string)=>{setPage(p);setMobile(false);setNotice("");setError("");window.scrollTo(0,0)};
const selectedHistory=useMemo(()=>bookings.filter(b=>b.status==="selected").slice(0,10),[bookings]);

return <div className="app">
<header className="topbar"><a className="brand" onClick={()=>nav("home")}><span className="brand-mark"><Heart fill="currentColor"/></span><span>funlove<span className="brand-accent">show</span><small>CONNECTIONS IN THE SPOTLIGHT</small></span></a><button className="mobile-toggle" onClick={()=>setMobile(!mobile)}>{mobile?<X/>:<Menu/>}</button><nav className={mobile?"nav open":"nav"}><a onClick={()=>nav("home")}>Home</a><a onClick={()=>nav("about")}>The experience</a><a onClick={()=>nav("booking")}>Apply / Book</a>{session?<><a onClick={()=>nav("dashboard")}>My dashboard</a>{isAdmin&&<a onClick={()=>nav("admin")}>Admin</a>}<button className="nav-cta" onClick={async()=>{await supabase.auth.signOut();nav("home")}}>Sign out <LogOut size={15}/></button></>:<button className="nav-cta" onClick={()=>nav("auth")}>Sign in <ArrowRight size={15}/></button>}</nav></header>

{(notice||error)&&<div className={error?"alert error":"alert success"}>{error||notice}<button onClick={()=>{setError("");setNotice("")}}>×</button></div>}

{page==="home"&&<><section className="hero"><div className="hero-bg"/><div className="hero-content"><div className="eyebrow"><Sparkles size={15}/> A DIFFERENT KIND OF LIVE EXPERIENCE</div><h1>Where real stories<br/><em>take the spotlight.</em></h1><p>Meet personalities, share moments and experience love-inspired entertainment. The real show happens live on TikTok — funloveshow is where your journey begins.</p><div className="hero-actions"><button className="primary" onClick={()=>nav("about")}>Discover the experience <ArrowRight size={17}/></button><button className="secondary" onClick={()=>nav(session?"booking":"auth")}>Join the show</button></div><div className="hero-foot"><span><span className="live-dot"/> REAL PEOPLE. REAL MOMENTS.</span><span>HOSTED ON TIKTOK</span></div></div><div className="hero-side"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-heart"><Heart fill="currentColor" size={76}/><span>YOUR STORY<br/>STARTS HERE</span></div><div className="floating-tag tag-a"><Star size={14}/> A moment worth sharing</div><div className="floating-tag tag-b"><Video size={14}/> Live on TikTok</div></div></section><section className="intro section"><div className="section-kicker">WELCOME TO FUNLOVESHOW</div><h2>More than a booking.<br/><em>An experience.</em></h2><p className="lead">funloveshow brings people together through personality-led entertainment, conversation and carefully hosted TikTok experiences.</p><div className="feature-grid"><article className="feature"><div className="feature-icon"><Video/></div><h3>The live experience</h3><p>Follow the action on the host's personal TikTok account. The website is your place to discover the show and participate.</p></article><article className="feature"><div className="feature-icon"><Heart/></div><h3>Wife of the Week</h3><p>Apply to take part in a playful, entertainment-based series. Applications are reviewed and participants are selected by the host.</p></article><article className="feature"><div className="feature-icon"><Sparkles/></div><h3>Private consultation</h3><p>Book a separate consultation service with its own request, schedule and payment process.</p></article></div></section><section className="cta-band"><div><div className="section-kicker">READY WHEN YOU ARE</div><h2>Your next chapter<br/>could start here.</h2></div><button className="primary" onClick={()=>nav(session?"booking":"auth")}>Create your account <ArrowRight/></button></section></>}

{page==="about"&&<section className="section page"><div className="section-kicker">THE FUNLOVESHOW EXPERIENCE</div><h1 className="page-title">Stories unfold.<br/><em>Connections come alive.</em></h1><p className="lead">funloveshow is an entertainment and participation platform. Applications and consultations happen here; selected show moments are hosted on TikTok by the account owner.</p><div className="about-panels"><div><h3>01 / Discover</h3><p>Learn about the formats, participation rules and opportunities.</p></div><div><h3>02 / Apply</h3><p>Create an account and submit a consultation request or Wife of the Week application.</p></div><div><h3>03 / Verify</h3><p>Follow the manual payment process. A private ticket code confirms payment only after the host verifies receipt.</p></div><div><h3>04 / Experience</h3><p>Follow announcements and selected show appearances on the host's TikTok account.</p></div></div><p className="disclaimer">Wife of the Week is an entertainment role and does not create a legal marriage, partnership or personal relationship.</p><button className="primary" onClick={()=>nav(session?"booking":"auth")}>Get started <ArrowRight/></button></section>}

{page==="auth"&&<section className="auth-wrap"><div className="auth-art"><div className="section-kicker">YOUR STORY STARTS HERE</div><h2>Come as you are.<br/><em>Be part of the moment.</em></h2><p>Create an account to manage your applications, bookings and payment updates.</p><Heart size={90} fill="currentColor"/></div><form className="panel auth-form" onSubmit={auth}><div className="section-kicker">{authMode==="signup"?"JOIN FUNLOVESHOW":"WELCOME BACK"}</div><h2>{authMode==="signup"?"Create your account":"Sign in"}</h2>{authMode==="signup"&&<label>Full name<input required value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your name"/></label>}<label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label><button className="primary full" disabled={busy}>{busy?"Please wait…":authMode==="signup"?"Create account":"Sign in"} <ArrowRight size={16}/></button><button type="button" className="text-button" onClick={()=>setAuthMode(authMode==="signup"?"login":"signup")}>{authMode==="signup"?"Already have an account? Sign in":"New here? Create an account"}</button><button type="button" className="text-button muted" onClick={async()=>{if(!email)return fail(new Error("Enter your email address first."));const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.origin});if(error)fail(error);else flash("Password reset email requested.")}}>Forgot password?</button></form></section>}

{page==="booking"&&<section className="section page"><div className="section-kicker">MAKE YOUR REQUEST</div><h1 className="page-title">Choose your <em>experience.</em></h1>{!session?<div className="panel"><p>You need an account to submit a request.</p><button className="primary" onClick={()=>nav("auth")}>Sign in or register <ArrowRight/></button></div>:<form className="panel booking-form" onSubmit={submitBooking}><div className="service-switch"><button type="button" className={service==="consultation"?"active":""} onClick={()=>setService("consultation")}><CalendarDays/> Consultation</button><button type="button" className={service==="wife_week"?"active":""} onClick={()=>setService("wife_week")}><Heart/> Wife of the Week</button></div><div className="form-grid">
<label>Full name<input value={fullName} onChange={e=>setFullName(e.target.value)} placeholder={profile?.full_name||"Your name"}/></label>
<label>Customer email<input type="email" required value={customerEmail} onChange={e=>setCustomerEmail(e.target.value)} placeholder="you@example.com"/></label>
<label>Country<input required value={country} onChange={e=>setCountry(e.target.value)} placeholder="Enter your country"/></label>
{service==="wife_week"&&<><label>Package<select value={duration} onChange={e=>setDuration(e.target.value)}><option value="one_day">1 day — $100</option><option value="three_days">3 days — $250</option><option value="one_week">7 days — $500</option><option value="one_month">1 month — $5,000</option></select></label><label>TikTok username<input required value={tiktok} onChange={e=>setTiktok(e.target.value)} placeholder="@yourusername"/></label></>}
<label>Preferred currency<select value={currency} onChange={e=>{setCurrency(e.target.value);supabase.from("profiles").upsert({id:session.user.id,currency:e.target.value})}}>{currencyCodes.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
<label>Payment method<select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)}><option value="bank_transfer">Bank transfer</option><option value="dogecoin">Dogecoin (DOGE)</option><option value="bnb_bep20">BNB Smart Chain (BEP-20)</option></select></label>
<label>Preferred date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
<label className="span-two">Additional details<textarea rows={4} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Tell us anything we should know…"/></label>
</div><div className="price-summary"><div><span>Price in USD</span><strong>{money(price,"USD")}</strong></div><div><span>Estimated display amount</span><strong>{money(amount,currency)}</strong></div><small>Indicative conversion only. USD is the accounting price. Payment instructions and accepted settlement currency will be confirmed privately.</small></div><label className="check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I confirm that my information is accurate and understand that submission does not mean selection or payment confirmation.</label><button className="primary full" disabled={busy}>{busy?"Submitting…":"Send request"} <ArrowRight/></button></form>}</section>}

{page==="dashboard"&&<section className="section page"><div className="dashboard-head"><div><div className="section-kicker">YOUR PRIVATE SPACE</div><h1 className="page-title">My <em>dashboard.</em></h1><p>{session?.user.email}</p></div><button className="secondary" onClick={()=>nav("booking")}>New request <ArrowRight/></button></div><div className="stats"><div><span>Total requests</span><b>{bookings.length}</b></div><div><span>Payments reported</span><b>{bookings.filter(b=>b.payment_status==="reported").length}</b></div><div><span>Payments completed</span><b>{bookings.filter(b=>b.payment_status==="completed").length}</b></div></div><div className="panel"><h2>Your bookings and applications</h2>{bookings.length===0?<p className="muted">No requests yet. Your journey starts with your first application.</p>:<div className="table-wrap"><table><thead><tr><th>Service</th><th>Submitted</th><th>Amount</th><th>Payment</th><th>Application</th><th>Action</th></tr></thead><tbody>{bookings.map(b=><tr key={b.id}><td>{b.request_type==="consultation"?"Consultation":"Wife of the Week"}</td><td>{new Date(b.created_at).toLocaleDateString()}</td><td>{money(b.display_amount||b.price_usd,b.currency||"USD")}</td><td><span className="status">{b.payment_status}</span></td><td>{b.status}</td><td>{b.payment_status==="not_paid"?<button className="small-btn" onClick={()=>reportPayment(b.id)}>Report payment</button>:<span>—</span>}</td></tr>)}</tbody></table></div>}</div><div className="panel verify-panel"><div><Ticket/><div><h3>Verify a payment ticket</h3><p>Enter the private code supplied by the administrator after payment is manually confirmed.</p></div></div><input value={verifyBooking} onChange={e=>setVerifyBooking(e.target.value)} placeholder="Booking reference (full ID)"/><input value={ticket} onChange={e=>setTicket(e.target.value)} placeholder="Ticket code"/><button className="primary" disabled={busy||!ticket||!verifyBooking} onClick={verify}>Verify ticket</button></div><div className="panel"><h2>Selected participants history</h2>{selectedHistory.length?selectedHistory.map(b=><p key={b.id}>{b.full_name} · {new Date(b.created_at).toLocaleDateString()}</p>):<p className="muted">Your selected history will appear here when applicable.</p>}</div></section>}


{page==="admin"&&<section className="section page">
<div className="section-kicker">RESTRICTED ACCESS</div>
<h1 className="page-title">Admin <em>control room.</em></h1>

{!isAdmin?<p>Administrator access required.</p>:<>
<div className="stats">
<div><span>All requests</span><b>{adminRows.length}</b></div>
<div><span>Awaiting payment review</span><b>{adminRows.filter(b=>b.payment_status==="reported").length}</b></div>
<div><span>Completed payments</span><b>{adminRows.filter(b=>b.payment_status==="completed").length}</b></div>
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
{b.payment_status==="reported"&&
<button className="small-btn" onClick={()=>adminAction(b.id,"issue-ticket")}>
Verify received & issue code
</button>}

{b.payment_status==="completed"&&b.request_type==="wife_week"&&
<button className="small-btn" onClick={()=>adminAction(b.id,"select-participant")}>
Mark selected
</button>}
</td>
</tr>)}
</tbody>
</table>
</div>
</div>
</>}
</section>}

<footer className="footer"><div className="brand"><span className="brand-mark"><Heart fill="currentColor"/></span><span>funlove<span className="brand-accent">show</span><small>CONNECTIONS IN THE SPOTLIGHT</small></span></div><p>Entertainment hosted on TikTok. Applications and bookings managed here.</p><div className="footer-bottom"><span>© {new Date().getFullYear()} funloveshow</span><span>Respect · Transparency · Entertainment</span></div></footer>
</div>
}

