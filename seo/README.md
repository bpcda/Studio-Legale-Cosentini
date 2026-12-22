# Pubblicazione immediata e SEO

La dashboard salva direttamente in Appwrite. Dopo il salvataggio, la prima nuova richiesta a home, archivio, dettaglio, dati JSON o sitemap legge la versione pubblica dei documenti. Non occorrono commit, webhook, build o deploy per pubblicare, correggere o eliminare un articolo o una sentenza.

## Come funziona

- Il server Node serve i file statici e genera HTML con React Router e Helmet per le pagine collegate ad Appwrite. Contatti, consulenza e informative sono prerenderizzate durante la build. La dashboard e il login mantengono la SPA privata con noindex.
- scripts/content.js legge esclusivamente articles, commented_sentences e team_members nel database main, senza chiavi server o sessione utente. Per ogni richiesta verifica ID e revisioni della collezione interessata. Se la versione cambia, ricarica i documenti pubblici e rigenera i dati. Un documento cancellato esce sia dalla sitemap che dagli elenchi e il dettaglio risponde 404. Un errore Appwrite restituisce 503 con Retry-After sulle pagine interessate. I file statici restano disponibili.
- L’HTML e i dati hanno Cache-Control no-store. Le schede aperte ricevono notifiche Appwrite Realtime e, nello stesso browser, BroadcastChannel. In caso di WebSocket indisponibile la scheda visibile controlla ogni 60 secondi e al ritorno in primo piano. Un nuovo accesso non attende questo intervallo.
- Le date di pubblicazione determinano l’ordine degli articoli, con creazione decrescente a parità di data. La home mostra i primi sei. Una pubblicazione retrodatata resta accessibile nell’archivio. I contributi esterni hanno solo il link alla fonte.
- La dashboard usa un ID Appwrite descrittivo di massimo 36 caratteri, derivato dal titolo iniziale e con suffisso casuale. È lo slug permanente anche dopo una modifica del titolo. seo/slugs.json serve esclusivamente a preservare gli URL storici. Importazioni esterne con ID opaco ricevono uno slug automatico basato sul titolo e un suffisso derivato dall’ID. Per tali importazioni, se si vuole modificare il titolo mantenendo lo slug, registrarlo prima in slugs.json. Usare la dashboard per il flusso ordinario.
- Il file 69f130e50033be9a8dca.txt contiene il primo paragrafo del PDF pubblico 69f130e5000adb16a709, pagina 1, firmato da Sergio. Viene usato solo per lo stesso documento e allegato se manca il commento. Verificare l’estratto se cambia il PDF. I testi vuoti o provvisori non vanno pubblicati.
- Per le sentenze si usa la data di inserimento del commento, distinta dalla data della pronuncia. Le date delle informative derivano dal commit 07e6a17 e richiedono conferma. Le bozze in bozze.md restano fuori produzione e richiedono approvazione di Sergio.

## Coolify

Applicazione da repository Git, branch main, build pack Dockerfile, percorso /Dockerfile, porta interna 80, modalità sito statico disattivata. Il comando di avvio è già incluso nel Dockerfile. Non sovrascriverlo con Nginx o vite preview. Servire solo dist come sito statico non supporta le pubblicazioni immediate. Usare la versione Node 24 del Dockerfile.

Parametri di build pubblici già usati dalla SPA

```sh
export VITE_APPWRITE_ENDPOINT=https://api.cosentini.it/v1
export VITE_APPWRITE_PROJECT_ID=69ee63d10023cad5bb3a
```

I due valori sono incorporati sia nel client sia nel renderer. Non aggiungere APPWRITE_API_KEY. Il container avviato deve poter raggiungere api.cosentini.it in HTTPS. Il browser deve poter usare il canale Realtime su WSS. Il server non riceve richieste di scrittura dal CMS. Nessuna modifica allo schema Appwrite o volume persistente richiesto.

Associare entrambi i domini al proxy TLS, conservare Host e sovrascrivere X-Forwarded-Proto con lo schema effettivo. Non esporre l’origine direttamente. Evitare cache di frontiera su HTML, sitemap e /data. Nessun fallback SPA o redirect verso il dominio senza www. Se il proxy intercetta HTTP con un 302, configurare il redirect permanente nel proxy o far arrivare la richiesta al container per il 301 diretto.

## Test

```sh
npm ci
npm test
npm run build
npm run test:publication
PORT=8808 npm start
```

In un secondo terminale, eseguire `npm run test:seo` e `npm run test:ui`. Per i test Chromium usare Playwright o impostare CHROMIUM con il percorso dell’eseguibile. test:publication avvia server e CMS simulato locali, intercetta le scritture della dashboard e verifica l’aggiornamento nello stesso processo, inclusi una scheda già aperta e l’HTML senza JavaScript. Le altre suite leggono i dati pubblici tramite il server.

```sh
docker build --build-arg VITE_APPWRITE_ENDPOINT --build-arg VITE_APPWRITE_PROJECT_ID -t cosentini-live:local .
docker run --rm -p 127.0.0.1:8808:80 cosentini-live:local
```

## Verifica e rollback

Dopo aggiornamenti al codice controllare /sitemap.xml, /articoli, uno slug, un vecchio ID, /pubblicazioni/ e una route inesistente. Conservare l’immagine precedente. Il ritorno a e5d6e6e ripristina le istantanee statiche e può nascondere le pubblicazioni successive alla build. Non cancellare i documenti Appwrite. Se erano già stati pubblicati nuovi URL, preferire una correzione del server mantenendo il rendering dinamico.

Per Search Console inviare la sitemap www e ispezionare gli URL canonici. La visibilità sul sito è distinta dai tempi di indicizzazione di Google.

## Revisione privata del profilo e delle competenze

`src/lib/pages.ts` registra i percorsi statici. La build ordinaria esclude le tre bozze finché `approved` è falso. Per esaminarle in locale, con la configurazione pubblica Appwrite già presente, usare

```sh
npm run build:review
HOST=127.0.0.1 PORT=8808 npm start
```

La build di revisione genera gli stessi percorsi del sito e aggiunge il profilo e i due servizi. L’intero server risponde con `X-Robots-Tag: noindex, nofollow`. Questo header non protegge l’accesso. Tenere la revisione in locale e non inviare la sua sitemap. Il form e la dashboard sono collegati all’ambiente configurato. Per le prove usare gli script automatici che intercettano gli invii.

Solo dopo approvazione dei tre testi da parte di Sergio, aggiornare i testi in `src/pages/Professional.tsx` e in home, impostare `approved` a vero e adeguare il test della firma in `src/test/author.test.ts`. Arrestare il server di revisione, eseguire `npm run build`, riavviare e ripetere tutte le verifiche. La build ordinaria attiva i link, il prerender e la sitemap insieme alle pagine approvate. Il percorso proposto in precedenza, `/avvocato-sergio-cosentini`, riceve un 301 verso il profilo solo quando quest’ultimo è attivo. Gli alias di privacy e cookie sono in `seo/wordpress.json`.

Le correzioni tipografiche della scheda e dei tre titoli già noti sono applicate in lettura. Conviene correggere anche gli originali nella dashboard dopo verifica editoriale e scrivere i nuovi titoli in forma normale mantenendo le sigle. Non cambiare gli ID. Per un’importazione da un altro sistema registrare la coppia ID e slug storico nella sezione corretta di `seo/slugs.json`, controllare le collisioni con `npm run test:seo` e aggiornare il codice prima di rinominare i titoli importati.

Il modulo ha controlli e un limite di frequenza nel browser. Verificare anche sul server Appwrite i permessi della raccolta e della funzione email e i limiti di frequenza, inclusi gli utenti anonimi. Il sistema di misura è spento. Prima di abilitarlo, validare informative, revoca e configurazione del contenitore GTM, escludendo campi del modulo e dati personali. Solo allora prevedere un argomento di build Docker `VITE_MEASUREMENT=true`. L’evento `generate_lead` segnala il salvataggio della richiesta dopo consenso, senza confermare un appuntamento.

Dopo un rilascio autorizzato ripetere i controlli HTTP sul dominio, controllare gli URL in Search Console e consultare i dati sul campo in CrUX e Search Console quando disponibili. Verificare LCP del ritratto, CLS di font, badge e banner, INP di menu, accordion e modali.
