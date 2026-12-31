# খাতা ২০২৭

বাংলাদেশের A4 মাসিক ও A1 দেয়াল ক্যালেন্ডার থেকে হাতে লেখা নোট স্ক্যান করার বাংলা ওয়েব অ্যাপ। Android-এ Chrome এবং iPhone-এ Safari দিয়ে খুলুন।

## প্রিন্ট ও স্ক্যান

| লেআউট | প্রিন্ট | সম্পাদনা |
| --- | --- | --- |
| মাস ওপরে, বার বাঁয়ে | [PDF](public/Khata-2027-columns.pdf) | [PowerPoint](print/Khata-2027-columns.pptx) · [VectorCraft](print/Khata-2027-columns.vectorcraft) |
| মাস বাঁয়ে, বার ওপরে | [PDF](public/Khata-2027-rows.pdf) | [PowerPoint](print/Khata-2027-rows.pptx) · [VectorCraft](print/Khata-2027-rows.vectorcraft) |
| A4 মাসিক, ১২ পাতা | [PDF](public/Khata-2027-A4.pdf) | [PowerPoint](print/Khata-2027-A4.pptx) · [VectorCraft](print/VectorCraft-A4/) |

১. মাসিক ক্যালেন্ডারের জন্য A4 landscape, 297 × 210 mm, এক পাতায় এক মাস। বার্ষিক ক্যালেন্ডারের জন্য A1 landscape, 841 × 594 mm, actual size-এ প্রিন্ট করুন। চারটি কালো চিহ্ন যেন কাটা না যায়। সম্পাদনার সময় ঘর, QR আর চিহ্নের অবস্থান অপরিবর্তিত রাখুন।

২. কালো বা গাঢ় নীল কলমে তারিখের পাশে খালি অংশে লিখুন। লাল কালি, ঘরের কিনারা আর ছুটির নামের ওপর লেখা এড়িয়ে চলুন। সময় স্পষ্ট করে লিখুন, যেমন “বিকেল ৪:৩০ মিটিং”।

৩. সরাসরি [calendar.jahin.tech](https://calendar.jahin.tech/) খুলে “ছবি তুলুন” চাপুন। আলাদা করে QR স্ক্যান বা মাস বাছতে হবে না। চার কোণার চিহ্ন ও মাসের পাশের কালো প্রতীকসহ পুরো পাতা ফ্রেমে রাখুন। গ্যালারি থেকেও ছবি বাছতে পারবেন। অ্যাপ আগে প্রতীক দেখে মাস চেনে। পুরোনো পাতায় নিচের মাসের সারি ব্যবহার করে। না চিনলে মাস ও কোণা মিলিয়ে নিন। শুধু একটি ঘরের ছবি তুললে তারিখ দিতে হবে।

৪. একবারে সর্বোচ্চ আটটি ঘর বেছে নিন। ইংরেজি হাতের লেখার জন্য TrOCR বা বাংলা লেখার জন্য “বাংলা ও ইংরেজি” বেছে “লেখা পড়ুন” চাপুন। ইভেন্টের তারিখ, নাম, সময় মিলিয়ে নিন। ভুল বা বাদ পড়া ঘরের জন্য “ঘর বাছুন” চাপুন। ঘরের অতিরিক্ত ইভেন্ট হাতে যোগ করা যায়। সময় ঢাকার স্থানীয় সময়। সময় ছাড়া সারাদিনের ইভেন্ট হবে।

৫. Google-এ সাইন ইন করে Calendar অনুমতি দিন। ইভেন্টগুলো যাচাই করুন, অপ্রয়োজনীয় নোট বাদ দিন। “সব সেভ করুন” চাপলে প্রতিটি ইভেন্ট মূল ক্যালেন্ডারে যোগ হবে। পুরো তালিকা যাচাই হয়, তারপর একবারে একটি করে পাঠানো হয়। একই নাম, তারিখ, শুরু ও শেষ সময়ের ইভেন্ট থাকলে সেটি বাদ যায়। সেভ অসম্পূর্ণ থাকলে শুধু বাকি ইভেন্ট আবার পাঠান। আগে সেভ করা ইভেন্ট বদলাতে “আগের ইভেন্ট মিলিয়ে দেখুন” বাছুন। কাগজে মুছে দিলে ক্যালেন্ডার থেকে কোনো ইভেন্ট মুছে যায় না।

৬. সাইন ইন ছাড়াও আলাদাভাবে Google Calendar-এ খুলে Save চাপতে পারবেন। সরাসরি সেভের জন্য সাইন ইন করতে গেলে এই ট্যাবে অসংরক্ষিত ইভেন্টের লেখা ও সময় সাময়িকভাবে রাখা হয়। ছবিগুলো সাইন ইনের পরে ফেরত আসে না। সেশন প্রায় এক ঘণ্টা থাকে। নমুনা স্ক্যান থেকে সেভ বন্ধ রাখা হয়েছে।

## Vercel ও Google সেটআপ

এই ডেপ্লয়মেন্টে Google Calendar API, OAuth client এবং Vercel Production secrets সেট করা আছে। Google OAuth Testing মোডে শুধু অনুমোদিত মালিক সাইন ইন করতে পারবেন। নতুন করে সেটআপ করতে হলে নিচের তথ্যগুলো অনুসরণ করুন।

[GitHub](https://github.com/shahriarjahin/khata-wallscan-2027) এর main শাখা [Vercel প্রকল্পে](https://vercel.com/shahriarjahins-projects/khata-wallscan-2027) যুক্ত। ক্লায়েন্ট public/ থেকে চলে। api/khata.js সার্ভারে চলে। GitHub Pages একা এই API চালাতে পারে না।

- Cloudflare-এ jahin.tech এর DNS-এ CNAME record দিন। Name `calendar`, Target `dde1fc99eb7f7d10.vercel-dns-017.com`, Proxy `DNS only`। [Domains](https://vercel.com/shahriarjahins-projects/khata-wallscan-2027/settings/domains) থেকে Valid Configuration দেখে দুই মুদ্রিত লিংক পরীক্ষা করুন।
- [Google Cloud Console](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com) থেকে নিজের প্রজেক্টে Google Calendar API চালু করুন। Google Auth Platform-এ Branding, Audience ও Data Access পূরণ করুন। ব্যক্তিগত Gmail হলে External / Testing বেছে নিজের Google Calendar ইমেইল Test users-এ রাখুন। প্রয়োজনীয় scopes হলো `openid`, `email` এবং `https://www.googleapis.com/auth/calendar.events.owned`।
- [Clients](https://console.cloud.google.com/auth/clients) থেকে Web application OAuth client বানান। Authorized redirect URI অবশ্যই `https://calendar.jahin.tech/api/khata` হবে। শেষে স্ল্যাশ দেবেন না।
- [Vercel Environment Variables](https://vercel.com/shahriarjahins-projects/khata-wallscan-2027/settings/environment-variables) এর Production-এ `GOOGLE_CLIENT_ID` ও `GOOGLE_CLIENT_SECRET` দিন। গোপন মান Sensitive রাখুন। এই প্রকল্পে `APP_ORIGIN`, `OWNER_EMAIL` ও `SESSION_SECRET` আগে থেকেই আছে। OWNER_EMAIL অবশ্যই Test user-এর ইমেইল হতে হবে।
- কঠিন হাতের লেখার জন্য ঐচ্ছিকভাবে [Google AI Studio](https://aistudio.google.com/apikey) থেকে নিজস্ব কী নিয়ে Production-এ Sensitive `GEMINI_API_KEY` দিন। মডেল বদলাতে `GEMINI_MODEL` ব্যবহার করুন। ব্যবহারের আগে নিজস্ব কোটা ও খরচ দেখে নিন।
- পরিবর্তনগুলো সেভ করে Production-এ Redeploy দিন। https://calendar.jahin.tech/api/khata?action=status খুলে configured যাচাই করুন। লগইনের পরে connected ও ঐচ্ছিকভাবে vision সত্য হবে। প্রথমে একটি পরীক্ষামূলক নোট স্ক্যান করে সময় মিলিয়ে নিন।

## ব্যক্তিগত তথ্য

স্থানীয় OCR ডিফল্ট। ছবি ফোনের ব্রাউজারেই প্রক্রিয়া হয়। সংযোগ চালু থাকলে “ঘর বাছুন” থেকে Gemini ব্যবহার করলে শুধু নির্বাচিত অংশগুলো Vercel হয়ে Google-এ যায়। এক ঘরের ছবি বেছে নিলে সেই পুরো ছবিটিই নির্বাচিত অংশ। পড়ায় ভুল হতে পারে, বিশেষত ছোট বা জড়ানো হাতের লেখায়। সেভের আগে যাচাই দরকার। পাতা রিলোড করলে অসংরক্ষিত স্ক্যান চলে যাবে। সরাসরি সংযোগের জন্য স্বল্পমেয়াদি encrypted HttpOnly cookie ব্যবহৃত হয়। API-তে মালিকের যাচাইকৃত ইমেইল ছাড়া অন্য ব্যবহারকারী সেভ করতে পারবেন না। গোপন মান কখনো GitHub, চ্যাট বা public/ ফোল্ডারে রাখবেন না।

## Local development

Node.js 22.9+ দিয়ে `npm run dev` চালিয়ে http://127.0.0.1:4174 খুলুন। `npm test` নেটওয়ার্ক বা Google credentials ছাড়াই চলে। প্রয়োজনে .env.example থেকে .env.local বানান। স্থানীয় OAuth পরীক্ষার জন্য একই origin ও /api/khata callback Google-এ আলাদাভাবে নিবন্ধন করুন। নতুন পরিবেশে SESSION_SECRET অন্তত ৩২ অক্ষরের নিরাপদ দৈব মান দিন।

OCR uses [Tesseract.js](https://github.com/naptha/tesseract.js), [Tesseract.js-core](https://github.com/naptha/tesseract.js-core) and Bengali / English trained data. Bundled licenses are under public/ocr/.

### Local English handwriting
Run `npm run build` before serving public/ (automatic on Vercel and npm run dev).
The first build fetches SHA-256 checked assets from jsDelivr and Hugging Face.
Use Node 22+. Deploy public/trocr/ with the other static files. Serve .mjs as
JavaScript and .wasm as application/wasm. No API key is required for TrOCR.

Select the desired cells and choose English handwriting. Clicking Read loads
about 90 MB from the same origin on first use. The local module worker runs
the quantized model one line at a time. Browser caches may be cleared.
Use the Bengali/English mode, optional
Gemini mode or manual entry for other scripts or unsupported browsers.

Review every title. Click the remember action after editing a TrOCR title
to store the original and corrected pair locally. The picker dictionary
lists and deletes entries, including manually added names. Up to 200 entries
are kept per browser origin. Similar titles are suggestions only. Calendar
events change only through the existing review and save controls.

Model [Xenova/trocr-small-handwritten](https://huggingface.co/Xenova/trocr-small-handwritten)
(MIT, converted from Microsoft TrOCR), [Transformers.js 3.8.1](https://github.com/huggingface/transformers.js)
(Apache-2.0), [ONNX Runtime](https://github.com/microsoft/onnxruntime) (MIT).

### iPhone and offline scanning

In Safari use Share → Add to Home Screen → Open as Web App → Add. Open
Calendar from that icon while online and tap “অফলাইন স্ক্যান ডাউনলোড”.
Keep it open until “অফলাইন স্ক্যান প্রস্তুত” appears. The OCR download
is about 99 MB, plus the app and its examples. The same files are reused
across launches and UI releases. If iOS clears storage or a model changes,
repeat setup to retrieve missing files. Scans remain in memory. Reconnect
before closing the review page to save to Google Calendar. Gemini needs
a connection too. No calendar write is queued automatically.

Use HTTPS or localhost. Run npm run build after changing any public file.
The build generates the launcher icons and the service worker file inventory.
The worker handles only listed static assets. Keep API routes out of the
public directory. Close old tabs to allow waiting updates to activate.
