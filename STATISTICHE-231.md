# Statistiche 231

## Prima di pubblicare

Il progetto usa il database Appwrite `main`, la collection `assessment_stats` e un solo documento `totals`. Per Appwrite 1.7.4 il server legge i valori e li aggiorna con un solo PATCH numerico. Una coda interna serializza le richieste. Usare un unico processo del sito che scrive sul documento, anche durante i deploy. Evitare repliche, sovrapposizioni tra versioni e modifiche manuali dei totali mentre il sito raccoglie dati. Non serve un volume SQLite.

### Creazione una tantum

1. Sul proprio computer verificare con `node -v` di avere Node.js 22 o successivo. Usare il file aggiornato `setup-assessment.mjs`.
2. Nella console Appwrite del progetto corretto, creare una chiave temporanea con `collections.read`, `collections.write`, `attributes.read`, `attributes.write`, `documents.read` e `documents.write`. Evitare altri permessi.
3. Aprire il terminale nella cartella del file. Da Mac o Linux, se il file è in Download, usare `cd ~/Downloads`. Da PowerShell usare `Set-Location "$HOME/Downloads"`.
4. Eseguire `node setup-assessment.mjs`. Non occorrono pacchetti aggiuntivi. Inserire l’endpoint HTTPS che termina in /v1 e il Project ID del sito. Verificare attentamente il dominio e il progetto prima di digitare CREA. Incollare la chiave temporanea al prompt nascosto e premere Invio.
5. Attendere il messaggio «Verificati 45 contatori in main/assessment_stats/totals.» Revocare subito la chiave temporanea anche se l’operazione si interrompe. Lo script si può rieseguire prima di attivare il traffico. Non cancella la collection e non azzera i contatori esistenti.

La collection deve avere Document Security disattivata e solo il permesso di lettura per la label `admin`. Tutti i 45 campi sono interi non negativi. I cinque totali sono `adoption`, `weak`, `improve`, `structured`, `risk`. I quaranta nuovi campi usano i prefissi da `q01_` a `q10_` con i suffissi `yes`, `partial`, `no`, `unknown`. Lo storico precedente resta separato dal campione per domanda.

### Coolify

- Aggiungere `APPWRITE_ASSESSMENT_KEY` come segreto di runtime, senza prefisso VITE. Creare una seconda chiave dedicata con soli permessi `documents.read` e `documents.write`. Il suo ambito è il progetto, custodirla lato server. La Dashboard usa la sessione Appwrite dell’amministratore per mostrare i valori.
- Se il container è raggiungibile solo tramite un proxy fidato che aggiunge l’IP reale del client come ultimo valore di X-Forwarded-For, impostare `ASSESSMENT_TRUST_PROXY=1` a runtime. Verificare la catena prima di abilitarlo. Con più proxy occorre normalizzare l’header al proxy fidato. Senza questa variabile viene usato l’IP del peer diretto, quindi tutti gli utenti dietro lo stesso proxy potrebbero condividere la quota.
- Escludere corpi delle richieste, token, indirizzi e header sensibili dai log di accesso e dai sistemi di monitoraggio della rotta /api/assessment. Verificare anche la conservazione dei log Appwrite. Non usare strumenti di registrazione delle sessioni sui moduli.
- Dopo il deploy controllare con due reti diverse che i limiti siano indipendenti. Il limite è di cinque richieste statistiche valide in dieci minuti per IP, sui due percorsi insieme. Il blocco dei duplicati dura dieci minuti per ID di invio. Entrambi sono per processo, decadono al riavvio e non identificano persone uniche. Più repliche richiederebbero un coordinamento condiviso delle scritture e dei limiti.
- Il risultato sul dispositivo resta disponibile se non si aderisce, se l'API risponde con 429 o se Appwrite è indisponibile. Le statistiche sono facoltative e separate dal riepilogo di consulenza. Nessun recupero automatico di invii incerti.

### Verifica con dati sintetici in staging

Controllare la baseline. Senza spunta nessun incremento. Con spunta sul primo percorso e dieci Sì, aumentano di 1 solo structured e i dieci campi yes. Ripetendo il calcolo nella pagina non cambia nulla. Il secondo percorso incrementa solo risk. Verificare che un visitatore senza label admin non possa leggere i dati e che la Dashboard mostri i conteggi corretti. Se la prova fallisce, verificare gli scope delle due chiavi e sospendere la pubblicazione.

### Lettura

Per il Modello, (2 × Sì + In parte) / totale per domanda. No e Non so valgono zero, ma uno segnala un controllo dichiarato assente e l’altro incertezza. La soglia di dieci compilazioni è una scelta di presentazione, senza significatività statistica garantita. Il campione è volontario. Un punteggio basso suggerisce un tema da verificare nei colloqui, senza misurare la dimensione di un mercato. Il percorso di esposizione non ha risposte corrette o sbagliate.
