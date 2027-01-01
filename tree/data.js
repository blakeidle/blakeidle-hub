/* Verified hub and Grok-work catalogs for /tree/.
   Counts come from the entries listed here. No invented pages. */
(function (root) {
  function e(name, href, desc) {
    return { name: name, href: href, desc: desc };
  }

  var muse = [
    e("Universal Unity Currency (Spark)", "https://muse.ai/s/universal-unity-currency-xgxl6xi2xmxhf6xxa/mqqdQ-lNaAnSxookgIEw9bo13lu8DOhvHT-P7iSgDfI", "Muse.ai application listed on the hub home."),
    e("Apps Dashboard Mockup", "https://muse.ai/s/apps-dashboard-mockup-lxv6xxxoyz7cxgxd/nWMP30PTIRKbk9pQPWnKW-QljbzH5c8SAngFfISHOWQ", "Muse.ai application listed on the hub home."),
    e("BTC Tape Charts", "https://muse.ai/s/btc-tape-charts-xhu6xxxkxv6synr/fAI3alngtFzlLw2c873CF_OKwUjJOvX0d0VmxAXLfck", "Muse.ai application listed on the hub home."),
    e("Collab Map: All Apps as One", "https://muse.ai/s/collab-map-all-apps-as-one-wxp6xxxkxtfbxzxbxu/lIxtBiulyD9rCkelkXExU4T91DOWAyfwO3_F8eV-apg", "Muse.ai application listed on the hub home."),
    e("Collective Timeline", "https://muse.ai/s/collective-timeline-zxg70fxefxixoxtv/tebKZ2DNKdZmmbJdbc01_nPnolRvxi71qa0P2vkfXdI", "Muse.ai application listed on the hub home."),
    e("Coriolis Effect", "https://muse.ai/s/coriolis-effect-xqs6xpxqxgq6g5s/lLsT_BLZdzuCiBk3TuMLo2dyrbe8V6_f8Zr7ki8lNFA", "Muse.ai application listed on the hub home."),
    e("Energy In and Out by Site vs. the Moon", "https://muse.ai/s/energy-in-and-out-by-site-vs-the-moon-xlw6xvvxof1c05/ZbH43d1OZQENkes1SmI3nC4YSyp2e2XurnvDx1LBm7g", "Muse.ai application listed on the hub home."),
    e("Free Tree Open Testing", "https://muse.ai/s/free-tree-open-testing-xrxd6xxn2kxrxgxwxp/4vBLaRVExLrIqHBC9iH-SpRLzWr46GnvIrM05BfyPgY", "Muse.ai application listed on the hub home."),
    e("Golden Rules", "https://muse.ai/s/golden-rules-xed71ztkxkxlt8/qTQvmJg_wQgRqtZ6O34xQ6gkGGwS9rV-ICf18JLTeFk", "Muse.ai application listed on the hub home."),
    e("Landscape-Pattern Theory & APRT", "https://muse.ai/s/landscape-pattern-theory-and-aprt-xkxr6xqoxrkxkxmxyxi/SoSPmL7BRFBQ1EUoSYikAOOYaTmbOLF_XbwZQIQJBfM", "Muse.ai application listed on the hub home."),
    e("Login Time Graph", "https://muse.ai/s/login-time-graph-xfa6xvxk1xzx0007/9NnvCNrty7HjldDEhFM6kLvjuN64AG-N0UgWDuCk10M", "Muse.ai application listed on the hub home."),
    e("Mass Production Ingredients", "https://muse.ai/s/mass-production-ingredients-ri6xi3xsxtxqxmxfj/eYYwb7fiw_PuoJe9jjZMmpLj5K8sWv_znfI1phvMtG8", "Muse.ai application listed on the hub home."),
    e("Oldschool", "https://muse.ai/s/oldschool-pi6xvxvijixqxrxv/KiPphOZprBEzPfu9EgYsOajU-ucZHlzb1-4ZaXx0kNA", "Muse.ai application listed on the hub home."),
    e("One Proof Framework", "https://muse.ai/s/one-proof-framework-oxq6xwxtsxezbjs/qN5PTqYooP2ivbKY5N7M-DwMHQjan2DzJ__hMmAYHtg", "Muse.ai application listed on the hub home."),
    e("Polymarket Flash Study (Full 5)", "https://muse.ai/s/polymarket-flash-study-full-5-7ffa7842-xsp6xxmxxemxsqxq/MKIHS1ZyqxjWtwylNVSD_4YgGdS3i92LIUIFYq0206Q", "Muse.ai application listed on the hub home."),
    e("Proximity Opportunity Feed", "https://muse.ai/s/proximity-opportunity-feed-xhxc6x0j1txvixtxp/Bkicl0x9Rm3fyYjvZwpUf9Sl4CqG97vHw7quzCBe6aQ", "Muse.ai application listed on the hub home."),
    e("Quantum Network", "https://muse.ai/s/quantum-network-xaxn701qxnvzxexc/bjx3DVJkbcdu8EUcuki9UoIBUAnqMk2m0-S67oXZvNc", "Muse.ai application listed on the hub home."),
    e("Quantum Plate", "https://muse.ai/s/quantum-plate-xaw6xdxaxtkfxrx0xq/1dZ0WJHtpX9e80VXYckYGVbxwMXprALlHJXDNLZGqpA", "Muse.ai application listed on the hub home."),
    e("Reel Studio", "https://muse.ai/s/reel-studio-xnb6xxxxjxqxhonl/WMTxXFpljUGlDF1pjnC3jMvYJHwOiA7nD4OxVTDo2AE", "Muse.ai application listed on the hub home."),
    e("Seven Days Sample Run", "https://muse.ai/s/seven-days-sample-run-xor6xxxkxyixkxz9e/UVAzbAURmnrX3CBt3mGQVMZ0GwT8Ximt9kyFpsjf6vE", "Muse.ai application listed on the hub home."),
    e("Spacetime Continuum", "https://muse.ai/s/spacetime-continuum-gu6xl9exoxaxswy/ORvY8x5KHJ1ToGUQXtvC-55q8pDsaaABn192sAa0-BQ", "Muse.ai application listed on the hub home."),
    e("Spark Currency", "https://muse.ai/s/spark-currency-sxf6xvvxyqxsxtgxs/b9D9lJATBAGPChXnBajeRFX8G_Phd0CXZikuUVZdGRE", "Muse.ai application listed on the hub home."),
    e("Spark Residual Flow", "https://muse.ai/s/spark-residual-flow-rf6x0vxlpwwxv7/5i4Mayxsdof4pI6qWdogFKENWhSWP4SSeHCzoifHctE", "Muse.ai application listed on the hub home."),
    e("TU, Pi, e, A (Plain Words)", "https://muse.ai/s/tu-pi-e-a-plain-words-tc6xtxg32j6xdxj/n9YaWCPU3GgvIAOUhjk_a8EVMUI7wiqJuafIhHpCA1s", "Muse.ai application listed on the hub home."),
    e("Worlds Hub", "https://muse.ai/s/worlds-hub-ig6xxxqsxgxlgnxc/K8Kkgjs-A7L4YeB1ZtbE4LEa0NXmcIliX7kpsLCtlYU", "Muse.ai application listed on the hub home."),
    e("(LPT) Landscape Pattern Theory", "https://muse.ai/s/landscape-pattern-xal71xgmxhaxcxzk/pzdeAU_XPPICWa935H83lpivi7_oTH4iibBcvnZrl48", "Muse.ai application listed on the hub home."),
    e("A/C altruistic currency", "https://muse.ai/s/free-exchange-xjh6xvvxoxcxvxk8f/GT8bizKBa-4FeL7rn3TGqNy33xusT4Txmh-XHyasl2g", "Muse.ai application listed on the hub home."),
    e("Amendment Measuring Tape", "https://muse.ai/s/amendment-measuring-tape-xzw6xvvxoouxcon/Ea7UpieKBr6jJhY7GmDPHzC-0urx01DzGXxU1-7zjx4", "Muse.ai application listed on the hub home."),
    e("Concept Visualization Learning Guide", "https://muse.ai/s/concept-visualization-learning-guide-fxj6xexcxyfxmuxvxx/e8gp0nJSUZGHb4bneCKirZWwyrQuOvUljr2s41Xz1MY", "Muse.ai application listed on the hub home."),
    e("Contest Statement", "https://muse.ai/s/contest-statement-pr74exyb3xelp/FpGJTYQdromviyHH5Ozcrfw-VKJ0Mnm1jixzKHU6rOY", "Muse.ai application listed on the hub home."),
    e("Less Strain, More Possibility", "https://muse.ai/s/less-strain-more-possibility-xek6xikxrxjxbxw8m/Dl1JM-ZY0uHPW9tjDYxycLlrjCiPOiHDYBS1cKn700k", "Muse.ai application listed on the hub home."),
    e("Masterpiece of Concepts", "https://muse.ai/s/masterpiece-of-concepts-pw6xvvxotxui2xp/RCSJLjY6Vzu47CeykYgTxfWDoyNDS60C_qiAjoP8N2o", "Muse.ai application listed on the hub home."),
    e("Amendment Plate 07", "https://muse.ai/s/amendment-plate-07-xgr79xg9xp4oxkg/Bzc41PmtT2d0LPn0cHAQqMyJIcVw3GYz3wdXJxsuKj0", "Muse.ai application listed on the hub home.")
  ];

  var hub = {
    id: "hub",
    title: "Hub subject tree",
    root: "Hub library",
    unit: "pages",
    note: "Bar length is the number of real pages, apps, and connected sites in that subtopic.",
    categories: [
      {
        id: "core",
        name: "Core hub pages",
        color: "#3B82F6",
        fill: "#DBEAFE",
        border: "#3B82F6",
        subtopics: [
          {
            id: "home-about",
            name: "Home and about",
            entries: [
              e("Hub home", "/", "Shared apps, pages, and builds in one place."),
              e("About", "/about/", "Biography notes and connected hub pages."),
              e("Blake Idle wiki", "/wiki/", "Public wiki of work, theory, and December 2026 notes."),
              e("Files by subject", "/files/", "Counts and sizes by subject. No file names."),
              e("Collabs", "/collabs/", "Credits page with equal credit and no ranking.")
            ]
          },
          {
            id: "maps-gaps",
            name: "Maps and gaps",
            entries: [
              e("Cross share", "/flow/", "Definitions, a local chat, a ledger, and a hub link diagram."),
              e("Open gaps", "/open-gaps/", "Have compared with need on the live beta."),
              e("Subject tree", "/tree/", "This page. Two subject trees of verified hub work."),
              e("Concept Impact beta", "/beta/", "Connection map of recorded concepts and links."),
              e("Spark share", "/beta/spark-share/", "Concept illustration. Shares always add up to 1.")
            ]
          }
        ]
      },
      {
        id: "theory",
        name: "Theory and scoring",
        color: "#EA580C",
        fill: "#FFEDD5",
        border: "#EA580C",
        subtopics: [
          {
            id: "impact-spark",
            name: "Impact and spark",
            entries: [
              e("Concept Impact beta", "/beta/", "63 concepts and 74 links, with confirmed, assumed, or closed labels."),
              e("One spark, every name", "/levels/#spark", "A name, date, and time stay in the browser and make the same spark."),
              e("Spark share", "/beta/spark-share/", "One spark splits by closeness. A thought, not a measured result."),
              e("TechJelly theory in practice", "/techjelly/#strain", "Landscape-Pattern Theory and the sparks economy on this hub.")
            ]
          },
          {
            id: "weakest-amend",
            name: "Weakest link and Amendment",
            entries: [
              e("Weakest-link guide", "/weakest-link/", "Teaching guide and live scorer. A high average cannot hide one badly hurt party."),
              e("Amendment Plate 07", "https://juniper-brave-fern-river.grok.me/", "Original Amendment plate listed on the hub home."),
              e("Amendment expanded plate", "https://quartz-heart-island-reef.grok.me/", "Expanded plate with APRT v0.1 and the CALE-LENS dashboard."),
              e("APRT interactive explorer", "https://aprt-v0-1-interactive-explorer-and-3-udvc.pages.grok.bot/", "Live Page for frozen APRT v0.1."),
              e("Amendment Impact spec", "https://amendment-impact-spec-and-scoring-model-kxut.pages.grok.bot/", "Spec and scoring model, v0.2 draft."),
              e("LPT + APRT", "https://lpt-plus-aprt-rework-stress-test-skas.pages.grok.bot/", "Landscape-Pattern Theory beside frozen APRT v0.1.")
            ]
          }
        ]
      },
      {
        id: "learn",
        name: "Learning and courses",
        color: "#0E7C7B",
        fill: "#CCFBF1",
        border: "#0E7C7B",
        subtopics: [
          {
            id: "courses",
            name: "Courses",
            entries: [
              e("God's Kingdom", "/gods-kingdom/#learn", "Sacred texts side by side. Public-domain translations."),
              e("Potential energy course", "/pe/", "Gravitational PE, elastic PE, and wasted entry."),
              e("Converters", "/converters/", "Five families of encoders, decoders, codecs, and converters."),
              e("Act–React", "/act-react/", "Probability lab with past, action, and reaction nodes.")
            ]
          },
          {
            id: "reference",
            name: "Reference",
            entries: [
              e("Files by subject", "/files/", "Counts and sizes of Downloads and Desktop files by subject."),
              e("Hydrogen to Einsteinium", "https://hydrogen-to-einsteinium-ytur.pages.cursorusercontent.com/", "League ladder with a periodic-table layout."),
              e("One fraction, four lenses", "https://one-fraction-four-lenses-reading-tu-pi-e-wrje.pages.grok.bot/", "A reading through music, alphabet, primes, and a timeline."),
              e("Distance", "https://what-still-holds-at-any-distance-xpu4.pages.grok.bot/", "Thirteen connections scored on six PERIOD components.")
            ]
          }
        ]
      },
      {
        id: "music",
        name: "Music and creative",
        color: "#65A30D",
        fill: "#ECFCCB",
        border: "#65A30D",
        subtopics: [
          {
            id: "songs",
            name: "Songs",
            entries: [
              e("Song correlation", "/music/", "How the songs come together, plus the public @bidle catalog."),
              e("@bidle on Suno", "https://suno.com/@bidle", "Public Suno profile linked from the music page."),
              e("Doctor Who", "https://suno.com/s/LVRHP0vosWkvrTlj", "Song named on the About page, dated December 2, 2026.")
            ]
          },
          {
            id: "muse",
            name: "Muse.ai apps",
            entries: muse
          }
        ]
      },
      {
        id: "tools",
        name: "Builds and tools",
        color: "#7C3AED",
        fill: "#EDE9FE",
        border: "#7C3AED",
        subtopics: [
          {
            id: "hub-builds",
            name: "Hub builds",
            entries: [
              e("Converters", "/converters/", "Reference page for five converter families."),
              e("Lego", "/lego/", "Open staging page. No set is on file yet."),
              e("Act–React", "/act-react/", "Probability lab already on this hub."),
              e("Potential energy course", "/pe/", "Course desk already on this hub."),
              e("Cross share", "/flow/", "Local chat, ledger, and hub link diagram.")
            ]
          },
          {
            id: "grok-apps",
            name: "Grok Build apps",
            entries: [
              e("combo-power", "https://combo-power.apps.grok.bot/", "Grok Build app listed on the hub home. It currently asks visitors to sign in."),
              e("one-organizer", "https://one-organizer.apps.grok.bot/", "Live Grok Build app. HTTP 200 on 20 Dec 2026. The public title is the generic Grok Build app title."),
              e("Residue", "https://pearl-zenith-gold-lake.grok.me/", "Prime-number pattern recognition field guide."),
              e("Quorum", "https://brick-lagoon-charm-lark.grok.me/", "Daily skill baseline.")
            ]
          }
        ]
      },
      {
        id: "sites",
        name: "Connected sites",
        color: "#0891B2",
        fill: "#CFFAFE",
        border: "#0891B2",
        subtopics: [
          {
            id: "domains",
            name: "Domains",
            entries: [
              e("hub.blakeidle.com", "https://hub.blakeidle.com/", "This hub. blakeidle.com forwards here."),
              e("techjelly.com", "https://techjelly.com/", "Live TechJelly site. Consultations are free."),
              e("axonolgy.com", "https://axonolgy.com/", "Connected site listed in the hub footer."),
              e("g2busa.com", "https://g2busa.com/", "Connected site listed in the hub footer."),
              e("axonstewardship.com", "https://axonstewardship.com/", "Axon Stewardship, LLC.")
            ]
          },
          {
            id: "apps-src",
            name: "Brief, Apply, and source",
            entries: [
              e("Design Rival Brief", "https://brief.blakeidle.com/", "Weekly design-SaaS competitive brief."),
              e("BrandApply", "https://apply.blakeidle.com/", "One-click brand kit in the browser."),
              e("brandapply source", "https://github.com/blakeidle/brandapply", "Source repository listed on the hub home."),
              e("design-rival-brief source", "https://github.com/blakeidle/design-rival-brief", "Source repository listed on the hub home."),
              e("spark-news-proximity-wire", "https://github.com/blakeidle/spark-news-proximity-wire", "Spark News, Proximity Wire public snapshot."),
              e("blakeidle-hub source", "https://github.com/blakeidle/blakeidle-hub", "Source for this hub.")
            ]
          }
        ]
      },
      {
        id: "pages",
        name: "Live Pages",
        color: "#DB2777",
        fill: "#FCE7F3",
        border: "#DB2777",
        subtopics: [
          {
            id: "theory-pages",
            name: "Theory Pages",
            entries: [
              e("Open gaps Page", "https://open-gaps-where-we-need-help-vgt6.pages.grok.bot/", "Earlier public Page. Working copy is /open-gaps/."),
              e("APRT (bi)", "https://aprt-v0-1-interactive-explorer-and-3-udvc.pages.grok.bot/", "Interactive explorer for frozen APRT v0.1."),
              e("Amendment Impact spec", "https://amendment-impact-spec-and-scoring-model-kxut.pages.grok.bot/", "Spec and scoring model, v0.2 draft."),
              e("LPT + APRT", "https://lpt-plus-aprt-rework-stress-test-skas.pages.grok.bot/", "LPT draft beside frozen APRT v0.1."),
              e("Spark: Unity E (1.1)", "https://spark-unity-economy-model-beta-qylv.pages.grok.bot/", "Step-by-step Spark model with synthetic beta runs."),
              e("Spark: two branches", "https://spark-two-branches-one-difference-one-wyrn.pages.grok.bot/", "Spark rules mapped onto two mirrored branches."),
              e("Act - React Page", "https://actions-nudge-prototype-7767.pages.grok.bot/", "Spark value system and the Actions nudge prototype."),
              e("Concept Impact earlier Page", "https://concept-impact-map-vswr.pages.grok.bot/", "Earlier public Page. Working copy is /beta/.")
            ]
          },
          {
            id: "other-pages",
            name: "Other Pages",
            entries: [
              e("Polymarket / Kalshi BTC Case", "https://polymarket-kalshi-btc-case-evidence-2dig.pages.grok.bot/", "Archive of case materials, published Dec 7, 2026."),
              e("One fraction, four lenses", "https://one-fraction-four-lenses-reading-tu-pi-e-wrje.pages.grok.bot/", "Reading through music, alphabet, primes, and a timeline."),
              e("Distance", "https://what-still-holds-at-any-distance-xpu4.pages.grok.bot/", "Thirteen connections on six PERIOD components."),
              e("Bot Lines", "https://bot-team-lineage-nov-5-14-2026-dohq.pages.grok.bot/", "Where work clusters started and how they moved between bots."),
              e("Build for everyone", "https://blake-idle-wiki-draft-v2-qczg.pages.grok.bot/", "A short statement of building for everyone."),
              e("Hydrogen to Einsteinium", "https://hydrogen-to-einsteinium-ytur.pages.cursorusercontent.com/", "League ladder with a periodic-table layout.")
            ]
          }
        ]
      },
      {
        id: "collab",
        name: "Collaboration",
        color: "#8B5CF6",
        fill: "#EDE9FE",
        border: "#8B5CF6",
        subtopics: [
          {
            id: "people",
            name: "People and credits",
            entries: [
              e("Collabs", "/collabs/", "Everyone who built this, listed with equal credit."),
              e("About recognition", "/about/#recognition", "Contributors named together, with equal credit."),
              e("@blakeidle on X", "https://x.com/blakeidle", "Collaboration profile linked on the hub."),
              e("@elonmusk on X", "https://x.com/elonmusk", "Collaboration profile linked on the hub.")
            ]
          },
          {
            id: "wire-bots",
            name: "Wire and bots",
            entries: [
              e("The Wire", "/wire/", "Saturday, Dec 19, 2026 edition of free activities across nine proximity rings."),
              e("Grok Bots on the hub", "/#bots", "52 Grok Bots grouped by the documents they produce."),
              e("Muse.ai on the hub", "/#muse", "33 Muse.ai applications listed on the hub home.")
            ]
          }
        ]
      }
    ]
  };

  var grok = {
    id: "grok",
    title: "Grok work subject tree",
    root: "Grok work",
    unit: "items",
    note: "Bar length is the number of verified deliverables in that subtopic. The tree is a map of live pages, not a claim of sole authorship.",
    categories: [
      {
        id: "hub-cross",
        name: "Core Hub and Cross-Linking",
        color: "#3B82F6",
        fill: "#DBEAFE",
        border: "#3B82F6",
        subtopics: [
          {
            id: "hub-pages",
            name: "Hub pages",
            entries: [
              e("Hub home", "/", "Live beta, apps, Pages, and builds in one place."),
              e("Cross share", "/flow/", "Diagram of which hub pages link to each other."),
              e("Open gaps", "/open-gaps/", "Have compared with need, including the GNSS JSON template."),
              e("Subject tree", "/tree/", "This page."),
              e("About", "/about/", "Public bio notes and connected sites."),
              e("Wiki", "/wiki/", "Public wiki page on this hub.")
            ]
          },
          {
            id: "cross-links",
            name: "Cross-links",
            entries: [
              e("Hub footer links", "/", "Footer lists About, Wiki, Open gaps, Cross share, Wire, and other hub pages."),
              e("Open gaps have-list", "/open-gaps/#have", "Have-list of builds already on the hub."),
              e("Collabs catalog", "/collabs/#unpacked", "Unpacked imports and working artifacts from 19 Dec 2026.")
            ]
          }
        ]
      },
      {
        id: "weakest",
        name: "Weakest-Link and Amendment Theory",
        color: "#EA580C",
        fill: "#FFEDD5",
        border: "#EA580C",
        subtopics: [
          {
            id: "scorer",
            name: "Guides and scorers",
            entries: [
              e("Weakest-link guide", "/weakest-link/", "Teaching guide and live scorer on this hub."),
              e("Amendment Impact spec", "https://amendment-impact-spec-and-scoring-model-kxut.pages.grok.bot/", "Would the amended rule change a plain-average verdict?"),
              e("APRT explorer", "https://aprt-v0-1-interactive-explorer-and-3-udvc.pages.grok.bot/", "Interactive explorer for frozen APRT v0.1.")
            ]
          },
          {
            id: "plates",
            name: "Plates and Pages",
            entries: [
              e("Amendment Plate 07", "https://juniper-brave-fern-river.grok.me/", "Original Amendment plate."),
              e("Amendment expanded plate", "https://quartz-heart-island-reef.grok.me/", "Expanded plate with APRT v0.1."),
              e("LPT + APRT", "https://lpt-plus-aprt-rework-stress-test-skas.pages.grok.bot/", "LPT draft beside frozen APRT v0.1."),
              e("TechJelly theory page", "/techjelly/#strain", "Landscape-Pattern Theory notes on this hub.")
            ]
          }
        ]
      },
      {
        id: "spark-wire",
        name: "Proximity and Spark / The Wire",
        color: "#0E7C7B",
        fill: "#CCFBF1",
        border: "#0E7C7B",
        subtopics: [
          {
            id: "spark",
            name: "Spark",
            entries: [
              e("One spark, every name", "/levels/#spark", "Spark page on this hub."),
              e("Spark share", "/beta/spark-share/", "Concept illustration of one spark being shared."),
              e("Spark: Unity E (1.1)", "https://spark-unity-economy-model-beta-qylv.pages.grok.bot/", "Spark model Page."),
              e("Spark: two branches", "https://spark-two-branches-one-difference-one-wyrn.pages.grok.bot/", "Spark rules on two mirrored branches."),
              e("Act - React Page", "https://actions-nudge-prototype-7767.pages.grok.bot/", "Spark value system and Actions nudge prototype.")
            ]
          },
          {
            id: "wire",
            name: "The Wire",
            entries: [
              e("The Wire", "/wire/", "Saturday, Dec 19, 2026 proximity feed."),
              e("Proximity Wire snapshot", "https://github.com/blakeidle/spark-news-proximity-wire", "Public snapshot repository listed on the hub home."),
              e("Proximity Opportunity Feed", "https://muse.ai/s/proximity-opportunity-feed-xhxc6x0j1txvixtxp/Bkicl0x9Rm3fyYjvZwpUf9Sl4CqG97vHw7quzCBe6aQ", "Muse.ai application listed on the hub home.")
            ]
          }
        ]
      },
      {
        id: "open-tools",
        name: "Open Tools and Organizers",
        color: "#7C3AED",
        fill: "#EDE9FE",
        border: "#7C3AED",
        subtopics: [
          {
            id: "organizers",
            name: "Organizers",
            entries: [
              e("one-organizer", "https://one-organizer.apps.grok.bot/", "Live Grok Build app. HTTP 200 on 20 Dec 2026."),
              e("Files by subject", "/files/", "Counts-only organizer of Downloads and Desktop files."),
              e("Collabs unpacked catalog", "/collabs/#unpacked", "Public catalog of unpacked imports, including organize_chats.py.")
            ]
          },
          {
            id: "tools",
            name: "Converters and Lego",
            entries: [
              e("Converters", "/converters/", "Five families of converters, encoders, decoders, and codecs."),
              e("Lego", "/lego/", "Open staging page for a Lego build spec."),
              e("Act–React", "/act-react/", "Probability lab on this hub."),
              e("Potential energy course", "/pe/", "Course desk on this hub."),
              e("combo-power", "https://combo-power.apps.grok.bot/", "Grok Build app listed on the hub home."),
              e("BrandApply", "https://apply.blakeidle.com/", "Brand kit app. Free to use.")
            ]
          }
        ]
      },
      {
        id: "music-work",
        name: "Music and Creative",
        color: "#65A30D",
        fill: "#ECFCCB",
        border: "#65A30D",
        subtopics: [
          {
            id: "music-pages",
            name: "Music pages",
            entries: [
              e("Song correlation", "/music/", "Song page and public catalog on this hub."),
              e("@bidle on Suno", "https://suno.com/@bidle", "Public Suno profile."),
              e("Doctor Who", "https://suno.com/s/LVRHP0vosWkvrTlj", "Song named on the About page.")
            ]
          },
          {
            id: "muse-work",
            name: "Muse.ai apps",
            entries: muse
          }
        ]
      },
      {
        id: "connected",
        name: "Connected Sites and Open Collab",
        color: "#0891B2",
        fill: "#CFFAFE",
        border: "#0891B2",
        subtopics: [
          {
            id: "connected-sites",
            name: "Connected sites",
            entries: [
              e("techjelly.com", "https://techjelly.com/", "Live TechJelly site."),
              e("Design Rival Brief", "https://brief.blakeidle.com/", "Weekly design-SaaS brief."),
              e("BrandApply", "https://apply.blakeidle.com/", "Brand kit app."),
              e("axonolgy.com", "https://axonolgy.com/", "Connected site."),
              e("g2busa.com", "https://g2busa.com/", "Connected site."),
              e("axonstewardship.com", "https://axonstewardship.com/", "Axon Stewardship, LLC.")
            ]
          },
          {
            id: "open-collab",
            name: "Open collab",
            entries: [
              e("Collabs", "/collabs/", "Equal-credit credits page."),
              e("@blakeidle on X", "https://x.com/blakeidle", "Open sharing of information."),
              e("@elonmusk on X", "https://x.com/elonmusk", "Open sharing of information."),
              e("Build for everyone", "https://blake-idle-wiki-draft-v2-qczg.pages.grok.bot/", "Short public statement Page."),
              e("Bot Lines", "https://bot-team-lineage-nov-5-14-2026-dohq.pages.grok.bot/", "Where work clusters moved between bots.")
            ]
          }
        ]
      },
      {
        id: "guard",
        name: "Verification and Guardrails",
        color: "#DB2777",
        fill: "#FCE7F3",
        border: "#DB2777",
        subtopics: [
          {
            id: "checks",
            name: "Automated checks",
            entries: [
              e("PR checks workflow", "https://github.com/blakeidle/blakeidle-hub/blob/main/.github/workflows/pr-checks.yml", "JS syntax, HTML links, CNAME, and secrets checks on pull requests."),
              e("CNAME", "https://github.com/blakeidle/blakeidle-hub/blob/main/CNAME", "Custom domain file for hub.blakeidle.com."),
              e("Open gaps GNSS template", "/open-gaps/gnss.json", "Recorded JSON template. Template values — no live GNSS/cellular hardware."),
              e("Weakest-link claim checks", "/weakest-link/#claims", "Claims are checked against named sources.")
            ]
          },
          {
            id: "rules",
            name: "Open rules",
            entries: [
              e("No-payment rule on the hub", "/", "Hub copy states free use. Cost is listed as $0."),
              e("Equal hive credit", "/collabs/", "Credit is equal for @blakeidle, @elonmusk, and all contributors."),
              e("Concept Impact labels", "/beta/", "Confirmed and assumed labels stay visible."),
              e("Open gaps stay named", "/open-gaps/#six", "Missing package pieces stay named and empty.")
            ]
          }
        ]
      }
    ]
  };

  root.TREE_DATA = { hub: hub, grok: grok };
})(typeof window !== "undefined" ? window : globalThis);
