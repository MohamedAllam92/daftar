/* فهم الجملة بالعامية المصرية — كله على الجهاز، من غير إنترنت ومن غير ذكاء اصطناعي */
(function (root) {
  const norm = s => (s || "")
    .replace(/[ً-ْـ]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/٫/g, ".").replace(/(\d)[,٬](?=\d{3}\b)/g, "$1")
    .replace(/(\d)([^\d\s.])/g, "$1 $2").replace(/([^\d\s.])(\d)/g, "$1 $2")
    .toLowerCase().trim();

  const UNITS = {
    "واحد": 1, "واحده": 1, "اتنين": 2, "اثنين": 2, "تلاته": 3, "ثلاثه": 3, "تلات": 3, "ثلاث": 3,
    "اربعه": 4, "اربع": 4, "خمسه": 5, "خمس": 5, "سته": 6, "ست": 6, "سبعه": 7, "سبع": 7,
    "تمانيه": 8, "ثمانيه": 8, "تمن": 8, "تمان": 8, "تسعه": 9, "تسع": 9, "عشره": 10, "عشر": 10,
    "حداشر": 11, "احداشر": 11, "اتناشر": 12, "اطناشر": 12, "تلتاشر": 13, "اربعتاشر": 14, "اربعطاشر": 14,
    "خمستاشر": 15, "خمسطاشر": 15, "ستاشر": 16, "سطاشر": 16, "سبعتاشر": 17, "سبعطاشر": 17,
    "تمنتاشر": 18, "تمنطاشر": 18, "تسعتاشر": 19, "تسعطاشر": 19,
    "عشرين": 20, "تلاتين": 30, "ثلاثين": 30, "اربعين": 40, "خمسين": 50, "ستين": 60,
    "سبعين": 70, "تمانين": 80, "ثمانين": 80, "تسعين": 90
  };
  const HUNDREDS = {
    "ميه": 100, "مية": 100, "مائه": 100, "مايه": 100, "ميت": 100, "ميتين": 200, "مئتين": 200,
    "تلتميه": 300, "ثلاثمائه": 300, "تلاتميه": 300, "ربعميه": 400, "اربعميه": 400, "اربعمائه": 400,
    "خمسميه": 500, "خمسمائه": 500, "ستميه": 600, "ستمائه": 600, "سبعميه": 700, "سبعمائه": 700,
    "تمنميه": 800, "ثمانمائه": 800, "تسعميه": 900, "تسعمائه": 900
  };
  const THOUS = { "الف": 1, "الاف": 1, "تلاف": 1, "آلاف": 1, "الفين": 2, "الفات": 1 };
  const FILLER_AFTER = new Set(["جنيه", "جنية", "ج", "جم", "جنيهات", "جنيهين", "بس", "ليره", "ليرات"]);

  function numWord(w) {
    for (const c of [w, w.replace(/^و/, ""), w.replace(/^ب/, ""), w.replace(/^وب/, ""), w.replace(/^بـ/, "")]) {
      if (!c) continue;
      if (/^\d+(\.\d+)?$/.test(c)) return { kind: "d", v: parseFloat(c) };
      if (c in UNITS) return { kind: "u", v: UNITS[c] };
      if (c in HUNDREDS) return { kind: "h", v: HUNDREDS[c] };
      if (c in THOUS) return { kind: "t", v: THOUS[c] };
      if (c === "نص" || c === "نصف") return { kind: "half" };
      if (c === "ربع") return { kind: "quarter" };
    }
    return null;
  }

  /* يقرا رقم مكتوب بالكلام أو بالأرقام بداية من i — يرجع القيمة وفين خلص */
  function readNumber(words, i) {
    let total = 0, cur = 0, last = 0, j = i, any = false;
    while (j < words.length) {
      const w = words[j], n = numWord(w);
      if (!n) break;
      if (any && !/^و/.test(w) && n.kind !== "t" && !(n.kind === "h" && cur > 0 && cur < 10) && !(n.kind === "u" && cur === 0 && total === 0 && last === 0)) break;
      if ((n.kind === "half" || n.kind === "quarter") && !any) break;
      any = true;
      if (n.kind === "d") { cur += n.v; last = 1; }
      else if (n.kind === "u") { cur += n.v; last = 1; }
      else if (n.kind === "h") { if (cur > 0 && cur < 10 && n.v === 100) cur = cur * 100; else cur += n.v; last = 100; }
      else if (n.kind === "t") { const m = n.v === 2 && cur === 0 ? 2 : (cur || 1) * n.v; total += m * 1000; cur = 0; last = 1000; }
      else if (n.kind === "half") { if (last === 1000) total += 500; else if (last === 100) cur += 50; else cur += 0.5; j++; break; }
      else if (n.kind === "quarter") { if (last === 1000) total += 250; else if (last === 100) cur += 25; else cur += 0.25; j++; break; }
      j++;
    }
    if (!any) return null;
    while (j < words.length && FILLER_AFTER.has(words[j].replace(/^و/, ""))) j++;
    return { v: total + cur, end: j };
  }

  const QTY = new Set(["كيلو", "كيلوين", "كيلو جرام", "جرام", "علبه", "علب", "كيس", "اكياس", "لتر", "لترات", "حته", "حتت", "رغيف", "ارغفه", "ارغفة", "زجازه", "ازازه", "قزازه", "كرتونه", "طبق", "باكو", "بواكي", "متر", "قطعه", "رغفان", "واحد", "نفر", "انفار"]);
  const INCOME_WORDS = ["قبضت", "مرتب", "المرتب", "مرتبي", "مكافاه", "حافز", "جالي", "جاتلي", "استلمت", "دخل", "عمولتي", "ارباح", "اخدت فلوس", "بونص", "لجنه"];
  const STOP = new Set(["دفعت", "اشتريت", "جبت", "صرفت", "خدت", "اخدت", "دفعنا", "اشترينا", "جبنا", "حقق", "حق", "تمن", "ب", "في", "على", "عشان", "و", "النهارده", "انهارده", "امبارح", "كمان", "يعني", "حوالي", "تقريبا", "بتاع", "بتاعه", "بتاعت", "من", "ده", "دي", "مع"]);

  const CATS = [
    ["مواصلات", "🚗", ["بنزين", "سولار", "اوبر", "كريم", "ديدي", "اندرايف", "توكتوك", "تكتك", "تاكسي", "مترو", "ميكروباص", "مكروباص", "اتوبيس", "باص", "مواصلات", "عربيه", "ركنه", "جراج", "غسيل العربيه", "كارته", "قطر", "قطار", "سواق", "زيت العربيه", "كاوتش"]],
    ["أكل وشرب", "🍽️", ["اكل", "غدا", "غدي", "عشا", "فطار", "كشري", "فول", "طعميه", "فلافل", "شاورما", "بيتزا", "برجر", "كريب", "مطعم", "دليفري", "طلبات", "مشويات", "كباب", "سندوتش", "سندوتشات", "قهوه", "شاي", "نسكافيه", "عصير", "حاجه ساقعه", "بيبسي", "كوكاكولا", "مايه معدنيه", "كافيه", "قهوتي"]],
    ["بيت وسوبرماركت", "🛒", ["عيش", "رغيف", "خضار", "خضروات", "فاكهه", "لحمه", "لحم", "فراخ", "سمك", "رز", "مكرونه", "زيت", "سكر", "بيض", "لبن", "جبنه", "سوبرماركت", "ماركت", "بقاله", "خزين", "منظفات", "صابون", "مسحوق", "كلور", "مصروف البيت", "طماطم", "بطاطس", "بصل", "تموين", "عطاره"]],
    ["فواتير ومرافق", "💡", ["كهربا", "كهرباء", "عداد", "غاز", "الميه", "فاتوره الميه", "فاتوره", "ايجار", "صيانه", "سباك", "كهربائي", "زباله", "بواب", "حارس", "اشتراك الاسانسير"]],
    ["تليفون ونت", "📱", ["كارت", "شحن", "رصيد", "باقه", "نت", "انترنت", "راوتر", "فودافون", "اورانج", "اتصالات", "وي", "خط"]],
    ["صحة ودوا", "💊", ["دكتور", "دكتوره", "كشف", "دوا", "دواء", "علاج", "صيدليه", "تحاليل", "تحليل", "اشعه", "سونار", "مستشفى", "عياده", "اسنان", "نضاره"]],
    ["أولاد ومدارس", "🎒", ["مدرسه", "مدارس", "حضانه", "درس", "دروس", "مصاريف المدرسه", "كتب", "كشكول", "كراسات", "شنطه المدرسه", "باص المدرسه", "يونيفورم", "زي المدرسه", "لعب", "لعبه", "بامبرز", "حفاضات", "لبن اطفال", "مصروف الولاد", "تمرين", "سباحه", "نادي"]],
    ["لبس", "👕", ["لبس", "هدوم", "قميص", "بنطلون", "جزمه", "كوتشي", "شبشب", "فستان", "عبايه", "طرحه", "تيشيرت", "جاكت", "بلوفر"]],
    ["خروج وترفيه", "🎉", ["خروجه", "سينما", "فسحه", "رحله", "مصيف", "ملاهي", "كافتيريا", "شيشه", "حفله", "اشتراك نتفليكس", "شاهد", "العاب"]],
    ["هدايا ومناسبات", "🎁", ["هديه", "هدايا", "نقطه", "عيديه", "فرح", "عزومه", "عيد ميلاد", "صدقه", "زكاه", "تبرع"]],
    ["أقساط وجمعيات", "📆", ["قسط", "اقساط", "جمعيه", "سلفه", "دين", "رديت", "قرض", "تقسيط", "فيزا"]],
    ["عناية شخصية", "💈", ["حلاق", "حلاقه", "كوافير", "برفان", "كريم", "ميكب", "شامبو", "معجون"]],
    ["حلويات وتسالي", "🍫", ["حلويات", "شيكولاته", "شوكولاته", "بسكوت", "شيبسي", "لبان", "ايس كريم", "جيلاتي", "كيك", "تورته", "مكسرات", "لب", "تسالي", "فينو", "كرواسون"]]
  ];
  const INC_CATS = [["مرتب", ["مرتب", "المرتب", "مرتبي", "قبضت"]], ["مكافأة / حافز", ["مكافاه", "حافز", "بونص", "عمولتي", "عمولة"]], ["لجنة", ["لجنه", "لجان"]], ["شغل إضافي", ["شغل", "اوفر تايم", "فريلانس", "مشروع", "ارباح"]], ["هدية / عيدية", ["هديه", "عيديه"]]];

  function guessCat(desc, income) {
    const t = " " + norm(desc) + " ";
    if (income) {
      for (const [c, ks] of INC_CATS) if (ks.some(k => t.includes(" " + k) || t.includes(k + " "))) return c;
      return "دخل آخر";
    }
    if (/(^|\s)(و|ب|ال)?(قسط|اقساط|تقسيط|جمعيه)(\s|$)/.test(t)) return "أقساط وجمعيات";
    let best = null, bestLen = 0;
    for (const [c, , ks] of CATS) for (const k of ks) {
      const kk = norm(k);
      const re = new RegExp("(^|\\s)(و|ب|ال|وال|بال|لل)?" + kk.replace(/^ال/, "(ال)?") + "(\\s|$)");
      if (re.test(t) && kk.length > bestLen) { best = c; bestLen = kk.length; }
    }
    return best || "متنوع";
  }

  /* يقسم الجملة لبنود: كل مبلغ = بند */
  function parse(text, opts) {
    opts = opts || {};
    const custom = opts.rules || [];
    const raw = norm(text).replace(/(\d)\.(\d)/g, "$1\u0001$2").replace(/[،,؛;.\n]+/g, " ، ").replace(/\u0001/g, ".");
    const words = raw.split(/\s+/).filter(Boolean);
    const amounts = [];
    for (let i = 0; i < words.length;) {
      const w = words[i];
      if ((/^ال/.test(w) && !/^ال(ف|فين|اف)$/.test(w)) || w === "،") { i++; continue; }
      const r = readNumber(words, i);
      if (r && r.v > 0 && r.end < words.length && QTY.has(words[r.end])) { i = r.end; continue; }
      if (r && r.v > 0) { amounts.push({ s: i, e: r.end, v: r.v }); i = r.end; } else i++;
    }
    if (!amounts.length) return [];
    // «واحد شاي بعشرة» / «٣ قهوه بـ ٦٠»: الرقم الأول عدد مش مبلغ
    for (let k = amounts.length - 2; k >= 0; k--) {
      const A = amounts[k], B = amounts[k + 1], gap = words.slice(A.e, B.s);
      const priced = /^ب./.test(words[B.s]) || gap[gap.length - 1] === "ب";
      const sep = gap.some(w => w === "،" || (/^و./.test(w) && !numWord(w)));
      const descGap = gap.filter(w => w !== "ب");
      if (priced && !sep && descGap.length >= 1 && descGap.length <= 3 && A.v <= 20 && Number.isInteger(A.v)) amounts.splice(k, 1);
    }
    // حدود كل بند
    const cuts = [0];
    for (let k = 1; k < amounts.length; k++) {
      const from = amounts[k - 1].e, to = amounts[k].s;
      let cut = -1;
      for (let i = from; i < to; i++) if (words[i] === "،") { cut = i + 1; break; }
      if (cut < 0) for (let i = from; i < to; i++) if (/^و./.test(words[i]) && !numWord(words[i])) { cut = i; break; }
      if (cut < 0) {
        // "عيش ٢٠ بنزين ١٥٠": الوصف قبل المبلغ
        const before = words.slice(from, to).filter(x => !STOP.has(x));
        cut = before.length ? to - before.length : to;
        // لو الوصف بعد المبلغ الأول، سيبه للأول
        const prevDesc = words.slice(cuts[k - 1], amounts[k - 1].s).filter(x => !STOP.has(x) && x !== "،");
        if (!prevDesc.length) cut = to;
      }
      cuts.push(cut);
    }
    cuts.push(words.length);
    const items = [];
    amounts.forEach((a, k) => {
      const seg = words.slice(cuts[k], cuts[k + 1]);
      const segText = seg.join(" ");
      const descWords = seg.filter((w, idx) => {
        const abs = cuts[k] + idx;
        if (abs >= a.s && abs < a.e) return false;
        if (w === "،") return false;
        const ww = w.replace(/^و(?=..)/, "");
        return !STOP.has(w) && !STOP.has(ww) && !FILLER_AFTER.has(ww);
      }).map(w => numWord(w) ? w : w.replace(/^و(?=...)/, "").replace(/^ب(?=ال)/, ""));
      const tWhole = " " + segText + " ";
      const income = INCOME_WORDS.some(iw => tWhole.includes(" " + iw + " ") || tWhole.includes(" و" + iw + " "));
      let desc = descWords.join(" ").trim();
      if (!desc) desc = income ? "دخل" : "مصروف";
      let cat = null;
      for (const r of custom) if (r && r.k && (" " + norm(desc) + " ").includes(norm(String(r.k)))) { cat = String(r.c); break; }
      items.push({ amount: Math.round(a.v * 100) / 100, desc, type: income ? "in" : "out", cat: cat || guessCat(desc, income) });
    });
    return items;
  }

  const api = { parse, norm, guessCat, CATS: CATS.map(c => ({ name: c[0], icon: c[1] })), INC_CATS: INC_CATS.map(c => c[0]).concat("دخل آخر") };
  if (typeof module !== "undefined") module.exports = api; else root.Parser = api;
})(this);
