import type { CategoryIllustrationId } from "@/components/SafetyIllustrations";

export type EduLang = "en" | "am";

export type BilingualText = {
  en: string;
  am: string;
};

export type ExpandableSection = {
  id: string;
  title: BilingualText;
  paragraphs: BilingualText[];
  bullets?: BilingualText[];
  note?: BilingualText;
};

export type MythFactItem = {
  id: string;
  myth: BilingualText;
  fact: BilingualText;
};

export type ViolenceTypeCard = {
  id: string;
  icon: CategoryIllustrationId;
  letter: string;
  title: BilingualText;
  summary: BilingualText;
  explanation: BilingualText;
  examples: BilingualText[];
  warningSigns: BilingualText[];
  consequences: BilingualText[];
  seekingHelp: BilingualText;
};

export type NeverSayItem = {
  id: string;
  phrase: BilingualText;
  whyHarmful: BilingualText;
};

export type LearningCategory = {
  id:
    | "UNDERSTANDING_GBV"
    | "TYPES_AND_SIGNS"
    | "PROTECTION_AND_SAFETY"
    | "PREVENTION"
    | "REPORTING"
    | "SUPPORTING_SURVIVORS";
  slug: string;
  icon: CategoryIllustrationId;
  title: BilingualText;
  pageTitle: BilingualText;
  shortDesc: BilingualText;
  intro: BilingualText;
  sections: ExpandableSection[];
  mythsAndFacts?: MythFactItem[];
  violenceTypes?: ViolenceTypeCard[];
  neverSayItems?: NeverSayItem[];
  ethiopiaNote?: {
    title: BilingualText;
    paragraphs: BilingualText[];
    bullets: BilingualText[];
  };
};

export const SAFETY_NOTE_UI = {
  heroTitle: {
    en: "Know Your Rights. Recognize Violence. Stay Safe.",
    am: "መብትዎን ይወቁ። ጥቃትን ይለዩ። ደህንነትዎን ይጠብቁ።",
  },
  heroSubtitle: {
    en: "Knowledge is protection. Learn how to recognize, prevent, and respond to gender-based violence.",
    am: "እውቀት ጥበቃ ነው። ጾታዊ ጥቃትን እንዴት መለየት፣ መከላከል እና ምላሽ መስጠት እንደሚቻል ይማሩ።",
  },
  disclaimerTitle: {
    en: "Important Safety & Medical/Legal Notice",
    am: "አስፈላጊ የደህንነት፣ የህክምና እና የህግ ማሳሰቢያ",
  },
  disclaimerBody: {
    en: "No registration or report is required to read these materials. SafeHer educational resources are for awareness only and do not replace emergency services, professional medical care, or legal advice.",
    am: "እነዚህን ትምህርታዊ ጽሑፎች ለማንበብ መመዝገብ ወይም ሪፖርት ማቅረብ አያስፈልግም። የSafeHer ትምህርታዊ መረጃዎች ለግንዛቤ ብቻ ናቸው፤ የድንገተኛ ጊዜ አገልግሎቶችን፣ የህክምና እንክብካቤን ወይም የህግ ምክርን አይተኩም።",
  },
  searchPlaceholder: {
    en: "Search topics (e.g. consent, safety plan, digital, reporting...)",
    am: "ርዕሶችን ይፈልጉ (ለምሳሌ፡ ፈቃድ፣ የደህንነት እቅድ፣ ዲጂታል፣ ሪፖርት...)",
  },
  progressLabel: {
    en: "Learning Progress",
    am: "የትምህርት ሂደት",
  },
  savedFilterLabel: {
    en: "Saved for Later",
    am: "ለበኋላ የተቀመጡ",
  },
  readMore: {
    en: "Read More",
    am: "ተጨማሪ ያንብቡ",
  },
  backToAll: {
    en: "Back to Safety Note",
    am: "ወደ ደህንነት ማስታወሻ ተመለስ",
  },
  saveForLater: {
    en: "Save for Later",
    am: "ለበኋላ አስቀምጥ",
  },
  saved: {
    en: "Saved",
    am: "ተቀምጧል",
  },
  markExplored: {
    en: "Mark as Completed",
    am: "እንደተጠናቀቀ ምልክት አድርግ",
  },
  explored: {
    en: "Completed",
    am: "ተጠናቅቋል",
  },
  getSupportCta: {
    en: "Get Support Now",
    am: "አሁኑኑ ድጋፍ ያግኙ",
  },
  reportCta: {
    en: "Report Safely",
    am: "በደህንነት ሪፖርት ያድርጉ",
  },
  emergencyCta: {
    en: "Emergency Help",
    am: "የአደጋ ጊዜ እርዳታ",
  },
};

export const LEARNING_CATEGORIES: LearningCategory[] = [
  {
    id: "UNDERSTANDING_GBV",
    slug: "understanding-gbv",
    icon: "understanding",
    title: {
      en: "Understanding Gender-Based Violence",
      am: "ጾታዊ ጥቃትን መረዳት",
    },
    pageTitle: {
      en: "What is Gender-Based Violence?",
      am: "ጾታዊ ጥቃት (GBV) ምንድን ነው?",
    },
    shortDesc: {
      en: "Learn what GBV means, why it happens, who it affects, common myths vs. facts, and what healthy consent looks like.",
      am: "ጾታዊ ጥቃት ምን ማለት እንደሆነ፣ ለምን እንደሚከሰት፣ ማንን እንደሚጎዳ፣ የተሳሳቱ አመለካከቶችን እና ጤናማ ፈቃድ ምን እንደሆነ ይማሩ።",
    },
    intro: {
      en: "Gender-Based Violence (GBV) is any harmful act directed at a person because of their gender, social expectations, or unequal power. It violates basic human rights and is never acceptable.",
      am: "ጾታዊ ጥቃት (GBV) በአንድ ሰው ላይ በጾታው፣ በማህበራዊ ግምቶች ወይም በተዛባ የስልጣን ግንኙነት ምክንያት የሚፈጸም ማንኛውም ጎጂ ድርጊት ነው። መሰረታዊ የሰብአዊ መብቶችን የሚጥስ እና በፍጹም ተቀባይነት የሌለው ነው።",
    },
    sections: [
      {
        id: "gbv-basics",
        title: {
          en: "Definition, Causes, Who Is Affected, and Where It Happens",
          am: "ትርጉም፣ መንስኤዎች፣ ተጎጂዎች እና የሚከሰትባቸው ቦታዎች",
        },
        paragraphs: [
          {
            en: "Definition: GBV includes physical, sexual, emotional, psychological, economic, and digital harm committed against someone because of their gender. While women and girls are disproportionately affected, anyone can experience GBV.",
            am: "ትርጉም፡ ጾታዊ ጥቃት በአንድ ሰው ላይ በጾታው ምክንያት የሚፈጸም አካላዊ፣ ወሲባዊ፣ ስሜታዊ፣ ስነ-ልቦናዊ፣ ኢኮኖሚያዊ እና ዲጂታል ጉዳትን ያካትታል። ሴቶች እና ልጃገረዶች በብዛት ቢጠቁም ማንኛውም ሰው ሊጠቃ ይችላል።",
          },
          {
            en: "Why it happens: GBV is rooted in unequal power, harmful gender stereotypes, lack of accountability, and social norms that excuse control or aggression.",
            am: "ለምን ይከሰታል፡ ጾታዊ ጥቃት ከተዛባ የስልጣን ግንኙነት፣ ከጎጂ የጾታ አመለካከቶች፣ ከተጠያቂነት እጥረት እና ቁጥጥርን ወይም ጥቃትን ከሚያበረታቱ ማህበራዊ ልማዶች ይመነጫል።",
          },
          {
            en: "Where it can happen: GBV can happen anywhere—at home, in schools or universities, at workplaces, on public transport, in communities, or online.",
            am: "የት ሊከሰት ይችላል፡ ጾታዊ ጥቃት በማንኛውም ቦታ ሊከሰት ይችላል—በቤት ውስጥ፣ በትምህርት ቤቶች ወይም ዩኒቨርሲቲዎች፣ በስራ ቦታዎች፣ በህዝብ ትራንስፖርት፣ በማህበረሰቡ ውስጥ ወይም በኢንተርኔት ላይ።",
          },
        ],
        bullets: [
          {
            en: "Effects on individuals: Physical injury, trauma, anxiety, depression, fear, and loss of education or income.",
            am: "በግለሰብ ላይ የሚያስከትለው ጉዳት፡ የአካል ጉዳት፣ የስነ-ልቦና ቀውስ፣ ጭንቀት፣ ፍርሃት እና የትምህርት ወይም የገቢ ማጣት።",
          },
          {
            en: "Effects on families: Emotional distress for children, family instability, and economic hardship.",
            am: "በቤተሰብ ላይ የሚያስከትለው ጉዳት፡ በልጆች ላይ የሚደርስ ስሜታዊ ጉዳት፣ የቤተሰብ አለመረጋጋት እና የኢኮኖሚ ችግር።",
          },
          {
            en: "Effects on communities: Reduced safety, lost human potential, and normalization of fear and inequality.",
            am: "በማህበረሰቡ ላይ የሚያስከትለው ጉዳት፡ የደህንነት መቀነስ፣ የሰው ኃይል አቅም መባከን እና የፍርሃትና የእኩልነት መጓደል መስፋፋት።",
          },
        ],
      },
      {
        id: "consent-respect-abuse",
        title: {
          en: "Know the Difference: Consent, Respect, and Abuse",
          am: "ልዩነቱን ይወቁ፡ ፈቃድ (Consent)፣ አክብሮት እና ጥቃት",
        },
        paragraphs: [
          {
            en: "Consent means a clear, voluntary, and enthusiastic agreement to do something. Silence, fear, confusion, or being unable to say no is NOT consent.",
            am: "ፈቃድ (Consent) ማለት አንድን ነገር ለማድረግ ግልጽ፣ በነጻነት እና በፍላጎት የሚሰጥ ስምምነት ነው። ዝምታ፣ ፍርሃት፣ ግራ መጋባት ወይም እምቢ ማለት አለመቻል ፈቃድ አይደለም።",
          },
          {
            en: "Consent must be freely given without pressure, threats, manipulation, alcohol/drugs impairment, or abuse of authority. Anyone can change their mind at any time.",
            am: "ፈቃድ ያለ ምንም ጫና፣ ማስፈራሪያ፣ ማታለል ወይም የስልጣን አላግባብ መጠቀም በነጻነት መሰጠት አለበት። ማንኛውም ሰው በማንኛውም ጊዜ ሀሳቡን መቀየር ይችላል።",
          },
          {
            en: "Forcing or pressuring someone is always unacceptable. Respecting personal boundaries—physical, emotional, and digital—is essential to everyone's right to safety and dignity.",
            am: "አንድን ሰው ማስገደድ ወይም ጫና ማድረግ በፍጹም ተቀባይነት የለውም። አካላዊ፣ ስሜታዊ እና ዲጂታል የግል ድንበሮችን ማክበር ለሁሉም ሰው የደህንነት እና የክብር መብት መሰረት ነው።",
          },
        ],
      },
    ],
    mythsAndFacts: [
      {
        id: "mf-1",
        myth: {
          en: "Myth: GBV only happens in poor or uneducated families.",
          am: "የተሳሳተ አመለካከት፡ ጾታዊ ጥቃት የሚከሰተው በድሃ ወይም ባልተማሩ ቤተሰቦች ውስጥ ብቻ ነው።",
        },
        fact: {
          en: "Fact: GBV happens across all income levels, education backgrounds, ages, and communities.",
          am: "እውነታ፡ ጾታዊ ጥቃት በሁሉም የገቢ ደረጃዎች፣ የትምህርት ዳራዎች፣ እድሜዎች እና ማህበረሰቦች ውስጥ ይከሰታል።",
        },
      },
      {
        id: "mf-2",
        myth: {
          en: "Myth: A survivor's clothing, behavior, or staying out late causes violence.",
          am: "የተሳሳተ አመለካከት፡ የተጎጂው አለባበስ፣ ባህሪ ወይም አምሽቶ መውጣት ጥቃቱን ያስከትላል።",
        },
        fact: {
          en: "Fact: Only the person who commits violence is responsible. Nothing a survivor wears or does justifies abuse.",
          am: "እውነታ፡ ጥቃቱን የፈጸመው ሰው ብቻ ተጠያቂ ነው። የተጎጂው አለባበስ ወይም ድርጊት ጥቃትን በፍጹም አያጸድቅም።",
        },
      },
      {
        id: "mf-3",
        myth: {
          en: "Myth: Family violence is a private matter and outsiders should stay out.",
          am: "የተሳሳተ አመለካከት፡ የቤተሰብ ጥቃት የግል ጉዳይ ስለሆነ ሌሎች ጣልቃ መግባት የለባቸውም።",
        },
        fact: {
          en: "Fact: Violence is a human rights violation and a safety issue, never just a private family matter.",
          am: "እውነታ፡ ጥቃት የሰብአዊ መብት ጥሰት እና የደህንነት ጉዳይ እንጂ የግል የቤተሰብ ጉዳይ አይደለም።",
        },
      },
    ],
  },
  {
    id: "TYPES_AND_SIGNS",
    slug: "types-and-signs",
    icon: "types",
    title: {
      en: "Types and Warning Signs of GBV",
      am: "የጾታዊ ጥቃት ዓይነቶች እና የማስጠንቀቂያ ምልክቶች",
    },
    pageTitle: {
      en: "Types and Warning Signs of GBV",
      am: "የጾታዊ ጥቃት ዓይነቶች እና የማስጠንቀቂያ ምልክቶች",
    },
    shortDesc: {
      en: "Recognize physical, sexual, psychological, economic, child/forced marriage, and digital forms of violence with real-world examples.",
      am: "አካላዊ፣ ወሲባዊ፣ ስነ-ልቦናዊ፣ ኢኮኖሚያዊ፣ የልጅነት/የግዳጅ ጋብቻ እና ዲጂታል ጥቃቶችን ከምሳሌዎች ጋር ይለዩ።",
    },
    intro: {
      en: "Violence is not always physical. Recognizing all forms of GBV—and their early warning signs—helps people seek support before harm escalates.",
      am: "ጥቃት ሁልጊዜ አካላዊ ብቻ አይደለም። ሁሉንም የጾታዊ ጥቃት ዓይነቶች እና የመጀመሪያ የማስጠንቀቂያ ምልክቶችን መለየት ጉዳቱ ከመባባሱ በፊት ድጋፍ ለማግኘት ይረዳል።",
    },
    sections: [],
    violenceTypes: [
      {
        id: "physical",
        icon: "physical",
        letter: "A",
        title: { en: "Physical Violence", am: "አካላዊ ጥቃት" },
        summary: {
          en: "Any intentional use of physical force that causes injury, pain, or fear.",
          am: "ጉዳት፣ ህመም ወይም ፍርሃት የሚያስከትል ማንኛውም ሆን ተብሎ የሚፈጸም አካላዊ ኃይል።",
        },
        explanation: {
          en: "Includes hitting, slapping, beating, kicking, pushing, choking, burning, or using objects/weapons to harm someone.",
          am: "መምታትን፣ መደብደብን፣ መርገጥን፣ መግፋትን፣ ማነቅን፣ ማቃጠልን ወይም ሌላ ሰውን ለመጉዳት ቁሳቁሶችን መጠቀምን ያካትታል።",
        },
        examples: [
          {
            en: "A partner hitting or shoving someone during an argument, or throwing objects at them.",
            am: "በክርክር ወቅት የትዳር አጋርን መምታት፣ መግፋት ወይም ዕቃዎችን መወርወር።",
          },
          {
            en: "Preventing someone from leaving a room or locking them inside.",
            am: "አንድን ሰው ከክፍል እንዳይወጣ መከልከል ወይም በር መዝጋት።",
          },
        ],
        warningSigns: [
          { en: "Unexplained bruises, burns, or frequent injuries.", am: "ምክንያቱ ያልታወቀ ሰንበር፣ ቃጠሎ ወይም ተደጋጋሚ ጉዳቶች።" },
          { en: "Flailing or flinching when someone raises a hand, or wearing long sleeves to hide marks.", am: "ሰው እጁን ሲያነሳ መደንገጥ ወይም ጠባሳን ለመሸፈን ረጅም እጅጌ ያለው ልብስ መልበስ።" },
        ],
        consequences: [
          { en: "Short- and long-term physical injuries, chronic pain, disability, or life-threatening harm.", am: "የአጭር እና የረጅም ጊዜ አካላዊ ጉዳቶች፣ ዘላቂ ህመም፣ የአካል ጉዳት ወይም ለህይወት አስጊ ሁኔታ።" },
        ],
        seekingHelp: {
          en: "If you are in immediate physical danger, move to a safe place if possible and use Emergency Help or contact local medical/police services.",
          am: "አፋጣኝ የአካል አደጋ ላይ ከሆኑ፣ ከተቻለ ወደ ደህንነቱ የተጠበቀ ቦታ ይሂዱ እና የአደጋ ጊዜ እርዳታን ወይም የአካባቢውን የህክምና/የፖሊስ አገልግሎት ይጠቀሙ።",
        },
      },
      {
        id: "sexual",
        icon: "sexual",
        letter: "B",
        title: { en: "Sexual Violence", am: "ወሲባዊ ጥቃት" },
        summary: {
          en: "Any sexual act or attempt carried out without freely given consent.",
          am: "ያለ ነጻ ፈቃድ የሚፈጸም ማንኛውም ወሲባዊ ድርጊት ወይም ሙከራ።",
        },
        explanation: {
          en: "Includes sexual assault, rape, sexual harassment, forced sexual activity, unwanted touching, and child sexual abuse.",
          am: "ወሲባዊ ጥቃትን፣ አስገድዶ መድፈርን፣ ወሲባዊ ትንኮሳን፣ በግዳጅ የሚፈጸም ወሲባዊ ድርጊትን፣ ያልተፈለገ መነካካትን እና በልጆች ላይ የሚፈጸም ወሲባዊ ጥቃትን ያካትታል።",
        },
        examples: [
          {
            en: "Unwanted sexual comments, touching, or pressure for sexual favors at school or work.",
            am: "በትምህርት ቤት ወይም በስራ ቦታ ያልተፈለጉ ወሲባዊ አስተያየቶች፣ መነካካት ወይም ወሲባዊ ጫና።",
          },
          {
            en: "Forcing sexual activity when a person says no, is asleep, or is afraid to refuse.",
            am: "አንድ ሰው እምቢ ሲል፣ ተኝቶ ሳለ ወይም በፍርሃት ምክንያት ወሲባዊ ድርጊት እንዲፈጸም ማስገደድ።",
          },
        ],
        warningSigns: [
          { en: "Sudden withdrawal, fear of specific people or places, nightmares, or unexplained distress.", am: "ድንገተኛ ከሰው መራቅ፣ የተወሰኑ ሰዎችን ወይም ቦታዎችን መፍራት፣ ቅዠት ወይም ከፍተኛ ጭንቀት።" },
          { en: "Someone ignoring 'no' or making repeated unwanted sexual remarks.", am: "አንድ ሰው 'እምቢ' የሚለውን አለመቀበል ወይም ተደጋጋሚ ያልተፈለጉ ወሲባዊ ንግግሮችን ማድረግ።" },
        ],
        consequences: [
          { en: "Physical trauma, risk of STIs or unwanted pregnancy, deep emotional distress, and PTSD.", am: "አካላዊ ጉዳት፣ የአባላዘር በሽታዎች ወይም ያልታሰበ እርግዝና ስጋት፣ ከፍተኛ ስሜታዊ ቀውስ።" },
        ],
        seekingHelp: {
          en: "Medical care at a hospital or One-Stop Center is important—especially promptly for health protection—and you do not have to bring police proof to receive medical care.",
          am: "በሆስፒታል ወይም በአንድ ማዕከል አገልግሎት የህክምና እርዳታ ማግኘት በተለይም ለጤና ጥበቃ በፍጥነት አስፈላጊ ነው፤ የህክምና እርዳታ ለማግኘት የፖሊስ ማስረጃ ማቅረብ አያስፈልግዎትም።",
        },
      },
      {
        id: "psychological",
        icon: "psychological",
        letter: "C",
        title: { en: "Psychological and Emotional Violence", am: "ስነ-ልቦናዊ እና ስሜታዊ ጥቃት" },
        summary: {
          en: "Patterns of threats, humiliation, isolation, or control that harm self-worth and freedom.",
          am: "የራስን ክብር እና ነጻነት የሚጎዱ የማስፈራራት፣ የማዋረድ፣ የማግለል ወይም የመቆጣጠር ባህሪያት።",
        },
        explanation: {
          en: "Includes threatening, constant criticism, humiliation, intimidation, isolating someone from family/friends, and manipulation.",
          am: "ማስፈራራትን፣ የማያቋርጥ ትችትን፣ ማዋረድን፣ ማሸበርን፣ ከቤተሰብና ከጓደኞች ማግለልን እና የስነ-ልቦና ማታለልን ያካትታል።",
        },
        examples: [
          {
            en: "Telling someone they are worthless, checking their phone constantly, or forbidding them from seeing family.",
            am: "አንድን ሰው ዋጋ እንደሌለው መንገር፣ ስልኩን ያለማቋረጥ መፈተሽ ወይም ቤተሰቡን እንዳያይ መከልከል።",
          },
        ],
        warningSigns: [
          { en: "Constant fear of upsetting someone, loss of confidence, or sudden isolation from loved ones.", am: "አንድን ሰው አናድዳለሁ ብሎ ሁልጊዜ መፍራት፣ በራስ መተማመን ማጣት ወይም ከሚወዷቸው ሰዎች መራቅ።" },
        ],
        consequences: [
          { en: "Anxiety, depression, loss of independence, and difficulty trusting others.", am: "ጭንቀት፣ ድብርት፣ ነጻነትን ማጣት እና ሌሎችን ለማመን መቸገር።" },
        ],
        seekingHelp: {
          en: "Talk to a trusted person, counselor, or support center. Emotional abuse is real abuse and deserves support.",
          am: "ለሚያምኑት ሰው፣ ለአማካሪ ወይም ለድጋፍ ማዕከል ያነጋግሩ። ስሜታዊ ጥቃት እውነተኛ ጥቃት ነው፤ ድጋፍም ይገባዋል።",
        },
      },
      {
        id: "economic",
        icon: "economic",
        letter: "D",
        title: { en: "Economic Violence", am: "ኢኮኖሚያዊ ጥቃት" },
        summary: {
          en: "Controlling someone's access to money, work, or resources to make them dependent.",
          am: "አንድ ሰው ጥገኛ እንዲሆን ገንዘብን፣ ስራን ወይም ሀብትን የመጠቀም መብቱን መቆጣጠር።",
        },
        explanation: {
          en: "Includes preventing someone from working or studying, taking their earnings without consent, hiding household money, or denying basic needs.",
          am: "አንድ ሰው እንዳይሰራ ወይም እንዳይማር መከልከልን፣ ያለ ፈቃዱ ደመወዙን መውሰድን፣ የቤት ገንዘብን መደበቅን ወይም መሰረታዊ ፍላጎቶችን መከልከልን ያካትታል።",
        },
        examples: [
          {
            en: "Forcing a spouse to quit their job or confiscating their salary every month.",
            am: "የትዳር አጋርን ስራ እንዲለቅ ማስገደድ ወይም ደመወዙን በየወሩ መውሰድ።",
          },
        ],
        warningSigns: [
          { en: "Having no access to household money, needing permission for basic purchases, or being blocked from employment.", am: "የቤተሰብ ገንዘብን መጠቀም አለመቻል፣ ለመሰረታዊ ግዢዎች ፈቃድ መጠየቅ ወይም ከስራ መከልከል።" },
        ],
        consequences: [
          { en: "Financial dependency, poverty, and barriers to leaving an unsafe situation.", am: "የገንዘብ ጥገኝነት፣ ድህነት እና ከአደገኛ ሁኔታ ለመውጣት መቸገር።" },
        ],
        seekingHelp: {
          en: "Legal aid organizations and support centers can advise on financial rights, property, and safe assistance options.",
          am: "የህግ ድጋፍ ሰጪ ድርጅቶች እና የድጋፍ ማዕከላት ስለ ገንዘብ መብቶች፣ ንብረት እና ደህንነታቸው የተጠበቁ የድጋፍ አማራጮች ምክር ሊሰጡ ይችላሉ።",
        },
      },
      {
        id: "marriage",
        icon: "marriage",
        letter: "E",
        title: { en: "Child and Forced Marriage", am: "የልጅነት እና የግዳጅ ጋብቻ" },
        summary: {
          en: "Marriage involving anyone under the legal age or without full, free consent of both people.",
          am: "ህጋዊ የጋብቻ እድሜ ያልደረሰ ሰውን የሚያካትት ወይም የሁለቱም ወገኖች ሙሉ እና ነጻ ፈቃድ የሌለበት ጋብቻ።",
        },
        explanation: {
          en: "Includes forcing someone into marriage through family pressure or threats, marrying children, and pulling girls out of school for marriage.",
          am: "በቤተሰብ ጫና ወይም ማስፈራሪያ ሰውን ለጋብቻ ማስገደድን፣ ህጻናትን መዳርን እና ልጃገረዶችን በጋብቻ ምክንያት ከትምህርት ቤት ማስቀረትን ያካትታል።",
        },
        examples: [
          {
            en: "Arranging a marriage for a school-aged girl without her consent, forcing her to drop out of school.",
            am: "በትምህርት እድሜ ላይ ለምትገኝ ልጃገረድ ያለ ፈቃዷ ጋብቻ ማዘጋጀት እና ከትምህርት ቤት እንድትወጣ ማድረግ።",
          },
        ],
        warningSigns: [
          { en: "Sudden withdrawal from school, secret marriage plans, or intense family pressure on a young person.", am: "ድንገተኛ ከትምህርት መቋረጥ፣ ሚስጥራዊ የጋብቻ ዝግጅቶች ወይም በወጣት ላይ ከፍተኛ የቤተሰብ ጫና።" },
        ],
        consequences: [
          { en: "Loss of education, early pregnancy health risks, isolation, and higher risk of domestic violence.", am: "የትምህርት እድል ማጣት፣ የልጅነት እርግዝና የጤና አደጋዎች፣ መገለል እና ለቤት ውስጥ ጥቃት መጋለጥ።" },
        ],
        seekingHelp: {
          en: "Teachers, school counselors, child protection offices, and local legal/support services can help protect children and young people.",
          am: "መምህራን፣ የትምህርት ቤት አማካሪዎች፣ የህጻናት ጥበቃ ቢሮዎች እና የአካባቢ የህግ/የድጋፍ አገልግሎቶች ህጻናትን እና ወጣቶችን ለመጠበቅ ይረዳሉ።",
        },
      },
      {
        id: "digital",
        icon: "digital",
        letter: "F",
        title: { en: "Digital and Online Violence", am: "ዲጂታል እና የኢንተርኔት ጥቃት" },
        summary: {
          en: "Harassment, threats, stalking, or non-consensual sharing of private content using technology.",
          am: "ቴክኖሎጂን በመጠቀም የሚፈጸም ትንኮሳ፣ ማስፈራሪያ፣ ክትትል ወይም የግል መረጃን ያለ ፈቃድ ማጋራት።",
        },
        explanation: {
          en: "Includes cyberbullying, online harassment, sharing private photos without consent, online threats, digital stalking, and blackmail.",
          am: "የሳይበር ማስፈራራትን፣ የኢንተርኔት ትንኮሳን፣ የግል ፎቶዎችን ያለ ፈቃድ ማጋራትን፣ የኢንተርኔት ዛቻን፣ ዲጂታል ክትትልን እና ማስገደድን (blackmail) ያካትታል።",
        },
        examples: [
          {
            en: "Threatening to post private photos online unless someone complies with demands, or tracking someone's location via spyware.",
            am: "የተጠየቀውን ካላደረጉ የግል ፎቶዎችን በኢንተርኔት እለቃለሁ ብሎ ማስፈራራት ወይም የአንድን ሰው ቦታ በስልክ መከታተል።",
          },
        ],
        warningSigns: [
          { en: "Receiving repeated unwanted messages, fake accounts impersonating you, or threats of exposure.", am: "ተደጋጋሚ ያልተፈለጉ መልዕክቶች መቀበል፣ ስምዎን የሚጠቀሙ የውሸት አካውንቶች ወይም የማጋለጥ ዛቻ።" },
        ],
        consequences: [
          { en: "Severe anxiety, fear for physical safety, social stigma, and privacy loss.", am: "ከፍተኛ ጭንቀት፣ የአካል ደህንነት ፍርሃት፣ ማህበራዊ መገለል እና የግላዊነት መጥፋት።" },
        ],
        seekingHelp: {
          en: "If safe to do so, save screenshots as evidence, block the account, tighten privacy settings, and seek support or report to authorities.",
          am: "ደህንነቱ የተጠበቀ ከሆነ ስክሪንሾቶችን እንደ ማስረጃ ያስቀምጡ፣ አካውንቱን ያግዱ፣ የግላዊነት ቅንብሮችን ያጠናክሩ እና ድጋፍ ይጠይቁ ወይም ለሚመለከተው አካል ሪፖርት ያድርጉ።",
        },
      },
    ],
  },
  {
    id: "PROTECTION_AND_SAFETY",
    slug: "protection-and-safety",
    icon: "protection",
    title: {
      en: "How to Protect Yourself and Others",
      am: "እራስዎን እና ሌሎችን እንዴት መጠበቅ እንደሚችሉ",
    },
    pageTitle: {
      en: "Your Safety Matters",
      am: "ደህንነትዎ አስፈላጊ ነው",
    },
    shortDesc: {
      en: "Practical guidance on personal safety, adapting a personal safety plan, digital protection, and safely helping others.",
      am: "ስለ ግል ደህንነት፣ የደህንነት እቅድ ማዘጋጀት፣ ዲጂታል ጥበቃ እና ሌሎችን በደህንነት ስለመርዳት ተግባራዊ መመሪያ።",
    },
    intro: {
      en: "Every person's situation is different. Safety strategies should always be adapted to your own circumstances and never increase immediate danger.",
      am: "የእያንዳንዱ ሰው ሁኔታ የተለየ ነው። የደህንነት እቅዶች ሁልጊዜ ከራስዎ ሁኔታ ጋር የተጣጣሙ መሆን አለባቸው፤ እና አፋጣኝ አደጋን በፍጹም መጨመር የለባቸውም።",
    },
    sections: [
      {
        id: "personal-safety",
        title: { en: "A. Personal Safety", am: "ሀ. የግል ደህንነት" },
        paragraphs: [
          {
            en: "Trust your instincts when a situation feels unsafe. Know your personal boundaries, keep trusted people in your life, and remember: violence is NEVER the survivor's fault.",
            am: "አንድ ሁኔታ አደገኛ ሲመስልዎ ውስጣዊ ስሜትዎን ይመኑ። የግል ድንበሮችዎን ይወቁ፣ የሚያምኗቸውን ሰዎች ይለዩ፣ እና ያስታውሱ፡ ጥቃት በፍጹም የተጎጂው ጥፋት አይደለም።",
          },
        ],
        bullets: [
          { en: "Recognize early warning signs of controlling or threatening behavior.", am: "የመቆጣጠር ወይም የማስፈራራት ባህሪ የመጀመሪያ ምልክቶችን ይለዩ።" },
          { en: "Identify at least two trusted people you can reach out to.", am: "ሊደርሱላቸው የሚችሉ ቢያንስ ሁለት የሚያምኗቸውን ሰዎች ይለዩ።" },
          { en: "Know where local support services and SafeHer's Get Support page are.", am: "የአካባቢ የድጋፍ አገልግሎቶችን እና የSafeHerን የድጋፍ ማግኛ ገጽ ይወቁ።" },
        ],
      },
      {
        id: "safety-planning",
        title: { en: "B. Safety Planning", am: "ለ. የደህንነት እቅድ ማዘጋጀት" },
        paragraphs: [
          {
            en: "A safety plan is a personalized, practical set of steps to reduce risk if violence occurs or escalates.",
            am: "የደህንነት እቅድ ጥቃት ሲከሰት ወይም ሲባባስ አደጋን ለመቀነስ የሚረዳ ከግል ሁኔታ ጋር የተጣጣመ ተግባራዊ እቅድ ነው።",
          },
        ],
        bullets: [
          { en: "Identify safe places you can go quickly (a trusted relative, neighbor, or community center).", am: "በፍጥነት መሄድ የሚችሉባቸውን ደህንነታቸው የተጠበቀ ቦታዎች ይለዩ (የሚያምኑት ዘመድ፣ ጎረቤት ወይም ማህበረሰብ ማዕከል)።" },
          { en: "Keep important emergency contacts accessible.", am: "አስፈላጊ የአደጋ ጊዜ ስልክ ቁጥሮችን በቀላሉ በሚገኝበት ቦታ ያስቀምጡ።" },
          { en: "Plan a safe exit route from your home or room if possible.", am: "ከተቻለ ከቤትዎ ወይም ከክፍልዎ ደህንነቱ የተጠበቀ መውጫ መንገድ ያቅዱ።" },
          { en: "Keep essential documents (ID, birth certificates) and emergency items accessible ONLY if it is safe to do so.", am: "አስፈላጊ ሰነዶችን (መታወቂያ፣ የልደት ሰርተፍኬት) እና የአደጋ ጊዜ ዕቃዎችን ደህንነቱ የተጠበቀ ከሆነ ብቻ በቀላሉ በሚደረስበት ያስቀምጡ።" },
          { en: "Agree on a private code word with a trusted friend or family member so they know you need help.", am: "እርዳታ እንደሚያስፈልግዎ እንዲያውቁ ከሚያምኑት ጓደኛ ወይም የቤተሰብ አባል ጋር ሚስጥራዊ የመግባቢያ ቃል ይስማሙ።" },
          { en: "Know the nearest police stations and support centers.", am: "በአቅራቢያዎ ያሉትን ፖሊስ ጣቢያዎች እና የድጋፍ ማዕከላት ይወቁ።" },
        ],
        note: {
          en: "Important: Always adapt any safety plan to your own circumstances. Never take an action—such as confronting an abuser or packing bags openly—if it could increase immediate danger.",
          am: "አስፈላጊ፡ ማንኛውንም የደህንነት እቅድ ሁልጊዜ ከራስዎ ሁኔታ ጋር ያጣጥሙ። አፋጣኝ አደጋን ሊጨምር የሚችል ምንም አይነት እርምጃ (ለምሳሌ አጥቂውን መጋፈጥ) አይውሰዱ።",
        },
      },
      {
        id: "digital-safety",
        title: { en: "C. Digital Safety", am: "ሐ. ዲጂታል ደህንነት" },
        paragraphs: [
          {
            en: "Protecting your phone and online accounts helps protect your physical privacy and safety.",
            am: "ስልክዎን እና የኢንተርኔት አካውንቶችዎን መጠበቅ አካላዊ ግላዊነትዎን እና ደህንነትዎን ለመጠበቅ ይረዳል።",
          },
        ],
        bullets: [
          { en: "Use strong, unique passwords and enable two-factor authentication where available.", am: "ጠንካራ እና ልዩ የይለፍ ቃሎችን ይጠቀሙ፤ ባለሁለት-ደረጃ ማረጋገጫን ያብሩ።" },
          { en: "Review social media privacy settings and avoid sharing live locations publicly.", am: "የማህበራዊ ሚዲያ የግላዊነት ቅንብሮችን ይፈትሹ እና የቀጥታ ቦታዎን በይፋ ከማጋራት ይቆጠቡ።" },
          { en: "Recognize online scams, manipulation, and fake accounts.", am: "የኢንተርኔት ማጭበርበሮችን፣ ማታለሎችን እና የውሸት አካውንቶችን ይለዩ።" },
          { en: "Block and report abusive accounts when safe, and preserve evidence (screenshots) if safe to do so.", am: "ደህንነቱ የተጠበቀ ሲሆን አጥቂ አካውንቶችን ያግዱ እና ሪፖርት ያድርጉ፤ ከተቻለም ማስረጃ (ስክሪንሾት) ያስቀምጡ።" },
        ],
      },
      {
        id: "helping-someone",
        title: { en: "D. Helping Someone Experiencing GBV", am: "መ. ጾታዊ ጥቃት የደረሰበትን ሰው መርዳት" },
        paragraphs: [
          {
            en: "Your calm, respectful support can make a life-changing difference for someone experiencing abuse.",
            am: "የእርስዎ የተረጋጋ እና አክባሪ ድጋፍ ጥቃት ለሚደርስበት ሰው ትልቅ ለውጥ ሊያመጣ ይችላል።",
          },
        ],
        bullets: [
          { en: "Listen without judgment, believe them, and respect their feelings.", am: "ያለ ምንም ፍርድ ያዳምጡ፣ ይመኗቸው እና ስሜታቸውን ያክብሩ።" },
          { en: "Never blame or shame them, and always respect their privacy.", am: "በፍጹም አይውቀሷቸው ወይም አያሳፍሯቸው፤ ሁልጊዜም ግላዊነታቸውን ያክብሩ።" },
          { en: "Do not force them to report—respect their choices and personal safety.", am: "ሪፖርት እንዲያደርጉ አያስገድዷቸው—ምርጫቸውን እና የግል ደህንነታቸውን ያክብሩ።" },
          { en: "Offer to help them connect with professional support when they are ready.", am: "ዝግጁ ሲሆኑ ከባለሙያ ድጋፍ ሰጪዎች ጋር እንዲገናኙ ለመርዳት ፈቃደኛ ይሁኑ።" },
        ],
      },
    ],
  },
  {
    id: "PREVENTION",
    slug: "prevention",
    icon: "prevention",
    title: {
      en: "Preventing Gender-Based Violence",
      am: "ጾታዊ ጥቃትን መከላከል",
    },
    pageTitle: {
      en: "Prevention Starts With Us",
      am: "መከላከል ከእኛ ይጀምራል",
    },
    shortDesc: {
      en: "How individuals, families, schools, workplaces, and communities work together—plus how to be a safe upstander.",
      am: "ግለሰቦች፣ ቤተሰቦች፣ ትምህርት ቤቶች፣ የስራ ቦታዎች እና ማህበረሰቦች እንዴት እንደሚከላከሉ—እና ደህንነቱ የተጠበቀ ተባባሪ መሆን።",
    },
    intro: {
      en: "GBV is preventable. Lasting change happens when everyone—women, men, youth, families, and institutions—builds a culture of respect and equality.",
      am: "ጾታዊ ጥቃትን መከላከል ይቻላል። ዘላቂ ለውጥ የሚመጣው ሁሉም ሰው—ሴቶች፣ ወንዶች፣ ወጣቶች፣ ቤተሰቦች እና ተቋማት—የአክብሮት እና የእኩልነት ባህል ሲገነቡ ነው።",
    },
    sections: [
      {
        id: "prev-individual",
        title: { en: "A. Individual Level", am: "ሀ. በግለሰብ ደረጃ" },
        paragraphs: [],
        bullets: [
          { en: "Promote respect and equality in everyday interactions.", am: "በዕለት ተዕለት ግንኙነቶች ውስጥ አክብሮትን እና እኩልነትን ያበረታቱ።" },
          { en: "Understand and practice clear consent in all relationships.", am: "በሁሉም ግንኙነቶች ውስጥ ግልጽ ፈቃድን ይረዱ እና ይተግብሩ።" },
          { en: "Challenge harmful gender stereotypes and encourage healthy, respectful relationships.", am: "ጎጂ የጾታ አመለካከቶችን ይቃወሙ እና ጤናማ፣ አክባሪ ግንኙነቶችን ያበረታቱ።" },
        ],
      },
      {
        id: "prev-family",
        title: { en: "B. Family Level", am: "ለ. በቤተሰብ ደረጃ" },
        paragraphs: [],
        bullets: [
          { en: "Give girls and boys equal opportunities in education, care, and voice.", am: "ለሴቶች እና ለወንዶች ልጆች በትምህርት፣ በእንክብካቤ እና በሀሳብ መግለጽ እኩል እድል ይስጡ።" },
          { en: "Prevent child and forced marriage and reject harmful traditional practices.", am: "የልጅነት እና የግዳጅ ጋብቻን ይከላከሉ፤ ጎጂ ባህላዊ ልማዶችንም አይቀበሉ።" },
          { en: "Encourage open, safe communication within the home.", am: "በቤት ውስጥ ግልጽ እና ደህንነቱ የተጠበቀ ውይይትን ያበረታቱ።" },
        ],
      },
      {
        id: "prev-school",
        title: { en: "C. School and University Level", am: "ሐ. በትምህርት ቤት እና በዩኒቨርሲቲ ደረጃ" },
        paragraphs: [],
        bullets: [
          { en: "Teach gender equality, respect, and healthy boundaries.", am: "የጾታ እኩልነትን፣ አክብሮትን እና ጤናማ ድንበሮችን ያስተምሩ።" },
          { en: "Establish safe, confidential reporting mechanisms and prevent sexual harassment.", am: "ደህንነቱ የተጠበቀ እና ሚስጥራዊ የሪፖርት ማቅረቢያ አሰራር ይዘርጉ፤ ወሲባዊ ትንኮሳንም ይከላከሉ።" },
          { en: "Encourage students to speak up and report abuse safely without fear of retaliation.", am: "ተማሪዎች የበቀል ፍርሃት ሳይኖርባቸው በደህንነት እንዲናገሩ እና ሪፖርት እንዲያደርጉ ያበረታቱ።" },
        ],
      },
      {
        id: "prev-workplace",
        title: { en: "D. Workplace Level", am: "መ. በስራ ቦታ ደረጃ" },
        paragraphs: [],
        bullets: [
          { en: "Promote respectful working environments and equal opportunities for all staff.", am: "ለሁሉም ሰራተኞች አክባሪ የስራ አካባቢ እና እኩል እድል ያረጋግጡ።" },
          { en: "Establish clear anti-harassment policies and confidential complaint channels.", am: "ግልጽ የጸረ-ትንኮሳ ፖሊሲዎችን እና ሚስጥራዊ የቅሬታ ማቅረቢያ መንገዶችን ያዘጋጁ።" },
        ],
      },
      {
        id: "prev-community",
        title: { en: "E. Community Level", am: "ሠ. በማህበረሰብ ደረጃ" },
        paragraphs: [],
        bullets: [
          { en: "Raise awareness about GBV and hold open community discussions.", am: "ስለ ጾታዊ ጥቃት ግንዛቤ ያሳድጉ እና ግልጽ የማህበረሰብ ውይይቶችን ያድርጉ።" },
          { en: "Support women's empowerment and actively engage men and boys in prevention.", am: "የሴቶችን አቅም መገንባት ይደግፉ፤ ወንዶችን እና ወጣቶችን በመከላከል ስራ ላይ በንቃት ያሳትፉ።" },
          { en: "Challenge victim-blaming and harmful social norms whenever you hear them.", am: "ተጎጂን መውቀስን እና ጎጂ ማህበራዊ ልማዶችን በሚሰሙበት ጊዜ ሁሉ ይቃወሙ።" },
        ],
      },
      {
        id: "upstander",
        title: { en: "Be an Upstander, Not a Bystander", am: "ተመልካች ሳይሆኑ ደጋፊ (Upstander) ይሁኑ" },
        paragraphs: [
          {
            en: "If you witness harassment or violence, prioritize safety first—never put yourself or the survivor in greater physical danger.",
            am: "ትንኮሳ ወይም ጥቃት ሲፈጸም ካዩ፣ በመጀመሪያ ለደህንነት ቅድሚያ ይስጡ—ራስዎን ወይም ተጎጂውን ለከፋ አካላዊ አደጋ በፍጹም አያጋልጡ።",
          },
        ],
        bullets: [
          { en: "Distract: Safely interrupt by asking a neutral question (like asking for directions) to help the person step away.", am: "ትኩረት መሳብ፡ ሰውየው ከሁኔታው እንዲርቅ ለመርዳት በሰላም የተለመደ ጥያቄ በመጠየቅ ሁኔታውን ያቋርጡ።" },
          { en: "Delegate: Alert security, a teacher, a driver, or authorities if someone is at risk.", am: "እርዳታ መጥራት፡ አንድ ሰው አደጋ ላይ ከሆነ ለጥበቃ፣ ለመምህር፣ ለሾፌር ወይም ለሚመለከተው አካል ያሳውቁ።" },
          { en: "Check in safely afterward: Privately ask the person if they are okay and offer support.", am: "ከዚያ በኋላ በደህንነት መጠየቅ፡ በግል ሰውየው ደህና መሆኑን ይጠይቁ እና ድጋፍ ያቅርቡ።" },
        ],
      },
    ],
  },
  {
    id: "REPORTING",
    slug: "reporting",
    icon: "reporting",
    title: {
      en: "How to Report Gender-Based Violence",
      am: "ጾታዊ ጥቃትን እንዴት ሪፖርት ማድረግ እንደሚቻል",
    },
    pageTitle: {
      en: "You Have the Right to Seek Help",
      am: "እርዳታ የመጠየቅ መብት አለዎት",
    },
    shortDesc: {
      en: "Understand where to report, step-by-step reporting guidance, and your rights to safety, medical care, and confidentiality.",
      am: "የት ሪፖርት ማድረግ እንደሚቻል፣ የደረጃ በደረጃ መመሪያ፣ እንዲሁም የደህንነት፣ የህክምና እና የምስጢራዊነት መብቶችዎን ይረዱ።",
    },
    intro: {
      en: "Seeking help is your right. You can seek medical care and support even if you are not ready to make a formal police report.",
      am: "እርዳታ መጠየቅ መብትዎ ነው። መደበኛ የፖሊስ ሪፖርት ለማቅረብ ዝግጁ ባይሆኑም እንኳን የህክምና እና ሌሎች ድጋፎችን ማግኘት ይችላሉ።",
    },
    sections: [
      {
        id: "where-to-report",
        title: { en: "A. Where to Report", am: "ሀ. የት ሪፖርት ማድረግ ይቻላል" },
        paragraphs: [],
        bullets: [
          { en: "Police stations (including specialized Women and Children units where available).", am: "ፖሊስ ጣቢያዎች (በሚገኙበት ቦታ ልዩ የሴቶችና ህጻናት ክፍሎችን ጨምሮ)።" },
          { en: "Relevant government support institutions.", am: "ሚመለከታቸው የመንግስት የድጋፍ ተቋማት።" },
          { en: "Hospitals and One-Stop Centers.", am: "ሆስፒታሎች እና የአንድ ማዕከል አገልግሎቶች (One-Stop Centers)።" },
          { en: "Legal aid organizations and trusted GBV support organizations.", am: "የህግ ድጋፍ ሰጪ ድርጅቶች እና የሚታመኑ የጾታዊ ጥቃት ድጋፍ ሰጪ ድርጅቶች።" },
          { en: "SafeHer's confidential reporting feature right on this platform.", am: "በዚህ መድረክ ላይ የሚገኘው የSafeHer ሚስጥራዊ የሪፖርት ማቅረቢያ አገልግሎት።" },
        ],
      },
      {
        id: "how-to-report",
        title: { en: "B. How to Report (Step-by-Step)", am: "ለ. እንዴት ሪፖርት ማድረግ ይቻላል (ደረጃ በደረጃ)" },
        paragraphs: [
          {
            en: "Important: Survivors should NOT be forced to provide physical evidence before receiving medical care or initial support.",
            am: "አስፈላጊ፡ ተጎጂዎች የህክምና እንክብካቤ ወይም የመጀመሪያ ድጋፍ ከማግኘታቸው በፊት ማስረጃ እንዲያቀርቡ መገደድ የለባቸውም።",
          },
        ],
        bullets: [
          { en: "1. Identify a safe way and time to reach out for help.", am: "1. እርዳታ ለመጠየቅ ደህንነቱ የተጠበቀ መንገድ እና ጊዜ ይምረጡ።" },
          { en: "2. Choose a trusted reporting or support service.", am: "2. የሚያምኑትን የሪፖርት ማቅረቢያ ወይም የድጋፍ አገልግሎት ይምረጡ።" },
          { en: "3. Explain what happened in your own words, if you feel comfortable.", am: "3. ምቾት ከተሰማዎት የተፈጠረውን በራስዎ ቃላት ያስረዱ።" },
          { en: "4. Share relevant details if you choose to make a formal report.", am: "4. መደበኛ ሪፖርት ለማቅረብ ከመረጡ አስፈላጊ መረጃዎችን ያጋሩ።" },
          { en: "5. Ask about available medical, legal, and psychological assistance.", am: "5. ስለሚገኙ የህክምና፣ የህግ እና የስነ-ልቦና ድጋፎች ይጠይቁ።" },
          { en: "6. Follow up with the service provider if it is safe to do so.", am: "6. ደህንነቱ የተጠበቀ ከሆነ ከአገልግሎት ሰጪው ጋር ክትትል ያድርጉ።" },
        ],
      },
      {
        id: "your-rights",
        title: { en: "C. Understanding Your Rights", am: "ሐ. መብቶችዎን መረዳት" },
        paragraphs: [],
        bullets: [
          { en: "The right to safety, dignity, and respectful treatment.", am: "የደህንነት፣ የክብር እና በአክብሮት የመስተናገድ መብት።" },
          { en: "The right to seek medical assistance and psychological support.", am: "የህክምና እርዳታ እና የስነ-ልቦና ድጋፍ የማግኘት መብት።" },
          { en: "The right to access legal support and information.", am: "የህግ ድጋፍ እና መረጃ የማግኘት መብት።" },
          { en: "The right to confidentiality, subject to applicable legal requirements.", am: "አግባብነት ባላቸው የህግ መስፈርቶች መሰረት የምስጢራዊነት መብት።" },
          { en: "The right to make informed decisions about your own support options.", am: "ስለሚገኙ የድጋፍ አማራጮች በመረጃ ላይ የተመሰረተ ውሳኔ የማድረግ መብት።" },
        ],
        note: {
          en: "Note: Specific reporting procedures and legal protections should always be reviewed against current Ethiopian laws and regulations.",
          am: "ማሳሰቢያ፡ ዝርዝር የሪፖርት ማቅረቢያ ሂደቶች እና የህግ ጥበቃዎች ሁልጊዜ ከወቅታዊ የኢትዮጵያ ህጎች እና ደንቦች ጋር መረጋገጥ አለባቸው።",
        },
      },
    ],
  },
  {
    id: "SUPPORTING_SURVIVORS",
    slug: "supporting-survivors",
    icon: "supporting",
    title: {
      en: "Supporting Survivors and Accessing Help",
      am: "ተጎጂዎችን መደገፍ እና እርዳታ ማግኘት",
    },
    pageTitle: {
      en: "How We Can Stand Together",
      am: "እንዴት አብረን መቆም እንደምንችል",
    },
    shortDesc: {
      en: "Guidance for friends, families, teachers, and employers—what to avoid saying and how to access Ethiopian support resources.",
      am: "ለጓደኞች፣ ለቤተሰቦች፣ ለመምህራን እና ለአሰሪዎች መመሪያ—መባል የሌለባቸው ቃላት እና የኢትዮጵያ የድጋፍ አማራጮች።",
    },
    intro: {
      en: "When a survivor opens up, how we respond matters deeply. Compassionate listening helps survivors heal and access safe services.",
      am: "አንድ ተጎጂ ችግሩን ሲያጋራ፣ የምንሰጠው ምላሽ ትልቅ ዋጋ አለው። በርህራሄ ማዳመጥ ተጎጂዎች እንዲያገግሙ እና ደህንነታቸው የተጠበቀ አገልግሎት እንዲያገኙ ይረዳል።",
    },
    sections: [
      {
        id: "stand-together",
        title: { en: "Recognizing Signs, Approaching Safely, and Listening", am: "ምልክቶችን መለየት፣ በደህንነት መቅረብ እና ማዳመጥ" },
        paragraphs: [
          {
            en: "Friends, family members, teachers, employers, and community members can all play a supportive role without taking control away from the survivor.",
            am: "ጓደኞች፣ የቤተሰብ አባላት፣ መምህራን፣ አሰሪዎች እና የማህበረሰብ አባላት የተጎጂውን ውሳኔ ሳይነጥቁ ሁሉም ደጋፊ ሚና መጫወት ይችላሉ።",
          },
        ],
        bullets: [
          { en: "Notice signs gently: sudden isolation, unexplained fear, absences from school/work, or distress.", am: "ምልክቶችን በጥንቃቄ ያስተውሉ፡ ድንገተኛ መገለል፣ ያልታወቀ ፍርሃት፣ ከትምህርት/ከስራ መቅረት ወይም ጭንቀት።" },
          { en: "Approach privately when it is safe—never confront an abuser or discuss it in front of them.", am: "ደህንነቱ የተጠበቀ ሲሆን በግል ያነጋግሩ—በፍጹም አጥቂውን አይጋፈጡ ወይም በአጥቂው ፊት አይወያዩ።" },
          { en: "Listen patiently, avoid victim-blaming, and maintain strict confidentiality.", am: "በትዕግስት ያዳምጡ፣ ተጎጂን ከመውቀስ ይቆጠቡ እና ጥብቅ ምስጢራዊነትን ይጠብቁ።" },
          { en: "Share information about professional services and offer to help connect them if they wish.", am: "ስለ ባለሙያ አገልግሎቶች መረጃ ያጋሩ እና ከፈለጉ እንዲገናኙ ለመርዳት ፈቃደኛ ይሁኑ።" },
        ],
      },
    ],
    neverSayItems: [
      {
        id: "ns-1",
        phrase: { en: "\"Why didn't you leave?\"", am: "\"ለምን ጥለህ/ሽ አልወጣህም/ሽም?\"" },
        whyHarmful: {
          en: "Leaving can be dangerous, financially impossible, or emotionally overwhelming. This question blames the survivor instead of the abuser.",
          am: "መውጣት አደገኛ፣ በገንዘብ የማይቻል ወይም በስሜት ከባድ ሊሆን ይችላል። ይህ ጥያቄ በአጥቂው ፋንታ ተጎጂውን ይወቅሳል።",
        },
      },
      {
        id: "ns-2",
        phrase: { en: "\"What were you wearing?\"", am: "\"ምን ለብሰህ/ሽ ነበር?\"" },
        whyHarmful: {
          en: "Clothing never causes or excuses violence. Asking this shifts blame onto the survivor and deepens shame.",
          am: "አለባበስ በፍጹም የጥቃት ምክንያት አይደለም። ይህን መጠየቅ ጥፋቱን ወደ ተጎጂው ያዞራል እና ሀፍረትን ይጨምራል።",
        },
      },
      {
        id: "ns-3",
        phrase: { en: "\"Are you sure it happened?\"", am: "\"እርግጠኛ ነህ/ሽ እንደተፈጠረ?\"" },
        whyHarmful: {
          en: "Doubting a survivor makes them feel isolated and silences them from seeking vital medical or legal help.",
          am: "ተጎጂን መጠራጠር ብቸኝነት እንዲሰማው ያደርጋል እና አስፈላጊ የህክምና ወይም የህግ እርዳታ እንዳይጠይቅ ዝም ያሰኘዋል።",
        },
      },
      {
        id: "ns-4",
        phrase: { en: "\"Why didn't you report earlier?\"", am: "\"ለምን ቀደም ብለህ/ሽ ሪፖርት አላደረግህም/ሽም?\"" },
        whyHarmful: {
          en: "Fear, trauma, stigma, and lack of safe access often delay reporting. Survivors deserve support whenever they speak up.",
          am: "ፍርሃት፣ የስነ-ልቦና ቀውስ፣ መገለል እና ደህንነቱ የተጠበቀ አገልግሎት ማጣት ሪፖርት ማድረግን ያዘገያሉ። ተጎጂዎች በተናገሩበት ጊዜ ሁሉ ድጋፍ ይገባቸዋል።",
        },
      },
      {
        id: "ns-5",
        phrase: { en: "\"You must have done something wrong.\"", am: "\"የሆነ ስህተት ሰርተህ/ሽ መሆን አለበት።\"" },
        whyHarmful: {
          en: "No one deserves violence. Placing responsibility on the survivor reinforces abuse and prevents healing.",
          am: "ማንም ሰው ጥቃት አይገባውም። ኃላፊነትን በተጎጂው ላይ መጣል ጥቃትን ያጠናክራል እና ማገገምን ያግዳል።",
        },
      },
    ],
    ethiopiaNote: {
      title: {
        en: "Ethiopian GBV Awareness & Support Resources",
        am: "በኢትዮጵያ የጾታዊ ጥቃት ግንዛቤ እና የድጋፍ መረጃዎች",
      },
      paragraphs: [
        {
          en: "In Ethiopia, women's rights, child protection, and protection against forced and child marriage are important priorities across communities, schools, health centers, and justice institutions.",
          am: "በኢትዮጵያ የሴቶች መብቶች፣ የህጻናት ጥበቃ እና ከግዳጅና ከልጅነት ጋብቻ መከላከል በማህበረሰቦች፣ በትምህርት ቤቶች፣ በጤና ተቋማት እና በፍትህ አካላት ዘንድ ቅድሚያ የሚሰጣቸው ጉዳዮች ናቸው።",
        },
        {
          en: "To avoid sharing unverified or outdated numbers, SafeHer does not invent external phone numbers or organizations here. Verified local services added by authorized administrators appear in the Support Directory and below.",
          am: "ያልተረጋገጡ ወይም ያለፈባቸው ስልክ ቁጥሮችን ላለማጋራት፣ SafeHer የውጭ ስልክ ቁጥሮችን ወይም ድርጅቶችን እዚህ አይፈጥርም። በተፈቀደላቸው አስተዳዳሪዎች የተረጋገጡ የአካባቢ አገልግሎቶች በድጋፍ ማውጫው (Support Directory) እና ከዚህ በታች ይታያሉ።",
        },
      ],
      bullets: [
        {
          en: "Use SafeHer's Get Support page to browse verified or pending local hospitals, One-Stop Centers, police units, and legal aid services.",
          am: "የተረጋገጡ ወይም በሂደት ላይ ያሉ የአካባቢ ሆስፒታሎችን፣ የአንድ ማዕከል አገልግሎቶችን፣ ፖሊስ ክፍሎችን እና የህግ ድጋፍ ሰጪዎችን ለማየት የSafeHerን 'ድጋፍ ያግኙ' ገጽ ይጠቀሙ።",
        },
        {
          en: "Medical care, psychosocial counseling, and legal aid may be available through public hospitals, One-Stop Centers, and recognized legal aid or women's support institutions.",
          am: "የህክምና እንክብካቤ፣ የስነ-ልቦና ምክር እና የህግ ድጋፍ በህዝብ ሆስፒታሎች፣ በአንድ ማዕከል አገልግሎቶች እና በታወቁ የህግ ድጋፍ ወይም የሴቶች ድጋፍ ሰጪ ተቋማት በኩል ሊገኙ ይችላሉ።",
        },
      ],
    },
  },
];
