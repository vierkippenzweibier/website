// Alles, was ihr selbst anpassen wollt, steht hier.
export default {
  domain: 'vierkippenzweibier.de',
  feed: 'https://vierkippenzweibier.podigee.io/feed/mp3',

  claim: 'Till und Fritz reden über Rap, Clubkultur, Fußball und alles dazwischen. Montags, wenn die Venus Bar zu hat. So lange, wie vier Kippen und zwei Bier halten.',
  release: 'Jeden Donnerstag eine neue Folge.',

  // Laufband unter dem Foto. Begriffe einfach ergänzen oder streichen.
  ticker: ['Rap', 'Clubkultur', 'Fußball', 'Montags in der Venus Bar', 'Vier Kippen', 'Zwei Bier', 'Die dreisten Drei', 'Letzte Runde'],

  // Was Google und Link-Vorschauen (WhatsApp, Instagram) anzeigen.
  // Titel möglichst unter 60 Zeichen, Beschreibung unter 155.
  metaTitle: 'VIER KIPPEN ZWEI BIER | Podcast über Rap, Clubkultur & Fußball',
  metaDescription: 'Till und Fritz reden über Rap, Clubkultur, Fußball und alles dazwischen. Aufgenommen in der Venus Bar Karlsruhe, jeden Donnerstag eine neue Folge.',

  // Für Google: andere Schreibweisen des Namens, Hosts und weitere offizielle Profile.
  alternateNames: ['4K2B', 'Vier Kippen Zwei Bier'],
  people: ['Till', 'Fritz'],
  sameAs: ['https://vierkippenzweibier.podigee.io/'],

  links: {
    spotify: 'https://open.spotify.com/show/7zLEk5j2OvZNmY3BaYjprm',
    apple: 'https://podcasts.apple.com/de/podcast/id1872063614',
    youtube: 'https://www.youtube.com/@vierkippenzweibier',
    instagram: 'https://www.instagram.com/vierkippenzweibier/',
    tiktok: 'https://www.tiktok.com/@vier.kippen.zwei.bier',
  },

  // Text unter "Über uns". Jeder Eintrag ist ein Absatz.
  about: [
    'Montags hat die Venus Bar in Karlsruhe geschlossen. Dann stehen zwei Mikros auf dem Sprungkasten, und Till und Fritz nehmen VIER KIPPEN ZWEI BIER auf. Ein Podcast über Rap, Clubkultur, Fußball und alles, was zwischen zwei Bier so hochkommt.',
    'Die beiden kommen aus derselben Szene, nur von verschiedenen Seiten. Till stand als Rapper Schote selbst auf der Bühne und betreibt die Venus Bar. Fritz legt seit 2010 als eine Hälfte des DJ-Duos Pneumatix auf, ist Düsseldorfer in Karlsruhe und hält der Fortuna die Treue. Einig sind sich die beiden längst nicht immer.',
    'Ein Drehbuch gibt es nicht. Wer aus Karlsruhe kommt, erkennt manches wieder. Kennen muss man die Stadt dafür nicht.',
  ],

  // Feste Rubriken, auf der Startseite als Bretter vom Sprungkasten.
  // "key" gehört zur Kapitel-Erkennung in build.mjs, daraus kommt auch die Zahl rechts.
  rubriken: [
    { key: 'letzte-runde', name: 'Letzte Runde', text: 'Eure Fragen aus den Insta-Stories. Kommt immer zum Schluss.' },
    { key: 'dreiste-drei', name: 'Die dreisten Drei', text: 'Drei steile Thesen, jede in einem Satz. Danach wird gestritten.' },
    { key: 'quickfire', name: 'Quickfire', text: 'Entweder, oder. Nachdenken gilt nicht.' },
    { key: 'flach-macht-krach', name: 'Flach macht Krach', text: 'Flach fragt, wir müssen ran.' },
    { key: '1up', name: '1UP', text: 'Unpopular Opinion. Macht einem eher keine Freunde.' },
  ],

  // Filter auf der Seite "Alle Folgen". Reihenfolge wie hier.
  filter: [
    { key: 'letzte-runde', name: 'Letzte Runde' },
    { key: 'fussball', name: 'KSC & Fortuna' },
    { key: 'dreiste-drei', name: 'Die dreisten Drei' },
    { key: 'quickfire', name: 'Quickfire' },
    { key: 'kurioses', name: 'Kurioses' },
    { key: 'flach-macht-krach', name: 'Flach macht Krach' },
    { key: '1up', name: '1UP' },
  ],

  // Kontakt neben den Fragen.
  contact: {
    text: 'Deine ist nicht dabei? Schreib uns. Wenn sie gut ist, landet sie in der Letzten Runde.',
    dm: 'https://ig.me/m/vierkippenzweibier',
    mail: 'vierkippenzweibier@web.de',
  },

  // Häufige Fragen ganz unten. Antworten dürfen Links enthalten (<a href="...">...</a>).
  faq: [
    {
      q: 'Was ist VIER KIPPEN ZWEI BIER?',
      a: 'Ein wöchentlicher Podcast von Till und Fritz. Die beiden reden über Rap, Clubkultur, Fußball und alles, was sie gerade beschäftigt. Aufgenommen wird montags in der Venus Bar in Karlsruhe, wenn die Bar geschlossen hat. Eine Folge dauert ungefähr so lange wie vier Kippen und zwei Bier, meistens gut eine Stunde.',
    },
    {
      q: 'Kann ich den Podcast auch hören, wenn ich nicht aus Karlsruhe komme?',
      a: 'Klar. Karlsruhe ist der Ort, an dem aufgenommen wird, nicht das Thema. Die meisten Gespräche drehen sich um Musik, Fußball, Nachtleben und das, was online gerade passiert. Ab und zu geht es auch um die Stadt, kennen muss man sie dafür nicht.',
    },
    {
      q: 'Was ist eine 1UP? Und was sind die dreisten Drei?',
      a: '1UP ist unsere Unpopular Opinion: eine Meinung, mit der man sich eher keine Freunde macht. Der Name ist eine Verbeugung vor der Graffiti- und HipHop-Kultur. Bei den dreisten Drei kommen drei steile Thesen auf den Tisch, jede in einem Satz, zum Beispiel „Der Videobeweis hat den Fußball kaputt gemacht“. Danach wird gestritten.',
    },
    {
      q: 'Wann kommen die neuen Folgen?',
      a: 'Jede Woche in der Nacht von Mittwoch auf Donnerstag, um Mitternacht. Wie lange es bis zur nächsten Folge noch dauert, steht ganz oben auf der Seite.',
    },
    {
      q: 'Wo kann ich die neuen Folgen hören?',
      a: 'Auf <a href="https://open.spotify.com/show/7zLEk5j2OvZNmY3BaYjprm">Spotify</a>, <a href="https://podcasts.apple.com/de/podcast/id1872063614">Apple Podcasts</a> und in so gut wie jeder anderen Podcast-App, einfach nach VIER KIPPEN ZWEI BIER suchen. Oder direkt hier auf der Seite. Ausschnitte gibt es auf <a href="https://www.instagram.com/vierkippenzweibier/">Instagram</a> und <a href="https://www.tiktok.com/@vier.kippen.zwei.bier">TikTok</a>.',
    },
    {
      q: 'Wie kann man die Jungs erreichen?',
      a: 'Am schnellsten per <a href="https://ig.me/m/vierkippenzweibier">DM auf Instagram</a>. Für alles Längere, Kooperationen oder Presse per Mail an <a href="mailto:vierkippenzweibier@web.de">vierkippenzweibier@web.de</a>. Fragen für die Letzte Runde sammeln wir übrigens in den Instagram-Stories.',
    },
  ],

  // Foto in assets/ ablegen und hier den Dateinamen eintragen.
  photo: 'assets/venus.jpg',
  ogImage: 'assets/og.jpg', // Vorschaubild beim Teilen (1200 × 630)
  photoAlt: 'Fritz lehnt mit zwei Bier am Sprungkasten, Till sitzt mit vier Kippen in den Händen obendrauf',

  // Wie viele ältere Folgen unter der neuesten stehen.
  episodesOnStart: 8,

  // Presse unter "Über uns". Zum Ausblenden: press: [] setzen.
  press: [
    {
      outlet: 'BNN',
      outletLong: 'Badische Neueste Nachrichten',
      date: '25.10.2026',
      title: 'Podcast in der Karlsruher Venus-Bar: Was montags hinter verschlossener Tür passiert',
      intro: 'Die BNN war montags mit in der Venus Bar, als die Tür zu war und die Mikros an.',
      url: 'https://bnn.de/karlsruhe/karlsruhe-stadt/podcast-in-karlsruher-venus-bar-was-hinter-verschlossener-tuer-passiert',
      author: 'Judith Midinet-Horst',
      authorUrl: 'https://bnn.de/autor/judith-midinet-horst',
      photographer: 'Rake Hora',
      image: 'assets/presse-bnn.jpg',
      imageAlt: 'Fritz und Till am Sprungkasten in der Venus Bar, dazwischen ein Aufsteller mit dem Podcast-Cover',
    },
  ],
  footer: 'Montags. Venus Bar. Ihr wisst Bescheid.',
};
