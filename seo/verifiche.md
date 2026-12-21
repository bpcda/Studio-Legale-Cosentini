# Verifiche del 21 dicembre 2026

> Report storico del commit e5d6e6e. Per il server dinamico e le prove di pubblicazione consultare README.md in questa cartella.

## Prima

Con curl sul dominio pubblico l’articolo `/articoli/6ac94bf40032cf035bc3` ha restituito questi elementi iniziali.

```html
<title>Studio Legale Cosentini — Avvocati Napoli e Roma</title>
<link rel="canonical" href="https://www.cosentini.it/" />
<div id="root"></div>
```

La richiesta HEAD a `/test-seo-404-xyz` ha restituito HTTP 200. La sitemap pubblica aveva sette loc. In main, scripts/generate-sitemap.js richiedeva anche APPWRITE_API_KEY e ripiegava sui soli percorsi statici se la lettura falliva. La gestione dei segreti sul server effettivo non è nota. Nginx cercava sempre /index.html in assenza del file richiesto. public/robots.txt indicava già la sitemap www e permetteva la scansione. La ricerca nella cronologia Git non ha restituito altri permalink WordPress.

## Dopo, su Nginx locale

Il controllo HTTP legge i byte ricevuti e analizza l’HTML con JSDOM senza esecuzione di script. Per ogni pagina controlla anche H1, title e description unici, canonical, Open Graph, Twitter, JSON-LD e destinazioni dei link. Di seguito alcuni estratti dalle risposte 200.

### /

```html
<title data-rh="true">Studio Legale Cosentini — Avvocati Napoli e Roma</title>
<meta data-rh="true" name="description" content="Studio Legale Cosentini. Assistenza legale in diritto civile, amministrativo, recupero crediti, trust e wealth management. Sedi a Napoli e Roma.">
<link data-rh="true" rel="canonical" href="https://www.cosentini.it/">
```

Una boutique legale italiana dedicata alla consulenza strategica per imprese, patrimoni e persone.…

### /lo-studio

```html
<title data-rh="true">Lo Studio | Studio Legale Cosentini</title>
<meta data-rh="true" name="description" content="Scopri lo Studio Legale Cosentini: chi siamo, le nostre competenze e il nostro team di avvocati a Napoli e Roma.">
<link data-rh="true" rel="canonical" href="https://www.cosentini.it/lo-studio">
```

Assistenza e consulenza legale qualificata con esperienza consolidata. Sedi operative a Napoli e Roma, operiamo su tutto il territorio nazionale.

### /articoli/riforma-d-lgs-231-2001-responsabilita-organismo-di-vigilanza

```html
<title data-rh="true">Riforma del D.Lgs. 231/2001: più garanzie per l’ente, ma anche una nuova responsabilità sostanziale per l’Organismo di Vigilanza | Studio Legale Cosentini</title>
<meta data-rh="true" name="description" content="La riforma del D.Lgs. 231/2001 approvata dal Consiglio dei ministri il 4 agosto rappresenta probabilmente il più significativo tentativo di revisione…">
<link data-rh="true" rel="canonical" href="https://www.cosentini.it/articoli/riforma-d-lgs-231-2001-responsabilita-organismo-di-vigilanza">
```

La riforma del D.Lgs. 231/2001 approvata dal Consiglio dei ministri il 4 agosto rappresenta probabilmente il più significativo tentativo di revisione organica del sistema della responsabilità degli en…

### /sentenze-commentate/cassazione-penale-sez-iv-2-agosto-2024-n-31665

```html
<title data-rh="true">Cass. pen., Sez. IV, 2 agosto 2024, n. 31665 | Studio Legale Cosentini</title>
<meta data-rh="true" name="description" content="La Cassazione, con la sentenza n. 31665/2024, lancia un messaggio molto chiaro a chi si occupa di compliance 231: la responsabilità dell’ente non può…">
<link data-rh="true" rel="canonical" href="https://www.cosentini.it/sentenze-commentate/cassazione-penale-sez-iv-2-agosto-2024-n-31665">
```

La Cassazione, con la sentenza n. 31665/2024, lancia un messaggio molto chiaro a chi si occupa di compliance 231: la responsabilità dell’ente non può essere costruita in automatico, ma neppure la dife…

## Numeri e risposte

- 15 URL canonici su https://www.cosentini.it, sette pagine statiche, quattro articoli e quattro sentenze. Nessun duplicato, percorso privato, filtro o 404. Otto lastmod da Appwrite. Un esempio è 2026-10-09T20:17:58.000Z per l’articolo sulla riforma.
- HTTP 301 da http://www.cosentini.it/lo-studio e https://cosentini.it/lo-studio verso https://www.cosentini.it/lo-studio simulando le intestazioni del terminatore TLS. Prova di 49 voci nella mappa generata, ciascuna con host www e senza www, schema HTTP e HTTPS, inclusi test di conservazione della query.
- HTTP 301 da /articoli/6ac94bf40032cf035bc3 allo slug della riforma sopra indicato. /pubblicazioni/ e /category/uncategorized/ vanno direttamente a /articoli. Ogni destinazione risponde 200.
- HTTP 404 con noindex per /missing, /articoli/missing, /sentenze-commentate/missing e file inesistenti. /login e /dashboard hanno la shell privata noindex.
- Chromium a 390×900 e 1440×900 con e senza JavaScript, 15 pagine per combinazione. Controllati anche menu, apertura profilo, dettagli, pulsante indietro e abilitazione form. Nessun invio. Non ci sono filtri interattivi negli archivi pubblici di questa revisione. Risorse esterne escluse dal test automatico, inclusi font Google, badge, iframe PDF e GTM. Il PDF è stato letto separatamente.
- Report Vite locale del bundle client principale con le stesse dipendenze prima e dopo la separazione della dashboard. Da 1.093,45 kB a 613,87 kB minificati e da 331,94 a 185,30 kB gzip. Rimane il warning di chunk oltre 500 kB. CSS 12,41 kB gzip. Nessuna misura dei Core Web Vitals reali.
- npm test, TypeScript app e configurazione Vite, test:seo e test:ui superati. Lint globale da 34 a 23 errori e otto warning invariati. I residui sono in file estranei all’intervento, tra cui manager amministrativi, componenti UI, SDK, form e configurazione Tailwind.
- La build npm ha letto i dati pubblici reali sul sistema ospite. Nel builder Docker il download delle dipendenze è fallito per la CA del proxy. Anche con la CA temporanea i test di rete nel builder hanno restituito ENOTFOUND o ECONNREFUSED. Interrotto il secondo tentativo di npm ci. Ripetere la build multistadio in CI con accesso a npm e Appwrite. Lo stadio finale è stato costruito separatamente da nginx:alpine con gli artefatti locali. Superati nginx -t e l’intera suite HTTP nella relativa immagine dopo la correzione dei permessi.
