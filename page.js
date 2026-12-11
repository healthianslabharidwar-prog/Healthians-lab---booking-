"use client";
import { useMemo, useState } from "react";
import { TESTS, WHATSAPP_NUMBER, LAB_NAME } from "../lib/config";

const SLOTS = ["सुबह 6–8 (फास्टिंग के लिए बेहतर)", "सुबह 8–10", "सुबह 10–12", "दोपहर 12–3", "शाम 3–6"];

export default function Page() {
  const [f, setF] = useState({ name: "", age: "", mobile: "", address: "", landmark: "", date: "", slot: SLOTS[0] });
  const [selected, setSelected] = useState([]);
  const [query, setQuery] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [ai, setAi] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);
  const [bookingId, setBookingId] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const shown = useMemo(() => TESTS.filter((t) => t.name.toLowerCase().includes(query.toLowerCase())), [query]);
  const today = new Date().toISOString().slice(0, 10);

  async function askAI() {
    setAiError(""); setAi(null); setAiLoading(true);
    try {
      const r = await fetch("/api/suggest", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symptoms, age: f.age }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "त्रुटि");
      setAi(d);
    } catch (e) { setAiError(e.message); }
    setAiLoading(false);
  }

  function validate() {
    const e = {};
    if (f.name.trim().length < 2) e.name = "पूरा नाम लिखें";
    const a = Number(f.age); if (!a || a < 1 || a > 120) e.age = "सही उम्र लिखें";
    if (!/^[6-9]\d{9}$/.test(f.mobile)) e.mobile = "10 अंकों का सही मोबाइल नंबर लिखें";
    if (f.address.trim().length < 8) e.address = "हरिद्वार का पूरा पता लिखें";
    if (!f.date) e.date = "तारीख चुनें";
    if (selected.length === 0) e.tests = "कम से कम एक टेस्ट/पैकेज चुनें";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  const rs = (n) => "₹" + n.toLocaleString("en-IN");
  const picked = selected.map((id) => TESTS.find((t) => t.id === id));
  const allPriced = picked.length > 0 && picked.every((t) => t.price > 0);
  const total = picked.reduce((s, t) => s + (t.price || 0), 0);

  const message = () => {
    const names = picked.map((t) => "• " + t.name + (t.price > 0 ? " – " + rs(t.price) : "")).join("\n");
    return `*नई ब्लड टेस्ट बुकिंग – ${LAB_NAME}*\n` + (bookingId ? `*बुकिंग ID:* ${bookingId}\n` : "") + "\n" +
      `*नाम:* ${f.name}\n*उम्र:* ${f.age} साल\n*मोबाइल:* ${f.mobile}\n` +
      `*पता:* ${f.address}, हरिद्वार${f.landmark ? "\n*लैंडमार्क:* " + f.landmark : ""}\n` +
      `*तारीख:* ${f.date}\n*समय:* ${f.slot}\n\n*टेस्ट/पैकेज:*\n${names}` +
      (allPriced ? `\n\n*कुल अनुमानित रेट:* ${rs(total)}` : "");
  };
  const waLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(done ? message() : "")}`;

  async function submit(e) {
    e.preventDefault();
    if (!validate()) return;
    const id = "HB" + Date.now().toString().slice(-7);
    setBookingId(id);
    setSaving(true);
    try { // Google Sheet में सेव; फेल हो तो भी WhatsApp वाला स्टेप चलता रहेगा
      await fetch("/api/book", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...f, tests: picked.map((t) => t.name).join(", "), total: allPriced ? total : "" }),
      });
    } catch (_) {}
    setSaving(false);
    setDone(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (done)
    return (
      <>
        <header><span className="badge">बुकिंग तैयार ✓</span><h1>लगभग हो गया! ID: {bookingId}</h1><p>नीचे बटन दबाकर डिटेल WhatsApp पर भेजें</p></header>
        <main>
          <div className="card">
            <h2>आपकी बुकिंग डिटेल</h2>
            <div className="summary">{message().replace(/\*/g, "")}</div>
            <p className="small">बुकिंग तब कन्फर्म मानी जाएगी जब आप WhatsApp पर यह मैसेज भेज देंगे। हमारी टीम आपको कन्फर्म करेगी।</p>
            <a className="btn wa" style={{ display: "block", textAlign: "center", textDecoration: "none", marginTop: 12 }}
               href={waLink} target="_blank" rel="noopener noreferrer">WhatsApp पर भेजें</a>
            <button className="btn" style={{ marginTop: 10, background: "#fff", color: "#0f766e", border: "1.5px solid #0f766e" }}
                    onClick={() => setDone(false)}>डिटेल बदलें</button>
          </div>
        </main>
      </>
    );

  return (
    <>
      <header>
        <span className="badge">हरिद्वार • घर बैठे सैंपल कलेक्शन</span>
        <h1>{LAB_NAME}</h1>
        <p>ब्लड टेस्ट बुक करें – आसान, तेज़, भरोसेमंद</p>
      </header>
      <main>
        <form onSubmit={submit} noValidate>
          <div className="card">
            <h2>1. मरीज़ की जानकारी</h2>
            <label>मरीज़ का नाम</label>
            <input value={f.name} onChange={set("name")} placeholder="जैसे: राहुल शर्मा" autoComplete="name" />
            {errors.name && <div className="err">{errors.name}</div>}
            <div className="row">
              <div><label>उम्र</label>
                <input type="number" inputMode="numeric" value={f.age} onChange={set("age")} placeholder="35" />
                {errors.age && <div className="err">{errors.age}</div>}</div>
              <div><label>मोबाइल नंबर</label>
                <input type="tel" inputMode="numeric" maxLength={10} value={f.mobile}
                       onChange={(e) => setF({ ...f, mobile: e.target.value.replace(/\D/g, "") })} placeholder="98XXXXXXXX" autoComplete="tel" />
                {errors.mobile && <div className="err">{errors.mobile}</div>}</div>
            </div>
            <label>हरिद्वार का पता</label>
            <textarea rows={3} value={f.address} onChange={set("address")} placeholder="मकान नं., गली, मोहल्ला/कॉलोनी (जैसे: ज्वालापुर, BHEL, कनखल...)" />
            {errors.address && <div className="err">{errors.address}</div>}
            <label>लैंडमार्क (वैकल्पिक)</label>
            <input value={f.landmark} onChange={set("landmark")} placeholder="जैसे: मंदिर/स्कूल के पास" />
            <div className="row">
              <div><label>सैंपल की तारीख</label>
                <input type="date" min={today} value={f.date} onChange={set("date")} />
                {errors.date && <div className="err">{errors.date}</div>}</div>
              <div><label>समय</label>
                <select value={f.slot} onChange={set("slot")}>{SLOTS.map((s) => <option key={s}>{s}</option>)}</select></div>
            </div>
          </div>

          <div className="card">
            <h2>2. AI हेल्थ असिस्टेंट</h2>
            <p className="small" style={{ marginTop: 0 }}>अपनी समस्या लिखें, AI सही टेस्ट सुझाएगा (यह डॉक्टर की सलाह का विकल्प नहीं है)।</p>
            <textarea rows={3} value={symptoms} onChange={(e) => setSymptoms(e.target.value)}
                      placeholder="जैसे: बहुत थकान रहती है, बाल झड़ रहे हैं, शुगर की फैमिली हिस्ट्री है..." />
            <button type="button" className="btn orange" style={{ marginTop: 10 }} onClick={askAI}
                    disabled={aiLoading || symptoms.trim().length < 3}>{aiLoading ? "सोच रहा हूँ..." : "सही टेस्ट सुझाओ"}</button>
            {aiError && <div className="err">{aiError}</div>}
            {ai && (
              <div className="ai">
                <div>{ai.reason}</div>
                <div className="chips">
                  {ai.ids.map((id) => {
                    const t = TESTS.find((x) => x.id === id);
                    return <button type="button" key={id} className={"chip " + (selected.includes(id) ? "on" : "")} onClick={() => toggle(id)}>
                      {selected.includes(id) ? "✓ " : "+ "}{t.name}{t.price > 0 ? " • " + rs(t.price) : ""}</button>;
                  })}
                </div>
                {ai.note && <div className="small">⚠️ {ai.note}</div>}
              </div>
            )}
          </div>

          <div className="card">
            <h2>3. टेस्ट / पैकेज चुनें</h2>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="टेस्ट खोजें (जैसे: थायरॉइड)" />
            <div className="chips">
              {shown.map((t) => (
                <button type="button" key={t.id} className={"chip " + (t.type === "पैकेज" ? "pkg " : "") + (selected.includes(t.id) ? "on" : "")} onClick={() => toggle(t.id)}>
                  {t.name}{t.price > 0 ? " • " + rs(t.price) : ""}</button>
              ))}
            </div>
            {errors.tests && <div className="err">{errors.tests}</div>}
            <p className="small">चुने हुए: {selected.length}</p>
          </div>

          {allPriced && <p className="small" style={{ textAlign: "center" }}>कुल अनुमानित रेट: <b>{rs(total)}</b></p>}
          <button className="btn" type="submit" disabled={saving}>{saving ? "सेव हो रहा है..." : "बुकिंग सबमिट करें"}</button>
        </form>
      </main>
    </>
  );
}
