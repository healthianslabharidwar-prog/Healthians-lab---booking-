import { TESTS } from "../../../lib/config";

export async function POST(req) {
  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key) return Response.json({ error: "सर्वर पर GEMINI_API_KEY सेट नहीं है।" }, { status: 500 });

    const { symptoms, age } = await req.json();
    const text = String(symptoms || "").slice(0, 600).trim();
    if (text.length < 3) return Response.json({ error: "कृपया अपनी समस्या लिखें।" }, { status: 400 });

    const catalog = TESTS.map((t) => `${t.id}: ${t.name}`).join("\n");
    const prompt = `तुम Healthians Lab Haridwar के AI हेल्थ असिस्टेंट हो। मरीज़ की उम्र: ${age || "पता नहीं"}।
मरीज़ की समस्या: """${text}"""

नीचे दी गई लिस्ट में से ही 1 से 5 सबसे उपयुक्त टेस्ट/पैकेज चुनो (सिर्फ़ id इस्तेमाल करो):
${catalog}

सिर्फ़ यह JSON लौटाओ:
{"ids":["..."],"reason":"2-3 सरल हिंदी वाक्यों में कारण","note":"एक छोटी सलाह"}
नियम: बीमारी का डायग्नोसिस मत करो, दवाई मत बताओ। reason में बताओ कि ये जाँचें क्यों मदद कर सकती हैं। note में लिखो कि सही इलाज के लिए डॉक्टर से सलाह ज़रूर लें। गंभीर लक्षण (सीने में दर्द, साँस लेने में तकलीफ़ आदि) हों तो तुरंत डॉक्टर/इमरजेंसी के लिए कहो।`;

    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.3 },
      }),
    });
    if (!res.ok) return Response.json({ error: "AI अभी उपलब्ध नहीं है, कृपया हाथ से टेस्ट चुनें।" }, { status: 502 });

    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "{}";
    const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
    const valid = new Set(TESTS.map((t) => t.id));
    const ids = (parsed.ids || []).filter((i) => valid.has(i)).slice(0, 5);
    return Response.json({ ids, reason: parsed.reason || "", note: parsed.note || "" });
  } catch (e) {
    return Response.json({ error: "कुछ गड़बड़ हुई, दोबारा कोशिश करें।" }, { status: 500 });
  }
}
