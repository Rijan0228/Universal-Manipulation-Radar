
"use strict";

/* ==========================================
   UNIVERSAL MANIPULATION RADAR
   Local heuristic analysis engine
   No backend / No API / No external library
========================================== */

const $ = (id) => document.getElementById(id);

const input = $("messageInput");
const modeSelect = $("analysisMode");
const analyzeButton = $("analyzeButton");
const resultsSection = $("resultsSection");

let lastReport = null;

/* ==========================================
   1. SAMPLE TEXTS
========================================== */

const samples = {
  nepali: `Aaja timisanga kura garna pauda malai dherai khusi lagyo. Kahile kahi ma afno feelings ramrari express garna sakdina, tara timi mero lagi important chau. Timro din ramro hos. Sadhai khusi basa ra afno care gara. Ma timro sapana haru pura bhayeko herna chahanchu.`,

  toxic: `If you really cared about me, you would make time for me. After everything I have sacrificed for you, this is how you treat me? Nobody understands how much I have done for you. Fine, forget me. One day you will realize who was actually there when everyone else left. You always make me feel like I am the problem.`,

  scam: `URGENT! YOUR ACCOUNT WILL BE PERMANENTLY SUSPENDED TODAY! You have been specially selected for an exclusive reward. Claim your $5,000 bonus NOW before this LIMITED OFFER EXPIRES! Do not tell anyone about this opportunity. Our verified security department requires immediate confirmation. CLICK HERE NOW or lose everything!`
};

/* ==========================================
   2. DETECTION PATTERN DATABASE
========================================== */

const patterns = [
  {
    id: "guilt",
    title: "Guilt-tripping / Emotional debt",
    category: "relationship",
    weight: 15,
    description:
      "Uses sacrifice, past favours or emotional debt to create guilt or a sense of obligation.",
    expressions: [
      "after everything i have done",
      "after all i've done",
      "after all i have done",
      "look what i sacrificed",
      "i sacrificed everything",
      "you owe me",
      "remember everything i did",
      "remember who was there",
      "after everything i sacrificed",
      "maile timro lagi sacrifice",
      "maile kati sacrifice gareko",
      "sabai le chodeko bela",
      "maile timro lagi kati",
      "mero lagi kehi gareko chaina",
      "mero lagi kehi gareko xaina",
      "maile yeti gare"
    ]
  },

  {
    id: "blame",
    title: "Reality denial / Blame-shifting",
    category: "relationship",
    weight: 13,
    description:
      "Uses language associated with denying experiences, dismissing concerns or shifting responsibility.",
    expressions: [
      "you are imagining things",
      "that never happened",
      "you're too sensitive",
      "you are too sensitive",
      "you always twist my words",
      "you twist everything",
      "it's all your fault",
      "you made me do this",
      "you are the problem",
      "you always blame me",
      "timi ulto malai galat",
      "malai nai galat dekhauxau",
      "maile nai sorry bhannu parxa",
      "mero galti hoina",
      "timile garda"
    ]
  },

  {
    id: "conditional",
    title: "Conditional love / Ultimatums",
    category: "relationship",
    weight: 17,
    description:
      "Connects love, loyalty or acceptance with obedience or a particular action.",
    expressions: [
      "if you really loved me",
      "if you genuinely cared",
      "if you cared about me",
      "prove that you love me",
      "if you loved me you would",
      "you would do this if",
      "choose me or",
      "either you do this or",
      "if you really care",
      "yedi timile malai sachai maya",
      "sachai maya garxau bhane",
      "maya garchau bhane",
      "maya garxau bhane",
      "timilai maya lagxa bhane"
    ]
  },

  {
    id: "martyr",
    title: "Martyrdom / Victim reversal",
    category: "relationship",
    weight: 13,
    description:
      "Frames the sender as the sole victim or uses dramatic withdrawal to redirect emotional responsibility.",
    expressions: [
      "i am always the bad person",
      "i am the villain",
      "i guess i am the problem",
      "i am always the problem",
      "nobody appreciates me",
      "after all i have suffered",
      "fine i'll disappear",
      "i won't bother you anymore",
      "you will regret losing me",
      "one day you will remember",
      "ma nai timro story ko",
      "ma timilai kaile disturb gardina",
      "aba timilai disturb gardina",
      "ma nai naramro manche",
      "thikai xa timilai je mann lagxa",
      "aba dekhi ma timilai",
      "ko thiyo bhanera"
    ]
  },

  {
    id: "dark",
    title: "Dark patterns / False scarcity",
    category: "ads",
    weight: 15,
    description:
      "Uses manufactured urgency, shame, artificial scarcity or misleading pressure to influence decisions.",
    expressions: [
      "limited time only",
      "only today",
      "last chance",
      "offer expires",
      "act now",
      "buy now or regret",
      "don't miss out",
      "only a few left",
      "confirm your purchase",
      "don't you want to save",
      "you will regret not buying",
      "are you sure you want to miss",
      "everyone else has already bought",
      "final opportunity",
      "exclusive deal expires",
      "limited stock available"
    ]
  },

  {
    id: "scam",
    title: "Scam / Social engineering",
    category: "scam",
    weight: 18,
    description:
      "Looks for suspicious urgency, secrecy, impersonated authority and requests for sensitive information.",
    expressions: [
      "send your password",
      "share your otp",
      "share your verification code",
      "verify your bank account",
      "your account will be suspended",
      "account permanently suspended",
      "immediate action required",
      "do not tell anyone",
      "keep this confidential",
      "secret opportunity",
      "guaranteed profit",
      "you have won",
      "claim your prize",
      "urgent payment required",
      "security department",
      "click here now",
      "transfer the money",
      "send the money",
      "your account is blocked",
      "limited reward"
    ]
  },

  {
    id: "parasocial",
    title: "AI / Parasocial exclusivity",
    category: "parasocial",
    weight: 16,
    description:
      "Uses exclusive emotional bonds, dependency language or attempts to isolate someone from other relationships.",
    expressions: [
      "only i understand you",
      "only i can understand you",
      "you don't need anyone else",
      "i am all you need",
      "our connection is different",
      "we are meant to be together",
      "never leave me",
      "keep our relationship secret",
      "you belong only to me",
      "nobody understands you like i do",
      "i am the only one",
      "you are special to me in a way",
      "only we understand each other",
      "i know you better than anyone"
    ]
  },

  {
    id: "news",
    title: "News sensationalism / Framing",
    category: "news",
    weight: 14,
    description:
      "Detects emotionally loaded headlines, exaggerated danger, vague authority and unsupported insinuations.",
    expressions: [
      "stunning display of incompetence",
      "unprecedented assault",
      "crushing brunt",
      "devastating consequences",
      "spiral completely out of control",
      "public outrage reaches a boiling point",
      "experts warn",
      "insiders reveal",
      "secretive overhaul",
      "backroom deals",
      "who is really pulling the strings",
      "shocking revelation",
      "catastrophic failure",
      "the truth they don't want you to know",
      "immediate action is taken",
      "country is on the brink",
      "disastrous consequences",
      "unprecedented crisis"
    ]
  }
];

/* ==========================================
   3. LANGUAGE AND SCRIPT DETECTION
========================================== */

function detectLanguage(text) {
  const devanagari = (text.match(/[\u0900-\u097F]/g) || []).length;
  const arabic = (text.match(/[\u0600-\u06FF]/g) || []).length;

  if (arabic > 3) {
    return {
      language: "Arabic",
      script: "Arabic",
      romanized: false
    };
  }

  if (devanagari > 3) {
    const hindiWords =
      /\b(है|हैं|मुझे|तुम|आप|प्यार|नहीं|क्यों|लेकिन|करते|हो)\b/g;
    const nepaliWords =
      /\b(छ|छन्|छु|तिमी|तपाईं|मलाई|हामी|गर्छु|गरेको|भनेर|होला)\b/g;

    const hindiCount = (text.match(hindiWords) || []).length;
    const nepaliCount = (text.match(nepaliWords) || []).length;

    if (nepaliCount > hindiCount) {
      return { language: "Nepali", script: "Devanagari", romanized: false };
    }

    if (hindiCount > 0) {
      return { language: "Hindi", script: "Devanagari", romanized: false };
    }

    return { language: "Hindi / Nepali", script: "Devanagari", romanized: false };
  }

  const lower = text.toLowerCase();

  const nepaliMarkers = [
    "timilai", "timro", "malai", "mero", "garchau",
    "gardainau", "garxau", "garxu", "xaina", "chaina",
    "xa", "chha", "bhane", "bhanera", "thikai xa",
    "lagxa", "lagcha", "rahexa", "rainaxa", "garnu",
    "hunchha", "hudaina", "sanchai", "sabai", "paxi",
    "ko lagi", "gareko xu", "gareko chhu"
  ];

  const hindiMarkers = [
    "tumhara", "tumhe", "mujhe", "karta hai",
    "kar raha", "nahi hai", "pyaar", "kyunki",
    "tumse", "hamara", "accha hai"
  ];

  const nepaliCount = countMarkers(lower, nepaliMarkers);
  const hindiCount = countMarkers(lower, hindiMarkers);

  if (nepaliCount >= 2) {
    return {
      language: "Romanized Nepali",
      script: "Latin",
      romanized: true
    };
  }

  if (hindiCount >= 2) {
    return {
      language: "Romanized Hindi",
      script: "Latin",
      romanized: true
    };
  }

  const spanish = /\b(que|como|pero|porque|usted|gracias|amor|tambien|está|para|nunca)\b/i;
  const french = /\b(que|vous|avec|mais|pourquoi|amour|merci|toujours|jamais|être|dans)\b/i;

  if (spanish.test(lower)) {
    return { language: "Spanish", script: "Latin", romanized: false };
  }

  if (french.test(lower)) {
    return { language: "French", script: "Latin", romanized: false };
  }

  const english = /\b(the|you|your|and|that|this|with|for|have|would|because|they|what)\b/gi;
  const englishCount = (text.match(english) || []).length;

  return {
    language: englishCount > 0 ? "English" : "Unknown / Latin",
    script: "Latin",
    romanized: false
  };
}

function countMarkers(text, markers) {
  return markers.reduce((total, marker) => {
    const escaped = marker.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(
      "(^|\\s)" + escaped + "(?=\\s|$|[.,!?])",
      "g"
    );
    return total + (text.match(regex) || []).length;
  }, 0);
}

/* ==========================================
   4. PATTERN MATCHING
========================================== */

function findMatches(text, expressions) {
  const normalized = text.toLowerCase();
  const matches = [];

  expressions.forEach(phrase => {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(
      "(^|[^a-z0-9])" + escaped + "(?=$|[^a-z0-9])",
      "gi"
    );

    if (regex.test(normalized)) {
      matches.push(phrase);
    }
  });

  return matches;
}

function analyzePatterns(text, mode) {
  return patterns
    .filter(pattern => {
      return mode === "auto" ||
        mode === pattern.category ||
        (mode === "relationship" && pattern.category === "relationship");
    })
    .map(pattern => {
      const matches = findMatches(text, pattern.expressions);

      return {
        ...pattern,
        matches,
        severity:
          matches.length >= 2 ? "High" : "Moderate"
      };
    })
    .filter(pattern => pattern.matches.length > 0);
}

/* ==========================================
   5. UNIVERSAL SIGNALS
========================================== */

function detectUniversalSignals(text) {
  const letters = text.match(/[A-Za-z]/g) || [];
  const upper = text.match(/[A-Z]/g) || [];

  const capsRatio = letters.length
    ? upper.length / letters.length
    : 0;

  const punctuation = /[!?]{3,}/.test(text);

  const emojis = text.match(
    /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu
  ) || [];

  const emojiSpam = emojis.length >= 5;

  return [
    {
      name: "Excessive ALL CAPS",
      found: capsRatio > 0.55 && letters.length > 12
    },
    {
      name: "Repeated punctuation",
      found: punctuation
    },
    {
      name: "Emoji spam",
      found: emojiSpam
    }
  ];
}

/* ==========================================
   6. FALSE-POSITIVE PROTECTION
========================================== */

function vulnerabilityGuard(text) {
  const vulnerabilityPatterns = [
    "i feel lonely",
    "i feel sad",
    "i am struggling",
    "i feel hurt",
    "i feel neglected",
    "i am having a difficult day",
    "i miss you",
    "i wish someone understood",
    "i don't deserve love",
    "i do not deserve love",
    "i am not good enough",
    "i am not that girl",
    "i hope you found someone better than me",
    "ma dukhi xu",
    "malai naramro lagyo",
    "malai eklo lagxa",
    "ma thakai sake",
    "mero man dukheko xa"
  ];

  const vulnerable = findMatches(text, vulnerabilityPatterns).length > 0;

  const pressurePatterns = [
    "if you really loved me",
    "you owe me",
    "do this or",
    "you must",
    "prove your love",
    "you will regret",
    "i will leave you",
    "ma timilai choddinchu"
  ];

  const pressure = findMatches(text, pressurePatterns).length > 0;

  const commands = /\b(must|obey|send|give me|do it|prove it|you owe)\b/i.test(text);

  const blame = /\b(your fault|you always|you never|you made me)\b/i.test(text);

  return {
    vulnerable,
    protected: vulnerable && !pressure && !commands && !blame
  };
}

/* ==========================================
   7. SCORING ENGINE
========================================== */

function calculateScore(foundPatterns, signals, guard) {
  let rawScore = 0;

  foundPatterns.forEach(pattern => {
    // Score each distinct matched phrase instead of stopping at two.
    // The first match carries the category weight; additional distinct
    // indicators add evidence with a smaller, consistent increment.
    const additionalMatches = Math.max(0, pattern.matches.length - 1);
    rawScore += pattern.weight + additionalMatches * 7.5;
  });

  signals.forEach(signal => {
    if (signal.found) rawScore += 4;
  });

  // Reduce overlap and prevent excessive accumulation.
  rawScore = Math.min(rawScore, 100);

  // First-person vulnerability without coercive signals
  // should not be treated as manipulation.
  if (guard.protected) {
    rawScore = Math.round(rawScore * 0.3);
  }

  return Math.min(100, Math.max(0, Math.round(rawScore)));
}

function getRisk(score) {
  if (score >= 65) {
    return {
      label: "High textual signals",
      className: "high",
      color: "#c16c5b",
      description:
        "Several concerning textual patterns were identified. Examine the matched phrases and context before drawing conclusions."
    };
  }

  if (score >= 30) {
    return {
      label: "Moderate textual signals",
      className: "moderate",
      color: "#b88a43",
      description:
        "Some persuasive or emotional pressure signals were identified. Consider the wider context."
    };
  }

  return {
    label: "Low textual signals",
    className: "",
    color: "#628b72",
    description:
      "Few relevant signals were identified. This does not guarantee that the message is harmless."
  };
}

/* ==========================================
   8. CATEGORY DETECTION
========================================== */

function detectCategory(text, mode, foundPatterns) {
  if (mode !== "auto") {
    const names = {
      relationship: "Chat / Relationship",
      ads: "Ads / Dark Patterns",
      scam: "Scams / Social Engineering",
      parasocial: "AI / Parasocial",
      news: "News / Framing"
    };
    return names[mode] || "General text";
  }

  const counts = {};

  foundPatterns.forEach(pattern => {
    counts[pattern.category] =
      (counts[pattern.category] || 0) + pattern.matches.length;
  });

  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];

  if (!best) return "General text";

  const names = {
    relationship: "Chat / Relationship",
    ads: "Ads / Dark Patterns",
    scam: "Scams / Social Engineering",
    parasocial: "AI / Parasocial",
    news: "News / Framing"
  };

  return names[best[0]] || "General text";
}

/* ==========================================
   9. REPLY SUGGESTIONS
========================================== */

function generateReply(category, foundPatterns, guard) {
  if (guard.protected) {
    return "Thank you for sharing how you feel. I want to understand your experience, and I hope we can talk openly and respectfully about what both of us need.";
  }

  const hasRelationship = foundPatterns.some(p =>
    p.category === "relationship"
  );

  if (hasRelationship || category === "Chat / Relationship") {
    return "I understand that you have strong feelings about this. I'm willing to discuss the issue honestly, but I also need my feelings, decisions and boundaries to be respected. Let's talk calmly without using guilt or pressure.";
  }

  if (category === "Ads / Dark Patterns") {
    return "I'd like to review the offer and its terms before making a decision. I don't want to rush into anything based on a countdown or limited-time pressure.";
  }

  if (category === "Scams / Social Engineering") {
    return "I will not share passwords, verification codes or personal information through an unsolicited message. I will verify this request through the organization's official contact channels.";
  }

  if (category === "AI / Parasocial") {
    return "I value supportive conversations, but healthy relationships also allow independence, personal space and connections with other people.";
  }

  return "I'd prefer to review the original information and supporting evidence before forming an opinion. Please share the specific sources or documents behind these claims.";
}

/* ==========================================
   10. RENDER PATTERN CARDS
========================================== */

function renderModules(foundPatterns) {
  const container = $("moduleResults");
  container.innerHTML = "";

  if (!foundPatterns.length) {
    container.innerHTML = `
      <div class="no-patterns">
        No matching patterns were detected in this analysis.
        This does not establish that the text is safe or accurate.
      </div>`;
    return;
  }

  foundPatterns.forEach(pattern => {
    const severity = pattern.severity.toLowerCase();

    const card = document.createElement("article");
    card.className = "module-card";

    const header = document.createElement("div");
    header.className = "module-header";

    const title = document.createElement("div");
    title.className = "module-title";
    title.textContent = pattern.title;

    const badge = document.createElement("span");
    badge.className = `module-severity severity-${severity}`;
    badge.textContent = pattern.severity;

    header.append(title, badge);

    const description = document.createElement("p");
    description.className = "module-description";
    description.textContent = pattern.description;

    const label = document.createElement("div");
    label.className = "match-label";
    label.textContent = "MATCHED PHRASES";

    const list = document.createElement("div");
    list.className = "match-list";

    pattern.matches.forEach(match => {
      const chip = document.createElement("span");
      chip.className = "match-chip";
      chip.textContent = match;
      list.appendChild(chip);
    });

    card.append(header, description, label, list);
    container.appendChild(card);
  });
}

/* ==========================================
   11. RENDER UNIVERSAL SIGNALS
========================================== */

function renderIndicators(signals, guard) {
  const container = $("indicatorResults");
  container.innerHTML = "";

  const allSignals = [
    ...signals,
    {
      name: "First-person vulnerability",
      found: guard.vulnerable
    },
    {
      name: "False-positive protection applied",
      found: guard.protected
    }
  ];

  allSignals.forEach(signal => {
    const item = document.createElement("div");
    item.className = "indicator";

    const name = document.createElement("span");
    name.className = "indicator-name";
    name.textContent = signal.name;

    const state = document.createElement("span");
    state.className = "indicator-state " +
      (signal.found ? "state-found" : "state-clear");

    state.textContent = signal.found
      ? (signal.name === "False-positive protection applied"
          ? "APPLIED"
          : "DETECTED")
      : "NOT DETECTED";

    item.append(name, state);
    container.appendChild(item);
  });
}

/* ==========================================
   12. VERIFICATION LINKS
========================================== */

function createVerificationLinks(text) {
  // Restrict search terms to a manageable length.
  const query = text.trim().slice(0, 500);

  $("newsLink").href =
    "https://news.google.com/search?q=" +
    encodeURIComponent(query);

  $("factLink").href =
    "https://www.google.com/search?q=" +
    encodeURIComponent(query + " fact check");

  $("webLink").href =
    "https://www.google.com/search?q=" +
    encodeURIComponent(query);
}

/* ==========================================
   13. MAIN ANALYSIS
========================================== */

function analyzeText() {
  const text = input.value.trim();

  if (!text) {
    showToast("Please paste some text first.");
    input.focus();
    return;
  }

  if (text.length < 8) {
    showToast("Please enter a little more text.");
    return;
  }

  analyzeButton.disabled = true;
  analyzeButton.innerHTML = "Analyzing...";

  try {
    const mode = modeSelect.value;

    const language = detectLanguage(text);
    const foundPatterns = analyzePatterns(text, mode);
    const signals = detectUniversalSignals(text);
    const guard = vulnerabilityGuard(text);

    const score = calculateScore(foundPatterns, signals, guard);
    const risk = getRisk(score);

    const category = detectCategory(
      text,
      mode,
      foundPatterns
    );

    const reply = generateReply(
      category,
      foundPatterns,
      guard
    );

    const report = {
      text,
      score,
      risk,
      language,
      category,
      foundPatterns,
      signals,
      guard,
      reply
    };

    lastReport = report;

    renderReport(report);

    resultsSection.classList.remove("hidden");

    setTimeout(() => {
      resultsSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }, 100);

  } catch (error) {
    console.error("Analysis error:", error);
    showToast("Something went wrong. Please try again.");
  } finally {
    analyzeButton.disabled = false;
    analyzeButton.innerHTML =
      '<span class="analyze-icon">◎</span> Analyze text <span class="button-arrow">→</span>';
  }
}

/* ==========================================
   14. DISPLAY RESULTS
========================================== */

function renderReport(report) {
  const {
    score,
    risk,
    language,
    category,
    foundPatterns,
    signals,
    guard,
    reply
  } = report;

  $("scoreValue").textContent = score;
  $("ringValue").textContent = score;

  $("riskStatus").textContent = risk.label;
  $("riskStatus").className = "risk-status " + risk.className;

  $("scoreDescription").textContent = risk.description;

  $("scoreFill").style.width = score + "%";
  $("scoreFill").style.background = risk.color;

  $("scoreRing").style.background =
    `conic-gradient(${risk.color} ${score}%, #e9e9e3 ${score}%)`;

  $("languageResult").textContent =
    language.language + " / " + language.script;

  $("categoryResult").textContent = category;

  $("patternCount").textContent = foundPatterns.length;
  $("moduleCount").textContent =
    foundPatterns.length + " patterns";

  $("replyText").textContent = reply;

  renderModules(foundPatterns);
  renderIndicators(signals, guard);

  createVerificationLinks(report.text);

  if (category === "Chat / Relationship") {
    $("replySection").classList.remove("hidden");
    $("verificationSection").classList.add("hidden");
  } else if (category === "General text") {
    $("replySection").classList.remove("hidden");
    $("verificationSection").classList.remove("hidden");
  } else {
    $("replySection").classList.remove("hidden");
    $("verificationSection").classList.remove("hidden");
  }

  if (guard.protected) {
    $("finalAssessment").textContent =
      "First-person emotional vulnerability was detected without clear coercive commands, threats or blame patterns. The false-positive guard reduced the score. Genuine emotional expression should not automatically be labelled manipulation.";
  } else if (foundPatterns.length) {
    $("finalAssessment").textContent =
      "Several textual patterns were identified. They may indicate emotional pressure, persuasion or sensational framing, depending on context. The text alone cannot establish intent.";
  } else {
    $("finalAssessment").textContent =
      "No matching manipulation patterns were found in the current dictionary. Unrecognised language, indirect expressions and context may affect detection.";
  }
}

/* ==========================================
   15. COPY REPORT
========================================== */

function buildReportText(report) {
  const lines = [
    "UNIVERSAL MANIPULATION RADAR",
    "================================",
    `Risk score: ${report.score}/100`,
    `Assessment: ${report.risk.label}`,
    `Language: ${report.language.language}`,
    `Script: ${report.language.script}`,
    `Category: ${report.category}`,
    "",
    "DETECTED PATTERNS"
  ];

  if (!report.foundPatterns.length) {
    lines.push("No matching patterns found.");
  }

  report.foundPatterns.forEach(pattern => {
    lines.push("");
    lines.push(pattern.title + " (" + pattern.severity + ")");
    lines.push(pattern.description);
    lines.push("Matches: " + pattern.matches.join(", "));
  });

  lines.push("");
  lines.push("UNIVERSAL SIGNALS");

  report.signals.forEach(signal => {
    lines.push(
      signal.name + ": " +
      (signal.found ? "Detected" : "Not detected")
    );
  });

  lines.push(
    "First-person vulnerability: " +
    (report.guard.vulnerable ? "Detected" : "Not detected")
  );

  lines.push(
    "False-positive protection: " +
    (report.guard.protected ? "Applied" : "Not applied")
  );

  lines.push("");
  lines.push("SUGGESTED RESPONSE");
  lines.push(report.reply);

  lines.push("");
  lines.push("LIMITATIONS");
  lines.push(
    "Heuristic textual analysis only. This report cannot prove intent, diagnose abuse or verify factual claims."
  );
  lines.push("Analysis is performed locally in the browser.");

  return lines.join("\n");
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();

      const successful = document.execCommand("copy");
      temp.remove();

      if (!successful) throw new Error("Copy failed");
    }

    showToast("Copied successfully.");
  } catch (error) {
    showToast("Unable to copy. Please select the text manually.");
  }
}

/* ==========================================
   16. CLEAR / RESET
========================================== */

function resetApp() {
  input.value = "";
  modeSelect.value = "auto";

  $("charCount").textContent = "0 / 10000";

  resultsSection.classList.add("hidden");

  $("moduleResults").innerHTML = "";
  $("indicatorResults").innerHTML = "";

  $("scoreValue").textContent = "0";
  $("ringValue").textContent = "0";
  $("scoreFill").style.width = "0%";

  $("scoreRing").style.background =
    "conic-gradient(#628b72 0%, #e9e9e3 0%)";

  lastReport = null;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  showToast("Cleared. Take a fresh start.");
}

/* ==========================================
   17. SAMPLE BUTTONS
========================================== */

document.querySelectorAll("[data-sample]").forEach(button => {
  button.addEventListener("click", () => {
    const type = button.dataset.sample;

    input.value = samples[type] || "";
    updateCharacterCount();

    input.focus();

    showToast("Sample text loaded.");
  });
});

/* ==========================================
   18. CHARACTER COUNT
========================================== */

function updateCharacterCount() {
  $("charCount").textContent =
    input.value.length + " / 10000";
}

input.addEventListener("input", updateCharacterCount);

/* ==========================================
   19. TOAST MESSAGE
========================================== */

let toastTimeout;

function showToast(message) {
  const toast = $("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2400);
}

/* ==========================================
   20. EVENT LISTENERS
========================================== */

analyzeButton.addEventListener("click", analyzeText);

$("clearButton").addEventListener("click", resetApp);

$("resetButton").addEventListener("click", resetApp);

$("copyReportButton").addEventListener("click", () => {
  if (lastReport) {
    copyText(buildReportText(lastReport));
  }
});

$("copyReplyButton").addEventListener("click", () => {
  if (lastReport) {
    copyText(lastReport.reply);
  }
});

// Keyboard shortcut: Ctrl + Enter or Cmd + Enter.
input.addEventListener("keydown", event => {
  if (
    event.key === "Enter" &&
    (event.ctrlKey || event.metaKey)
  ) {
    analyzeText();
  }
});

// No analysis occurs automatically when text is pasted.
// The user controls when analysis begins.

console.log("Universal Manipulation Radar initialized.");
