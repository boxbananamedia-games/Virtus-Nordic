import type { Lang } from "./content";

/**
 * Copy for the parts of the site added after the original five pages: the
 * contact form's states, the privacy page, the Unruled case study, and the
 * additions to the About page. Kept apart from content.ts only to keep that
 * file readable; the shape is the same, one object per language.
 */

type Extra = {
  contactForm: {
    note: string;
    sending: string;
    sentTitle: string;
    sentBody: string;
    again: string;
    /** Shown when the server could not take the message at all. */
    failed: string;
    openMail: string;
    privacy: string;
    privacyLink: string;
  };
  footer: { privacy: string; cvr: string };
  unruled: {
    label: string;
    title: string;
    lead: string;
    body: string;
    factsLabel: string;
    facts: { k: string; v: string }[];
    appStore: string;
    support: string;
    note: string;
  };
  about: {
    toolsLabel: string;
    toolsHeadline: string;
    tools: { k: string; v: string }[];
    linksLabel: string;
    siteLabel: string;
    siteHeadline: string;
    siteIntro: string;
    site: { k: string; v: string }[];
  };
  privacy: {
    metaTitle: string;
    metaDescription: string;
    title: string;
    updated: string;
    intro: string;
    sections: { h: string; p: string[] }[];
  };
};

export const extra: Record<Lang, Extra> = {
  da: {
    contactForm: {
      note: "Beskeden sendes direkte til mig.",
      sending: "Sender…",
      sentTitle: "Tak, din besked er modtaget",
      sentBody: "Jeg vender personligt tilbage til dig.",
      again: "Skriv en besked mere",
      failed: "Beskeden kunne ikke sendes herfra lige nu.",
      openMail: "Send den fra dit mailprogram i stedet",
      privacy: "Jeg bruger kun dine oplysninger til at svare dig.",
      privacyLink: "Læs privatlivspolitikken",
    },
    footer: { privacy: "Privatlivspolitik", cvr: "CVR" },
    unruled: {
      label: "Bygget af Virtus Nordic",
      title: "Unruled",
      lead: "En fokus-app til iPhone, der blokerer de apps og hjemmesider, som æder din dag.",
      body: "De fem koncepter herunder er studier. Unruled er et rigtigt produkt, tegnet, bygget og drevet af Virtus Nordic. Den svære del er ikke skærmene. Det er at blokere apps og hjemmesider på en iPhone uden at se, hvad brugeren laver.",
      factsLabel: "Sådan er den bygget",
      facts: [
        {
          k: "App-blokering",
          v: "Apples Screen Time-ramme. iOS udleverer kun anonyme nøgler, så appen kan ikke se, hvilke apps du har valgt.",
        },
        {
          k: "Hjemmeside-blokering",
          v: "Et lokalt filter på selve telefonen. Din trafik sendes ikke gennem nogen server.",
        },
        {
          k: "Ingen konto nødvendig",
          v: "Blokeringslister, tidsplaner og historik bliver på telefonen. Konto er et tilvalg.",
        },
        {
          k: "Ingen sporing",
          v: "Ingen analyse-, reklame- eller sporingsværktøjer i appen.",
        },
      ],
      appStore: "Se den i App Store",
      support: "Support og vilkår",
      note: "Oplysningerne følger appens egen privatlivspolitik.",
    },
    about: {
      toolsLabel: "Værktøjskassen",
      toolsHeadline: "Det jeg bygger med",
      tools: [
        { k: "iPhone", v: "Swift og Apples egne rammer, som i Unruled." },
        { k: "Web", v: "React og TypeScript, som på siden her." },
        { k: "Data", v: "Postgres via Supabase til bookinger, beskeder og statistik." },
        { k: "AI", v: "Sprogmodeller med værktøjer, som i agent-demoen." },
        { k: "3D", v: "WebGL i browseren, som telefonerne på forsiden." },
        { k: "Drift", v: "Vercel og Cloudflare." },
      ],
      linksLabel: "Find mig her",
      siteLabel: "Siden du kigger på",
      siteHeadline: "Den her side er også et stykke arbejde",
      siteIntro:
        "Jeg har bygget den selv, fra bunden. Det meste af arbejdet kan man ikke se, så her er det skrevet ned.",
      site: [
        {
          k: "3D uden at straffe telefonen",
          v: "Telefonerne på forsiden er rigtige 3D-modeller. De hentes kun på computere, der kan trække dem. Mobiler får en let udgave.",
        },
        {
          k: "Besøgstal uden cookies",
          v: "Siden tæller selv sine besøg. Ingen cookies, ingen tredjepart, og intet der kan udpege en person.",
        },
        {
          k: "To sprog med hver sin adresse",
          v: "Dansk og engelsk har egne adresser, så søgemaskiner og besøgende lander det rigtige sted.",
        },
        {
          k: "Formularer der ender hos mig",
          v: "Bookinger og beskeder gemmes i min egen database og sendes til min indbakke.",
        },
        {
          k: "En demo med rigtig AI",
          v: "Agent-demoen kan køre på en rigtig sprogmodel, der selv slår op, før den svarer.",
        },
      ],
    },
    privacy: {
      metaTitle: "Privatlivspolitik · Virtus Nordic",
      metaDescription:
        "Hvilke oplysninger virtusnordic.com behandler, hvorfor, og hvilke rettigheder du har.",
      title: "Privatlivspolitik",
      updated: "Senest opdateret 14. december 2026",
      intro:
        "Her står, hvilke oplysninger denne hjemmeside behandler, og hvorfor. Den korte version: siden bruger ingen cookies og ingen sporing, og jeg bruger kun det, du selv skriver til mig, til at svare dig.",
      sections: [
        {
          h: "Hvem er ansvarlig",
          p: [
            "Virtus Nordic, ved Alexander Estrada Magnussen, Aalborg, Danmark, er dataansvarlig. Skriv til alex@virtusnordic.com, hvis du har spørgsmål.",
          ],
        },
        {
          h: "Når du booker et møde eller sender en besked",
          p: [
            "Jeg modtager det, du skriver i formularen: navn, e-mail og eventuelt telefon, virksomhed, ønsket tidspunkt og din besked.",
            "Jeg bruger oplysningerne til at svare dig og aftale et møde. Grundlaget er, at du selv har bedt om kontakt, og min berettigede interesse i at besvare henvendelser (databeskyttelsesforordningens artikel 6, stk. 1, litra b og f).",
            "Henvendelser, der ikke fører til et samarbejde, slettes senest 12 måneder efter vores sidste kontakt.",
          ],
        },
        {
          h: "Besøgsstatistik",
          p: [
            "Siden tæller sine egne sidevisninger. Den gemmer, hvilken side der blev vist, sproget, om det var mobil, tablet eller computer, og hvilket websted du kom fra (kun domænenavnet).",
            "Der gemmes ingen IP-adresse, ingen cookie og intet id, så tallene kan ikke føres tilbage til dig. Derfor er der heller ingen cookie-banner.",
          ],
        },
        {
          h: "AI-demoen",
          p: [
            "Skriver du selv en besked i agent-demoen, sendes teksten til Anthropic, som leverer sprogmodellen, for at lave svaret. Siden gemmer ikke beskeden. Skriv ikke personlige oplysninger i demoen.",
          ],
        },
        {
          h: "Hvem der hjælper med at drive siden",
          p: [
            "Jeg bruger databehandlere til drift: Vercel (hosting), Supabase (database), Resend (afsendelse af e-mail) og Anthropic (sprogmodel i demoen). De behandler kun oplysninger på mine vegne. Nogle af dem kan behandle data uden for EU på et lovligt overførselsgrundlag, typisk EU-Kommissionens standardkontrakter.",
            "Jeg sælger ikke oplysninger og deler dem ikke med andre.",
          ],
        },
        {
          h: "Dine rettigheder",
          p: [
            "Du kan få indsigt i de oplysninger, jeg har om dig, få dem rettet eller slettet, og gøre indsigelse mod behandlingen. Skriv til alex@virtusnordic.com.",
            "Du kan klage til Datatilsynet på datatilsynet.dk.",
          ],
        },
      ],
    },
  },
  en: {
    contactForm: {
      note: "The message goes straight to me.",
      sending: "Sending…",
      sentTitle: "Thank you, your message has arrived",
      sentBody: "I will get back to you personally.",
      again: "Write another message",
      failed: "The message could not be sent from here just now.",
      openMail: "Send it from your mail program instead",
      privacy: "I only use your details to answer you.",
      privacyLink: "Read the privacy policy",
    },
    footer: { privacy: "Privacy policy", cvr: "CVR" },
    unruled: {
      label: "Built by Virtus Nordic",
      title: "Unruled",
      lead: "A focus app for iPhone that blocks the apps and websites that eat your day.",
      body: "The five concepts below are studies. Unruled is a real product, designed, built and run by Virtus Nordic. The hard part is not the screens. It is blocking apps and websites on an iPhone without seeing what the user does.",
      factsLabel: "How it is built",
      facts: [
        {
          k: "App blocking",
          v: "Apple's Screen Time framework. iOS hands over anonymous tokens only, so the app cannot see which apps you chose.",
        },
        {
          k: "Website blocking",
          v: "A local filter on the phone itself. Your traffic is not routed through any server.",
        },
        {
          k: "No account needed",
          v: "Blocklists, schedules and history stay on the phone. An account is optional.",
        },
        {
          k: "No tracking",
          v: "No analytics, advertising or tracking tools in the app.",
        },
      ],
      appStore: "See it in the App Store",
      support: "Support and terms",
      note: "These details follow the app's own privacy policy.",
    },
    about: {
      toolsLabel: "The toolbox",
      toolsHeadline: "What I build with",
      tools: [
        { k: "iPhone", v: "Swift and Apple's own frameworks, as in Unruled." },
        { k: "Web", v: "React and TypeScript, as on this site." },
        { k: "Data", v: "Postgres through Supabase for bookings, messages and statistics." },
        { k: "AI", v: "Language models with tools, as in the agent demo." },
        { k: "3D", v: "WebGL in the browser, like the phones on the front page." },
        { k: "Hosting", v: "Vercel and Cloudflare." },
      ],
      linksLabel: "Find me here",
      siteLabel: "The site you are looking at",
      siteHeadline: "This site is a piece of work too",
      siteIntro:
        "I built it myself, from scratch. Most of the work is invisible, so here it is written down.",
      site: [
        {
          k: "3D without punishing the phone",
          v: "The phones on the front page are real 3D models. They load only on computers that can run them. Mobiles get a light version.",
        },
        {
          k: "Visitor numbers without cookies",
          v: "The site counts its own visits. No cookies, no third party, and nothing that could single out a person.",
        },
        {
          k: "Two languages, each with its own address",
          v: "Danish and English have their own addresses, so search engines and visitors land in the right place.",
        },
        {
          k: "Forms that end up with me",
          v: "Bookings and messages are stored in my own database and sent to my inbox.",
        },
        {
          k: "A demo with real AI",
          v: "The agent demo can run on a real language model that looks things up before it answers.",
        },
      ],
    },
    privacy: {
      metaTitle: "Privacy policy · Virtus Nordic",
      metaDescription:
        "What information virtusnordic.com processes, why, and which rights you have.",
      title: "Privacy policy",
      updated: "Last updated 14 December 2026",
      intro:
        "This page says what information this website processes, and why. The short version: the site uses no cookies and no tracking, and I only use what you write to me to answer you.",
      sections: [
        {
          h: "Who is responsible",
          p: [
            "Virtus Nordic, by Alexander Estrada Magnussen, Aalborg, Denmark, is the data controller. Write to alex@virtusnordic.com with any question.",
          ],
        },
        {
          h: "When you book a meeting or send a message",
          p: [
            "I receive what you write in the form: name, email and optionally phone, company, preferred time and your message.",
            "I use it to answer you and arrange a meeting. The basis is that you asked for contact yourself, and my legitimate interest in answering enquiries (GDPR article 6(1)(b) and (f)).",
            "Enquiries that do not lead to a collaboration are deleted no later than 12 months after our last contact.",
          ],
        },
        {
          h: "Visitor statistics",
          p: [
            "The site counts its own page views. It stores which page was shown, the language, whether it was a mobile, tablet or computer, and which website you came from (the domain name only).",
            "No IP address, cookie or identifier is stored, so the numbers cannot be traced back to you. That is also why there is no cookie banner.",
          ],
        },
        {
          h: "The AI demo",
          p: [
            "If you write your own message in the agent demo, the text is sent to Anthropic, which provides the language model, to produce the answer. The site does not store the message. Do not enter personal information in the demo.",
          ],
        },
        {
          h: "Who helps run the site",
          p: [
            "I use processors to run it: Vercel (hosting), Supabase (database), Resend (sending email) and Anthropic (the language model in the demo). They only process information on my behalf. Some of them may process data outside the EU on a lawful transfer basis, typically the European Commission's standard contractual clauses.",
            "I do not sell information or share it with anyone else.",
          ],
        },
        {
          h: "Your rights",
          p: [
            "You can ask to see the information I hold about you, have it corrected or deleted, and object to the processing. Write to alex@virtusnordic.com.",
            "You can complain to the Danish Data Protection Agency at datatilsynet.dk.",
          ],
        },
      ],
    },
  },
};
