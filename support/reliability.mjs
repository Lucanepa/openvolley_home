// The words of "Can you rely on OpenVolley?" (/reliability, /<lang>/reliability),
// rendered by reliabilityPage() in support/build.mjs. Plain sentences for
// scorers and club officials. Keep the facts in step with the app
// (escoresheet/frontend/src/i18n/locales/en.json, the help: offline and
// connection texts) and with the privacy policy (legal/<lang>/privacy.md).
// {terms}, {privacy}, {imprint} stand for the language's legal pages.
// See support/README.md for the notes on this file.

export const RELIABILITY_ROUTES = { de: '/de/reliability', en: '/en/reliability', fr: '/fr/reliability', it: '/it/reliability' };
export const RELIABILITY_ENTRY = '/reliability';

export const RELIABILITY = {
  en: {
    nav: 'Reliability',
    title: 'Can you rely on OpenVolley?',
    description: 'What works without internet, what we aim for, and what to do when something goes wrong.',
    eyebrow: 'Reliability',
    lead: 'An honest answer from the person who builds OpenVolley: what works without internet, what we aim for, and what to do when something goes wrong.',
    cards: [
      {
        id: 'offline',
        title: 'Scoring works without internet',
        text: 'If the server or the connection fails during a match, you keep scoring. The match is saved on the device and sent to the server when the connection is back. Without an account, the match stays on the device only.',
        lists: [
          { lead: 'These need the server, so they need internet:', items: [
            'Signing in.',
            'The cloud copy and the sync of a signed-in match.',
            'The live score and the TV page.',
            'Sending the scoresheet by email.',
            'Referee and bench tablets that connect over the internet.',
          ] },
          { lead: 'These work without internet:', items: [
            'Scoring on the scorer’s device, with or without an account.',
            'Referee and bench tablets on the hall Wi-Fi, on a travel router, or on the Wi-Fi that the desktop app makes itself (Windows and Linux). For this, the desktop app or a venue box must run on the scorer’s computer.',
          ] },
        ],
        note: 'In a browser, open app.openvolley.app once while you are online. After that, it also starts without internet.',
      },
      {
        id: 'goal',
        title: 'Our goal: 99.5% availability',
        text: 'We aim for the server to be available 99.5% of the time, measured per month. That is at most about 3.5 hours a month. This is a goal, not a guarantee: the terms of use promise no particular availability (section 7).',
        more: 'We plan no maintenance during match times: Monday to Friday from 18:00, and all day on Saturday and Sunday (Swiss time). Urgent fixes are the exception.',
        actions: [{ label: 'Terms of use', href: '{terms}', icon: 'scale' }],
      },
      {
        id: 'status',
        title: 'Live status and history',
        text: 'The status page shows the current state and past outages. Its checks run from outside, around the clock.',
        actions: [{ label: 'Status page', href: 'https://status.openvolley.app', icon: 'activity' }],
      },
      {
        id: 'load',
        title: 'Tested under load',
        text: 'In October 2026 we tested the busiest match day of a Swiss region: 39 matches, all starting at the same time. Twice that number also worked.',
      },
      {
        id: 'data',
        title: 'Your data',
        text: 'The server is in Switzerland, rented from Infomaniak. The storage is encrypted. The database is backed up every hour. An encrypted copy is kept at a second place, my own storage device, also in Switzerland.',
        actions: [{ label: 'Privacy policy', href: '{privacy}', icon: 'lock' }],
      },
      {
        id: 'trouble',
        title: 'If something goes wrong during a match',
        text: 'Keep a paper scoresheet ready. The apps can restore a match from a backup file. The desktop and Android apps save one after every point. In a browser, download a backup in the options. Contact: support@openvolley.app. We make no promise about how fast we reply.',
      },
      {
        id: 'who',
        title: 'Who is behind it',
        text: 'OpenVolley is run by a private person. It is free and open source: anyone can read the code or run it themselves. The legal notice names the person behind it.',
        actions: [
          { label: 'Legal notice', href: '{imprint}', icon: 'file-text' },
          { label: 'Source code', href: 'https://github.com/Lucanepa/openvolley', icon: 'server' },
        ],
      },
    ],
  },
  de: {
    nav: 'Verlässlichkeit',
    title: 'Kann man sich auf OpenVolley verlassen?',
    description: 'Was ohne Internet funktioniert, was wir anstreben und was du tun kannst, wenn etwas schiefgeht.',
    eyebrow: 'Verlässlichkeit',
    lead: 'Eine ehrliche Antwort von der Person, die OpenVolley baut: was ohne Internet geht, was wir anstreben und was du tun kannst, wenn etwas schiefgeht.',
    cards: [
      {
        id: 'offline',
        title: 'Das Spiel läuft auch ohne Internet weiter',
        text: 'Fällt der Server oder die Verbindung während eines Spiels aus, schreibst du einfach weiter. Das Spiel wird auf dem Gerät gespeichert und an den Server geschickt, sobald die Verbindung zurück ist. Ohne Konto bleibt das Spiel nur auf dem Gerät.',
        lists: [
          { lead: 'Diese Funktionen brauchen den Server, also Internet:', items: [
            'Anmelden.',
            'Die Kopie in der Cloud und der Abgleich eines angemeldeten Spiels.',
            'Der Live-Stand und die TV-Seite.',
            'Das Matchblatt per E-Mail verschicken.',
            'Schiedsrichter- und Bank-Tablets, die über das Internet verbunden sind.',
          ] },
          { lead: 'Diese Funktionen gehen ohne Internet:', items: [
            'Das Schreiben auf dem Gerät, mit oder ohne Konto.',
            'Schiedsrichter- und Bank-Tablets im WLAN der Halle, über einen mobilen Router oder über das WLAN, das die Desktop-App selbst aufspannt (Windows und Linux). Dafür muss die Desktop-App oder eine Venue-Box auf dem Computer der Schreiber:innen laufen.',
          ] },
        ],
        note: 'Im Browser: Öffne app.openvolley.app einmal, solange du online bist. Danach startet die App auch ohne Internet.',
      },
      {
        id: 'goal',
        title: 'Unser Ziel: 99,5 % Verfügbarkeit',
        text: 'Wir wollen, dass der Server 99,5 % der Zeit erreichbar ist, gemessen pro Monat. Das sind höchstens etwa 3,5 Stunden Ausfall im Monat. Das ist ein Ziel, keine Garantie. Die Nutzungsbedingungen versprechen keine bestimmte Verfügbarkeit (Abschnitt 7).',
        more: 'Wir planen keine Wartung in den Spielzeiten: montags bis freitags ab 18:00 Uhr und ganztags am Samstag und Sonntag (Schweizer Zeit). Dringende Korrekturen sind die Ausnahme.',
        actions: [{ label: 'Nutzungsbedingungen', href: '{terms}', icon: 'scale' }],
      },
      {
        id: 'status',
        title: 'Live-Status und Verlauf',
        text: 'Auf status.openvolley.app siehst du den aktuellen Zustand und frühere Ausfälle. Die Prüfungen laufen von aussen, rund um die Uhr.',
        actions: [{ label: 'Zur Statusseite', href: 'https://status.openvolley.app', icon: 'activity' }],
      },
      {
        id: 'load',
        title: 'Getestet unter Last',
        text: 'Im Oktober 2026 haben wir den meistbelasteten Spieltag einer Schweizer Region nachgestellt: 39 Spiele, alle zur gleichen Zeit gestartet. Auch die doppelte Anzahl hat funktioniert.',
      },
      {
        id: 'data',
        title: 'Deine Daten',
        text: 'Der Server steht in der Schweiz, bei Infomaniak. Der Speicher ist verschlüsselt. Die Datenbank wird jede Stunde gesichert. Eine verschlüsselte Kopie liegt an einem zweiten Ort, auf einem eigenen Speichergerät, ebenfalls in der Schweiz.',
        actions: [{ label: 'Datenschutz', href: '{privacy}', icon: 'lock' }],
      },
      {
        id: 'trouble',
        title: 'Wenn beim Spiel etwas schiefgeht',
        text: 'Halte ein Papier-Matchblatt bereit. Die App kann ein Spiel aus einer Backup-Datei wiederherstellen. Die Desktop- und die Android-App speichern nach jedem Punkt eine Backup-Datei. Im Browser lädst du in den Optionen ein Backup herunter. Kontakt: support@openvolley.app. Eine Antwortzeit versprechen wir nicht.',
      },
      {
        id: 'who',
        title: 'Wer dahintersteht',
        text: 'OpenVolley betreibt eine Privatperson. Die Software ist frei und quelloffen: Alle können den Code lesen oder selbst betreiben. Wer hinter dem Projekt steht, steht im Impressum.',
        actions: [
          { label: 'Impressum', href: '{imprint}', icon: 'file-text' },
          { label: 'Quellcode', href: 'https://github.com/Lucanepa/openvolley', icon: 'server' },
        ],
      },
    ],
  },
  fr: {
    nav: 'Fiabilité',
    title: 'Peut-on se fier à OpenVolley ?',
    description: 'Ce qui marche sans internet, ce que nous visons et quoi faire si quelque chose ne va pas.',
    eyebrow: 'Fiabilité',
    lead: 'Une réponse franche de la personne qui développe OpenVolley : ce qui marche sans internet, ce que nous visons et ce que tu peux faire si quelque chose ne va pas.',
    cards: [
      {
        id: 'offline',
        title: 'Le match continue sans internet',
        text: 'Si le serveur ou la connexion tombe pendant un match, tu continues à marquer. Le match est enregistré sur l’appareil et envoyé au serveur dès que la connexion revient. Sans compte, le match reste uniquement sur l’appareil.',
        lists: [
          { lead: 'Ces fonctions ont besoin du serveur, donc d’internet :', items: [
            'Se connecter.',
            'La copie dans le cloud et la synchronisation d’un match connecté.',
            'Le score en direct et la page pour la TV.',
            'L’envoi de la feuille de match par e-mail.',
            'Les tablettes arbitre et banc connectées par internet.',
          ] },
          { lead: 'Ces fonctions marchent sans internet :', items: [
            'Marquer sur l’appareil de la personne qui note, avec ou sans compte.',
            'Les tablettes arbitre et banc sur le Wi-Fi de la salle, sur un routeur de voyage, ou sur le Wi-Fi que l’application de bureau crée elle-même (Windows et Linux). Pour cela, l’application de bureau ou une Venue-Box doit tourner sur l’ordinateur de la personne qui note.',
          ] },
        ],
        note: 'Dans le navigateur : ouvre app.openvolley.app une fois pendant que tu es en ligne. Ensuite, l’application démarre aussi sans internet.',
      },
      {
        id: 'goal',
        title: 'Notre objectif : 99,5 % de disponibilité',
        text: 'Nous visons une disponibilité du serveur de 99,5 % du temps, mesurée par mois. Cela représente au maximum environ 3,5 heures d’indisponibilité par mois. C’est un objectif, pas une garantie : les conditions d’utilisation ne promettent aucune disponibilité précise (section 7).',
        more: 'Nous ne prévoyons aucune maintenance pendant les matchs : du lundi au vendredi dès 18 h 00, et toute la journée le samedi et le dimanche (heure suisse). Les corrections urgentes font exception.',
        actions: [{ label: 'Conditions d’utilisation', href: '{terms}', icon: 'scale' }],
      },
      {
        id: 'status',
        title: 'Statut en direct et historique',
        text: 'La page de statut montre l’état actuel et les pannes passées. Ses contrôles viennent de l’extérieur, jour et nuit.',
        actions: [{ label: 'Page de statut', href: 'https://status.openvolley.app', icon: 'activity' }],
      },
      {
        id: 'load',
        title: 'Testé sous charge',
        text: 'En octobre 2026, nous avons testé la journée de matchs la plus chargée d’une région suisse : 39 matchs, tous commencés en même temps. Le double a aussi fonctionné.',
      },
      {
        id: 'data',
        title: 'Tes données',
        text: 'Le serveur est en Suisse, chez Infomaniak. Le stockage est chiffré. La base de données est sauvegardée chaque heure. Une copie chiffrée est conservée à un second endroit, sur mon propre support de stockage, également en Suisse.',
        actions: [{ label: 'Confidentialité', href: '{privacy}', icon: 'lock' }],
      },
      {
        id: 'trouble',
        title: 'Si quelque chose tourne mal pendant un match',
        text: 'Garde une feuille de match papier prête. L’application peut restaurer un match à partir d’un fichier de sauvegarde. Les applications de bureau et Android enregistrent un fichier après chaque point. Dans le navigateur, télécharge une sauvegarde dans les options. Contact : support@openvolley.app. Nous ne promettons aucun délai de réponse.',
      },
      {
        id: 'who',
        title: 'Qui développe OpenVolley',
        text: 'OpenVolley est développé par une personne privée. Le logiciel est libre et open source : chacun peut lire le code ou le faire tourner soi-même. Les mentions légales indiquent qui se cache derrière le projet.',
        actions: [
          { label: 'Mentions légales', href: '{imprint}', icon: 'file-text' },
          { label: 'Code source', href: 'https://github.com/Lucanepa/openvolley', icon: 'server' },
        ],
      },
    ],
  },
  it: {
    nav: 'Affidabilità',
    title: 'Ci si può fidare di OpenVolley?',
    description: 'Cosa funziona senza internet, cosa ci proponiamo e cosa fare se qualcosa va storto.',
    eyebrow: 'Affidabilità',
    lead: 'Una risposta onesta da chi realizza OpenVolley: cosa funziona senza internet, cosa ci proponiamo e cosa fare se qualcosa va storto.',
    cards: [
      {
        id: 'offline',
        title: 'La partita va avanti anche senza internet',
        text: 'Se il server o la connessione cade durante una partita, tu continui a segnare. La partita viene salvata sul dispositivo e inviata al server appena la connessione torna. Senza account, la partita resta solo sul dispositivo.',
        lists: [
          { lead: 'Richiedono il server, quindi internet:', items: [
            'Accedere.',
            'La copia nel cloud e la sincronizzazione di una partita con account.',
            'Il punteggio in diretta e la pagina per la TV.',
            'L’invio del referto via e-mail.',
            'I tablet per arbitro e panchina collegati via internet.',
          ] },
          { lead: 'Funzionano senza internet:', items: [
            'Segnare sul dispositivo del segnapunti, con o senza account.',
            'I tablet per arbitro e panchina sul Wi-Fi della palestra, con un router portatile, o sul Wi-Fi che l’app desktop crea da sé (Windows e Linux). Per questo sul computer del segnapunti deve girare l’app desktop o una venue box.',
          ] },
        ],
        note: 'Nel browser: apri una volta app.openvolley.app mentre sei online. Poi l’app parte anche senza internet.',
      },
      {
        id: 'goal',
        title: 'Il nostro obiettivo: disponibilità del 99,5 %',
        text: 'Puntiamo a una disponibilità del server del 99,5 % del tempo, misurata ogni mese. Significa al massimo circa 3,5 ore di interruzione al mese. È un obiettivo, non una garanzia: le condizioni d’uso non promettono una disponibilità precisa (sezione 7).',
        more: 'Non pianifichiamo manutenzioni durante le partite: dal lunedì al venerdì dalle 18:00, e tutto il giorno il sabato e la domenica (ora svizzera). Le correzioni urgenti fanno eccezione.',
        actions: [{ label: 'Condizioni d’uso', href: '{terms}', icon: 'scale' }],
      },
      {
        id: 'status',
        title: 'Stato in diretta e storico',
        text: 'La pagina di stato mostra la situazione attuale e le interruzioni passate. I controlli partono dall’esterno, giorno e notte.',
        actions: [{ label: 'Apri la pagina di stato', href: 'https://status.openvolley.app', icon: 'activity' }],
      },
      {
        id: 'load',
        title: 'Testato sotto carico',
        text: 'Nell’ottobre 2026 abbiamo testato la giornata di partite più intensa di una regione svizzera: 39 partite, tutte con inizio contemporaneo. Anche il doppio ha funzionato.',
      },
      {
        id: 'data',
        title: 'I tuoi dati',
        text: 'Il server si trova in Svizzera, presso Infomaniak. La memoria è cifrata. Il database viene salvato ogni ora. Una copia cifrata si trova in un secondo luogo, su un mio dispositivo di archiviazione, anch’esso in Svizzera.',
        actions: [{ label: 'Protezione dei dati', href: '{privacy}', icon: 'lock' }],
      },
      {
        id: 'trouble',
        title: 'Se durante una partita qualcosa va storto',
        text: 'Tieni pronto un referto cartaceo. L’app può ripristinare una partita da un file di backup. Le app desktop e Android salvano un file dopo ogni punto. Nel browser scarica un backup dalle opzioni. Contatto: support@openvolley.app. Non promettiamo un tempo di risposta.',
      },
      {
        id: 'who',
        title: 'Chi c’è dietro',
        text: 'OpenVolley è gestito da una persona privata. È software libero e open source: chiunque può leggere il codice o farlo girare da sé. Le note legali indicano chi c’è dietro il progetto.',
        actions: [
          { label: 'Note legali', href: '{imprint}', icon: 'file-text' },
          { label: 'Codice sorgente', href: 'https://github.com/Lucanepa/openvolley', icon: 'server' },
        ],
      },
    ],
  },
};
