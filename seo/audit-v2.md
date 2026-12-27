# Studio Legale Cosentini · verifica del 27 dicembre 2026

Branch locale audit/v2-indexnow da 958f3f1. La dashboard era già integrata in main con la PR 7. Nessun nuovo push. [Procedura di rilascio, controlli manuali e rollback](operazioni-v2.md).

## Causa riprodotta

GET della chiave su www in produzione → 404 text/html. Apex HTTPS → 301 all'URL www. La build originale conteneva in dist gli stessi 32 byte di public. Il server originale sulla porta 8877 ha restituito 404 HTML anche senza proxy. Vite copia il file, .dockerignore non lo esclude e il Dockerfile trasferisce dist. Il dispatcher Node caricava solo robots.txt, llms.txt, favicon, placeholder e dist/assets. Il file finiva nella pagina di errore. Questo dimostra il difetto applicativo indipendentemente dallo stato della cache o dal commit realmente in esecuzione.

La correzione verifica percorso e byte esatti all'avvio senza rendere disponibili altri .txt. Un file mancante o errato non entra nella mappa. Il test locale ora restituisce 200 text/plain UTF-8, GET con 32 byte, HEAD senza body. Un 202 precedentemente ricevuto non valida la chiave. Nessun invio effettuato.

## Riscontri Ahrefs e Schema

Quantità dichiarate nelle diverse viste, possibili sovrapposizioni. La scansione diretta legge HTML e collegamenti dalle 22 pagine della sitemap pubblica. Il CSV Ahrefs completo, il nuovo Site Scan Bing e le proprietà private non sono disponibili. Non si può attribuire ai singoli URL un errore dello strumento senza il relativo dettaglio. I percorsi sotto si riferiscono a https://www.cosentini.it salvo diversa indicazione.

| Segnalazione e quantità riferita | Priorità e riscontro | Intervento e verifica residua |
|---|---|---|
| Robots API 1 | P1 separata, https://api.cosentini.it/robots.txt GET 500 | Regola proxy solo API in checklist. Verificare 200 testo dopo intervento infrastrutturale |
| Schema.org 8 | P1, home con 6 serviceType non appropriati su LegalService. Non dedurre gli altri URL | Solo home espone il catalogo dei 6 servizi visibili tramite Offer e Service. Verificare singole segnalazioni nel validator |
| Rich Results 3 | P1, URL non forniti. Due elementi validi in home secondo il report del titolare | Testare home, profilo, servizi e dettagli. Dati validi Schema.org non implicano risultati avanzati |
| Organization incompleto 1 | P1, URL non fornito. Identità e publisher non uniformi | @id comune /#studio, logo locale, immagine e indirizzo noto. Nessun CAP, geo, orario, sameAs o rating inferito. Confermare NAP |
| Open Graph 21 | P1, mancava og:image su tutte le URL tranne /avv-sergio-cosentini | Ritratto reale 1672×941 WebP, immagini assolute, alt e Twitter. Sul profilo precedenza alla foto HTTPS da Appwrite senza dimensioni arbitrarie. Provare anteprime delle piattaforme |
| Titoli lunghi 8 | P1, soglia originale ignota. Vedere tabella, conteggio locale in caratteri, non pixel | Niente suffisso quando il titolo è già esteso. Sette varianti editoriali solo su corrispondenza esatta. H1, headline, testo e slug invariati. Approvare le sintesi |
| Description corte 4 | P1, candidati sotto 100 caratteri /privacy-policy, /cookie-policy, /articoli, /sentenze-commentate | Riscritte usando solo informazioni delle pagine. Verificare snippet effettivi |
| Un link entrante 2 | P1, /attestati-e-pubblicazioni e /sentenze-commentate/cassazione-penale-7563-2026-modello-231-contesto-agricolo | Archivio professionale collegato dai servizi solo se popolato, terzo correlato editoriale dove disponibile |
| Redirect chain 1 | P0, /pubblicazioni/ su HTTP apex riprodotta con 3 salti | Node combina host e destinazione. L'edge precede Node e richiede verifica Coolify |
| CSS grande 1 | P2, foglio principale Vite | Circa 17 kB gzip. Foglio dashboard separato. Evitare rimozioni basate su una singola route |
| AI incoerente 22 | Atteso, /robots.txt su tutte le pagine | OAI-SearchBot consentito e GPTBot escluso per scelta. Mantenere anche Googlebot, Bingbot, Twitterbot, facebookexternalhit e wildcard |
| 3XX 4 | Informativo, elenco originale assente | Provati gli alias di seo/wordpress.json, ID editoriali esistenti, slash e .html. Preservare i redirect storici |
| HTTP → HTTPS 2 | Informativo, home e /lo-studio | Verificare edge, nessun downgrade previsto. Non eliminare HTTPS |
| ALT assente 1 | P1, URL precedente ignoto. Nessun img senza attributo alt nei 22 HTML attuali | Monogramma decorativo accanto al nome, testo del brand separato, ritratto con alt. Ricontrollare DOM terzi dopo scansione |

Nessuna duplicazione di entità per sedi o recensioni. Article usa titolo completo, autore e date reali, identificativi disponibili e stesso publisher. BreadcrumbList sulle pagine con percorso visibile. Nessuna aggiunta di FAQ o contenuti generati per crawler. Accesso e leggibilità non garantiscono citazioni.

## File e perimetro

- scripts/server.js, scripts/indexnow.js, Dockerfile, package.json gestiscono chiave, comandi, percorso tecnico noindex con CSP, referrer e build. Nessun wildcard di filesystem. Il file pubblico originale resta invariato.
- src/components/SEO.tsx, src/pages/{Professional,Index,Articoli,SentenzeCommentate}.tsx, scripts/content.js e src/hooks/usePublicPage.ts aggiornano metadati, priorità immagine, collegamenti e ricarica dell'archivio. Niente cache HTML. Asset con hash immutabili. Font locali. Mantenuti srcset e sizes per il ritaglio esistente e caricamento differito dei ritratti secondari.
- src/App.tsx limita il provider di autenticazione a login e dashboard. src/components/SiteLayout.tsx e src/studio.css sostituiscono il badge esterno LegalRank col link al profilo restituito dal servizio per 38702. Rimosso LegalRankBadge.tsx. Evita script, contatto automatico e testo dorato a basso contrasto. Il collegamento rimane.
- src/lib/consent.ts, src/components/CookieBanner.tsx, src/pages/{CookiePolicy,PrivacyPolicy,Consulenza}.tsx attuano il gate e correggono il riferimento obsoleto a Supabase. Funzioni send-consultation-email e send-status-email con controlli e log minimizzati. Nessuna chiamata a Resend nei test.
- scripts/check-{seo,indexnow,privacy}.js, scripts/{indexnow,notifications}.test.js e src/test/consent.test.ts coprono regressioni. seo/README.md rimanda al piano di rilascio.

## Flussi e confini di fiducia

Nessun preconnect Google o snippet GTM globale trovato. Appwrite SDK gestisce sessioni e Realtime necessari. Il modulo crea una sessione anonima dove necessaria. Prima l'account era controllato anche su pagine pubbliche. I link Maps e LegalRank richiedono un clic. La cache TanStack è in memoria. Il componente UI sidebar contiene una scrittura cookie di preferenza tecnica, non è il menu della dashboard corrente. Non riutilizzare cookie_consent o studio_measurement_v1 per v2. Il consenso alle statistiche aggregate 231 rimane indipendente.

Il contenitore GTM viene caricato soltanto in un frame same-origin dedicato con referrer disabilitato. La route tecnica non ospita da sola alcun tag. I comandi predefiniti negano tutte le categorie opzionali e poi concedono solo analytics_storage dopo una scelta valida. La navigazione distrugge il contesto precedente. Revoca con disabilitazione GA, rimozione frame e tentativo di cancellare i cookie _ga a path root su host e dominio, senza ricaricare il form. Nessuna garanzia di cancellare richieste già partite, cookie con altri percorsi, HttpOnly o dati remoti. Verificare anche storage bloccato, schede inattive e ripristino da cache browser.

La deduplica degli invii usa blocco sincrono, UUID stabile al retry identico nello stesso modulo e ID confermato solo in memoria per impedire un secondo evento. Nessun ID arriva al dataLayer. Un 409 dopo risposta persa resta incerto e non genera lead. Navigazione, revoca, ad blocker o rete possono ridurre il conteggio. Dopo refresh non si ricostruiscono richieste. La protezione non garantisce idempotenza globale né impedisce chiamate dirette ad Appwrite.

## Verifica per percorso

Prima sul sito pubblico e dopo sul server locale con le stesse collezioni pubbliche, entrambe le letture il 27 dicembre UTC. Tutte le righe hanno stato 200 e canonical auto-referenziale. Nessun attributo alt assente nelle due letture. T e D indicano caratteri di title e description. OG indica presenza dell'immagine, Link il numero di altre pagine della sitemap con almeno un collegamento. I conteggi dei link deduplicano la sorgente.

| Percorso | T prima → dopo | D prima → dopo | OG prima → dopo | Link prima → dopo |
|---|---:|---:|---|---:|
| /autovalutazione-231 | 45 → 45 | 141 → 141 | no → sì | 8 → 8 |
| /consulenza | 49 → 49 | 120 → 120 | no → sì | 21 → 21 |
| /contatti | 51 → 51 | 121 → 121 | no → sì | 21 → 21 |
| /privacy-policy | 40 → 40 | 74 → 131 | no → sì | 21 → 21 |
| /cookie-policy | 39 → 39 | 62 → 135 | no → sì | 21 → 21 |
| /avv-sergio-cosentini | 47 → 47 | 116 → 116 | sì → sì | 16 → 16 |
| /modello-231-organismo-di-vigilanza | 62 → 36 | 147 → 147 | no → sì | 9 → 9 |
| /diritto-amministrativo-appalti-pubblici | 67 → 41 | 133 → 133 | no → sì | 2 → 2 |
| /lo-studio | 35 → 35 | 105 → 105 | no → sì | 21 → 21 |
| /articoli/responsabilita-amministrativa-231-trasporto-merci-su-strada | 196 → 57 | 152 → 152 | no → sì | 4 → 4 |
| /articoli/divieto-riposo-settimanale-in-cabina-diritto-unione-231 | 185 → 56 | 149 → 149 | no → sì | 4 → 6 |
| /articoli/riforma-d-lgs-231-2001-responsabilita-organismo-di-vigilanza | 154 → 56 | 150 → 150 | no → sì | 8 → 8 |
| /articoli/responsabilita-231-trasporto-merci-rischio-strutturale-organismo-di-vigilanza | 154 → 62 | 153 → 153 | no → sì | 5 → 5 |
| /articoli/modello-231-e-reati-d574aaf1d6 | 105 → 44 | 140 → 140 | no → sì | 5 → 8 |
| /articoli | 50 → 50 | 89 → 124 | no → sì | 21 → 21 |
| / | 43 → 43 | 154 → 154 | no → sì | 21 → 21 |
| /sentenze-commentate/cassazione-penale-7563-2026-modello-231-contesto-agricolo | 151 → 51 | 153 → 153 | no → sì | 1 → 4 |
| /sentenze-commentate/cassazione-penale-sez-iv-2-agosto-2024-n-31665 | 70 → 44 | 150 → 150 | no → sì | 3 → 4 |
| /sentenze-commentate/sentenza-cassazione-12-febbraio-2026-n-5923 | 65 → 39 | 152 → 152 | no → sì | 4 → 4 |
| /sentenze-commentate/misure-cautelari-reali-sequestro-preventivo-periculum-in-mora | 93 → 40 | 151 → 151 | no → sì | 4 → 4 |
| /sentenze-commentate | 45 → 45 | 91 → 133 | no → sì | 21 → 21 |
| /attestati-e-pubblicazioni | 71 → 45 | 139 → 139 | no → sì | 1 → 3 |

## GET e HEAD di produzione

24 controlli con redirect seguiti, su tre percorsi con query esatta Google Business Profile e quattro origini. Esito finale 200 e query preservata in tutti i casi. La tabella indica i salti osservati, da ricontrollare dopo il deploy. La sequenza HTTP apex /pubblicazioni/ era 301 verso HTTPS apex, 301 verso HTTPS www, 301 verso /articoli e infine 200. I numeri non provano che il proxy del server sia Traefik o Caddy.

| Ingresso | / | /lo-studio | /pubblicazioni/ → /articoli |
|---|---:|---:|---:|
| HTTP apex | 2 | 2 | 3 |
| HTTPS apex | 1 | 1 | 2 |
| HTTP www | 1 | 1 | 2 |
| HTTPS www | 0 | 0 | 1 |

## Riproduzione

Usare Node 24, dipendenze da lockfile ed endpoint e project ID pubblici, senza chiavi API. Le verifiche complete usano un server locale che legge solo le raccolte pubbliche. I test di scrittura intercettano tutte le richieste esterne. Con rete aziendale usare solo CA attendibili. Per ridurre i tempi di confronto, conservare separatamente i log locali senza dati dei moduli.

```sh
export CHROMIUM=/usr/bin/chromium
npm test
npx --no-install tsc --noEmit -p tsconfig.app.json
npm run lint
VITE_MEASUREMENT=true npm run build
VITE_MEASUREMENT=true npm run test:privacy
VITE_MEASUREMENT=false npm run build
VITE_MEASUREMENT=false npm run test:privacy
npm run test:indexnow
npm run test:publication
npm run test:assessment
HOST=127.0.0.1 PORT=8808 node --use-env-proxy --use-system-ca scripts/server.js
# Altro terminale, con CHROMIUM impostato
npm run test:seo
npm run test:ui
```

Per registrare le misure locali avviare anche la build di riferimento su un'altra porta e ripetere lo stesso comando per ciascuna porta. Nessun risultato field disponibile. LCP, CLS e tempo eccedente i 50 ms dei long task nella finestra osservata dipendono anche dal carico della macchina, dalla rete verso il CMS e da Chromium. Questo ultimo dato non è il TBT Lighthouse né misura INP.

Comando di confronto con Chromium locale: `CHROMIUM=/usr/bin/chromium node scripts/check-performance.js 8808`.

## Risultati tecnici

- Build Vite e SSR nelle due modalità completate con codice 0. Bundle iniziale gzip da 192,86 a 193,82 kB con flag spento e 194,99 kB con flag acceso. CSS principale da 16,96 a 16,89 kB gzip. Restano il warning Vite sul chunk oltre 500 kB e l'import toast inutilizzato nel renderer. Valutare split mirato con prove di idratazione prima di modificare il caricamento.
- npm test completato con 22 test Vitest e 3 file Node. Eseguiti separatamente anche i test sulle notifiche aggiunti alla suite e la ripetizione dei test IndexNow con codice 0. Nessuna email reale. TypeScript e ESLint sui file modificati con codice 0. Il lint globale ha segnalato anche 12 errori in file non modificati (setup-appwrite, command, textarea, useAuth, useLinkedInArticles, appwrite) e 8 avvisi. Evitata la riscrittura di componenti estranei.
- check-indexnow e check-seo con codice 0. Verifiche di percorsi sospetti e casuali solo sul server locale. Copia senza il file, 404 GET e HEAD. Lettura CLI della sitemap reale in dry-run con una URL, nessuna POST. Test mock di invio con validazione, formato e stati 202 e 429.
- check-privacy con codice 0 in entrambe le configurazioni dopo ripetizione del test off interrotto per spazio disco. Flag spento, nessun accesso a GTM. Flag acceso, quattro caricamenti mock durante l'intera sequenza di navigazioni comprese riaperture, due tentativi di salvataggio fittizi, uno fallito e uno riuscito, un solo generate_lead. Il test copre anche rifiuto, revoca, storage negato, avanti/indietro, errori, reload e parametri sintetici. Nessuna dimostrazione di cosa trasmetterebbe il container Google reale.
- check-publication con codice 0, pubblicazione immediata e aggiornamento della scheda e dei metadati social, collisione, modifica, cancellazione e recupero dopo il 503 simulato.
- Limite bloccante per la validazione dell'immagine. Build Docker locale interrotta al primo tentativo dal certificato del proxy su npm ci. Con CA di sistema montate solo al build, npm ci completato. Il driver VFS ha esaurito il disco alla copia dello strato successivo. Anche la prova di bind mount su runtime esistente è fallita prima dell'avvio. Ripetere docker build e test su macchina con spazio sufficiente prima del rilascio, senza disattivare TLS. Non è stato alterato il trust store del progetto.
- check-ui con codice 0 a 390 e 1440 px, 22 pagine con e senza JavaScript, menu e navigazione, controlli tastiera e modulo simulato. check-assessment con codice 0 a 390, 1280, 768 px e dashboard. Non è una certificazione WCAG. Verificare tecnologie assistive reali, lettura del banner e compatibilità mobile del contenitore quando sarà disponibile uno staging autorizzato.

## Prestazioni di laboratorio

Tre aperture per configurazione in contesti Chromium distinti, viewport 390×900 e 1440×900, richieste browser fuori dal loopback bloccate, immagini locali abilitate, dati pubblici letti dal server, nessun throttling, osservazione fino a 1,7 secondi dopo load. Indicati valori mediani. Gli spostamenti sono la somma osservata senza input recente. Riferimento iniziale locale 958f3f1. L'installazione di Lighthouse da rete in /tmp è stata rifiutata dalla revisione automatica. Il precedente report PageSpeed resta un rilievo separato sulla produzione. Non confrontare i punteggi con queste misure.

| Percorso | Larghezza | LCP ms prima → dopo | Spostamenti prima → dopo | Long task oltre soglia ms prima → dopo |
|---|---:|---:|---:|---:|
| / | 390 | 3452 → 2056 | 0.00024 → 0.00024 | 705 → 1021 |
| / | 1440 | 5676 → 3496 | 0.00257 → 0.00257 | 984 → 1494 |
| /articoli/modello-231-e-reati-d574aaf1d6 | 390 | 1676 → 2032 | 0 → 0 | 492 → 233 |
| /articoli/modello-231-e-reati-d574aaf1d6 | 1440 | 3616 → 3008 | 0.00083 → 0.00083 | 663 → 615 |

La variabilità della macchina, lo spazio disco molto basso e i tempi di rete non permettono di attribuire le differenze al solo codice. Ripetere su staging con risorse stabili e Lighthouse prima del rilascio, poi verificare p75 reale in CrUX e Search Console.

Il ritratto della home ha priorità alta. Nel campione la mediana LCP scende in home, ma il tempo oltre la soglia dei long task sale. Sull'articolo mobile LCP sale di 356 ms. Prima di ulteriori interventi acquisire una traccia su ambiente stabile, distinguendo attività JavaScript, immagini, font e tempo di risposta del CMS. Nessuna conclusione sui Core Web Vitals reali.
