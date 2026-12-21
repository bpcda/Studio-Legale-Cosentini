# SEO tecnico e rilascio

Il codice di base è `354046a`. La build Vite produce il client e un bundle React usato solo per la generazione. React Router e Helmet renderizzano i componenti originali. Ogni pagina incorpora solo i dati della propria query. La navigazione SPA successiva legge le stesse istantanee da /data. La dashboard e il form continuano a usare l’SDK Appwrite. Nessuna chiave amministrativa è necessaria.

## Build riproducibile

Usare Node 20 aggiornato o successivo e npm. Impostare nell’ambiente o in .env.local i due parametri pubblici già utilizzati dalla SPA. Verificare che siano quelli del progetto voluto, soprattutto in staging.

```sh
export VITE_APPWRITE_ENDPOINT=https://api.cosentini.it/v1
export VITE_APPWRITE_PROJECT_ID=69ee63d10023cad5bb3a
npm ci
npm test
npm run lint
npx tsc --noEmit -p tsconfig.app.json
npx tsc --noEmit -p tsconfig.node.json
npm run build
docker build --build-arg VITE_APPWRITE_ENDPOINT --build-arg VITE_APPWRITE_PROJECT_ID -t cosentini-seo:local .
docker run --rm -p 127.0.0.1:8808:80 cosentini-seo:local
```

Da un secondo terminale, con la stessa versione dei dati, eseguire `npm run test:seo` e `npm run test:ui`. Il secondo richiede Chromium di Playwright o la variabile CHROMIUM con il percorso del binario. SHOTS è una directory facoltativa per le schermate. I test bloccano le richieste esterne del browser e non inviano il form. Per verificare i 301 usare Nginx, non il server Vite. In sviluppo usare `npm run dev` con i medesimi parametri. Vite espone gli stessi dati pubblici tramite middleware.

## Pubblicazione CMS

- Il database main espone in lettura anonima articles, commented_sentences e team_members. Controllare i permessi di lettura prima di ogni rilascio. Il generatore esclude gli articoli esterni dai dettagli e dalla sitemap. Non legge richieste di consulenza.
- Un nuovo documento interno richiede `npm run seo:slugs`, revisione e commit del diff di slugs.json prima della build. Gli otto slug iniziali sono sintesi dei titoli. Le modifiche successive ai titoli mantengono lo slug. Per rimuovere un documento rivedere la voce nel registro e predisporre in wordpress.json i percorsi storico e descrittivo verso una destinazione equivalente, se esiste. Evitare destinazioni generiche.
- Dopo ogni modifica pubblica, inclusi team, cancellazioni e rettifiche, avviare nuova build e sostituire insieme HTML, JSON, asset, sitemap e mappa. Configurare il trigger sul sistema CI effettivo, non presente nella repo, ad esempio webhook Appwrite sui tre eventi di creazione, modifica e cancellazione delle sole collezioni pubbliche. Avvisare il responsabile in caso di fallimento. Fino al rilascio resta visibile la versione precedente, anche in caso di rimozioni urgenti. Invalidare anche le cache di frontiera.
- Date degli articoli da date. Per i commenti si usa la data di inserimento già mostrata dalla SPA, distinta dalla data della pronuncia. lastmod usa la più recente tra pubblicazione e modifica. Per le pagine statiche è omesso in assenza di una data editoriale affidabile. Per le informative verificare con lo Studio la data del testo, qui basata sul commit 07e6a17 anziché sulla data di visita.
- Il file 69f130e50033be9a8dca.txt contiene il primo paragrafo del PDF pubblico 69f130e5000adb16a709, pagina 1, firmato da Sergio. Viene usato solo se coincidono documento e allegato e il commento è vuoto. Se il PDF cambia, ricontrollare l’estratto. Nessuna modifica al database.
- wordpress.json usa percorsi senza slash finale. Il generatore crea entrambe le forme. Nella cronologia disponibile non emergono altri permalink WordPress. Integrare la mappa con export storico, log e Search Console. Le bozze in bozze.md richiedono approvazione di Sergio.

## Hosting e verifiche dopo autorizzazione

Al terminatore TLS davanti al container associare entrambi gli host e certificati validi. Inoltrare Host originale e sovrascrivere X-Forwarded-Proto con lo schema effettivo, mai con un valore passato dal client. Impedire accesso pubblico diretto all’origine. Inoltrare le richieste HTTP e HTTPS al container sulla porta 80, senza fallback SPA o redirect intermedi. Con un reverse proxy Nginx, usare nel location di proxy le direttive seguenti.

```nginx
proxy_set_header Host $host;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_intercept_errors off;
```

Il container combina host, protocollo, vecchi ID e slash in un solo 301. Senza l’header corretto HTTPS su www può entrare in loop. Se la piattaforma non usa il Dockerfile, installare dist in /usr/share/nginx/studio, dist-ssr/redirects.map in /etc/nginx/redirects.map e util/nginx.conf in /etc/nginx/conf.d/default.conf. Eseguire nginx -t prima di ricaricare. Su altro hosting replicare le regole all’edge. Non distribuire il bundle server. Verificare DNS prima di ipotizzare modifiche.

Controlli da ripetere sul dominio dopo il rilascio autorizzato

```sh
curl -I http://cosentini.it/pubblicazioni/
curl -I https://cosentini.it/lo-studio
curl -I https://www.cosentini.it/articoli/6ac94bf40032cf035bc3
curl -I https://www.cosentini.it/inesistente-test-seo
curl -fsS https://www.cosentini.it/sitemap.xml
```

Ispezionare home, Studio, archivi e dettagli in Search Console, confrontare canonical scelto e dichiarato, inviare la sitemap www e monitorare 404 e indicizzazione. Validare i dati strutturati e i Core Web Vitals sul sito rilasciato. Verificare GTM e consenso con il titolare. Per Google Business Profile controllare titolarità, recapiti e orari di Napoli. Prima di aprire una scheda Roma verificarne i requisiti. Confermare con Sergio dati professionali, sedi, PEC, partita IVA, credenziali e testi prima di aggiungerli.

## Rollback

Conservare immagine e configurazione del proxy precedenti. Prima di esporre i 301 provare lo staging con le stesse intestazioni. Se occorre ripristinare, ridistribuire l’immagine precedente e ripristinare il proxy. Se gli slug sono già circolati, predisporre prima del rollback una riscrittura interna verso i vecchi dettagli SPA per gli slug già memorizzati dai client. Evitare 301 inversi, che possono creare loop. Per annullare il codice usare git revert dei commit del branch dal più recente. Nessuna migrazione del database.
