// app.js
(function () {
  const nameInput = document.getElementById("nameInput");
  const typeSelect = document.getElementById("typeSelect");
  const dialectSelect = document.getElementById("dialectSelect");
  const linesSelect = document.getElementById("linesSelect");
  const rhymePreset = document.getElementById("rhymePreset");
  const rhymeCustom = document.getElementById("rhymeCustom");

  const genBtn = document.getElementById("genBtn");
  const regenBtn = document.getElementById("regenBtn");
  const copyBtn = document.getElementById("copyBtn");

  const outTitle = document.getElementById("outTitle");
  const outMeta = document.getElementById("outMeta");
  const poemBox = document.getElementById("poemBox");
  const toast = document.getElementById("toast");

  let lastPoem = "";

  function rand(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function cleanArabic(str) {
    return (str || "")
      .trim()
      .replace(/\s+/g, " ")
      .replace(/[^\u0600-\u06FF\s0-9]/g, ""); // يبقي عربي+مسافات+أرقام
  }

  function pickRhyme(data) {
    const custom = cleanArabic(rhymeCustom.value);
    if (custom) return custom.slice(0, 3);
    if (rhymePreset.value) return rhymePreset.value;
    return rand(data.defaultRhymes);
  }

  function fillTemplate(template, dialectObj, typeObj, name, rhymeWord) {
    // {A} نداء/مخاطبة حسب اللهجة
    let line = template.replaceAll("{A}", dialectObj.address(name));

    // استبدال مفردات النوع {KEY}
    const vocab = typeObj.vocab || {};
    line = line.replace(/\{([A-Z_]+)\}/g, (_, key) => {
      const list = vocab[key];
      return list ? rand(list) : key;
    });

    // إذا بنستخدم قافية: نختم بكلمة مناسبة (مفردة واحدة) من مخزون اللهجة
    // نضيفها بشكل طبيعي إذا البيت ما انتهى أصلاً بكلمة منتهية بالقافية.
    if (rhymeWord) {
      // تجنب التكرار إذا السطر أصلاً ينتهي بالقافية
      const end = line.trim().slice(-rhymeWord.length);
      if (end !== rhymeWord) {
        // نضيفها بمسافة بسيطة
        line = `${line} ${rhymeWord}`;
      }
    }

    return line;
  }

  function generate() {
    const data = window.POEM_DATA;
    const name = cleanArabic(nameInput.value);

    const typeKey = typeSelect.value;
    const dialectKey = dialectSelect.value;
    const linesCount = parseInt(linesSelect.value, 10) || 4;

    const dialectObj = data.dialects[dialectKey];
    const typeObj = data.types[typeKey];

    const rhyme = pickRhyme(data);
    const rhymeWordBank = dialectObj.closers?.[rhyme] || [];
    const useRhyme = (rhymePreset.value || cleanArabic(rhymeCustom.value)) ? true : false;

    // إذا المستخدم ما حدد قافية: نخليها اختيارية (بدون إلزام)
    // وإذا حدد قافية: نلزمها
    const finalUseRhyme = useRhyme;

    // نختار كلمة قافية مختلفة قدر الإمكان لكل بيت
    const used = new Set();
    function pickRhymeWord() {
      if (!finalUseRhyme) return "";
      if (!rhymeWordBank.length) return rhyme; // fallback
      // جرّب تطلع كلمة ما انستخدمت
      for (let i = 0; i < 8; i++) {
        const w = rand(rhymeWordBank);
        if (!used.has(w)) {
          used.add(w);
          return w;
        }
      }
      return rand(rhymeWordBank);
    }

    // نبني الأبيات: opener + connector بالتناوب + قوالب النوع
    const lines = [];
    const basePool = [...(typeObj.lines || [])];

    // سلامة: إذا ما في قوالب كفاية
    while (basePool.length < linesCount) basePool.push(...(typeObj.lines || []));

    // افتتاحية
    const opener = rand(dialectObj.openers);
    lines.push(fillTemplate(opener, dialectObj, typeObj, name, pickRhymeWord()));

    // بقية الأبيات
    for (let i = 1; i < linesCount; i++) {
      let template;
      if (i % 2 === 1) {
        // سطر من النوع
        template = basePool[i % basePool.length];
      } else {
        // رابط/تعليق باللهجة
        template = rand(dialectObj.connectors);
      }
      lines.push(fillTemplate(template, dialectObj, typeObj, name, pickRhymeWord()));
    }

    // عنوان وميتا
    const dialectLabel = dialectObj.label;
    const typeLabel = typeObj.label;
    outTitle.textContent = `${typeLabel} — ${dialectLabel}`;
    outMeta.textContent = finalUseRhyme
      ? `عدد الأبيات: ${linesCount} • القافية: ـ${rhyme}`
      : `عدد الأبيات: ${linesCount} • قافية: تلقائية`;

    // ملاحظة هجاء خفيف
    const note = typeObj.note ? `\n\n(${typeObj.note})` : "";

    const poem = lines.map((l) => `• ${l}`).join("\n") + note;
    lastPoem = poem;
    poemBox.textContent = poem;

    showToast("تم توليد قصيدة ✅");
  }

  async function copyPoem() {
    const text = poemBox.textContent || lastPoem || "";
    if (!text.trim()) return showToast("ما فيه نص للنسخ.");
    try {
      await navigator.clipboard.writeText(text);
      showToast("تم النسخ 📋");
    } catch {
      // fallback
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast("تم النسخ 📋");
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    toast.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.textContent = ""), 1600);
  }

  genBtn.addEventListener("click", generate);
  regenBtn.addEventListener("click", generate);
  copyBtn.addEventListener("click", copyPoem);

  // توليد أولي
  generate();
})();
