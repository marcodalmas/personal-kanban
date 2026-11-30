# Personal Kanban — guida

Un'app per gestire il lavoro e la vita personale con il metodo del libro *Personal Kanban*: **visualizza il lavoro** e **limita il lavoro in corso**. Funziona su iPhone e su Mac, anche offline.

| Parte | Dove sta |
|---|---|
| App | Questi file, pubblicati con GitHub Pages |
| Card, contenitori, tag, modelli | Sul dispositivo, cifrati con la tua password; copia cifrata sul tuo database Supabase |
| Agenda | Il Comando Rapido «Kanban Sync» legge e scrive in Calendario |

---

## 1. Pubblicare l'app (una volta, 2 minuti)

1. Apri il repository **personal-kanban** su github.com.
2. **Settings → Pages**.
3. In «Build and deployment» scegli Source: **Deploy from a branch**, Branch: **main**, cartella **/ (root)** → **Save**.
4. Dopo un minuto l'app è su **https://marcodalmas.github.io/personal-kanban/**

## 2. Preparare il database (una volta, 3 minuti)

Puoi usare lo stesso progetto Supabase del Bilancio («The Ledger»): le tabelle del Kanban hanno nomi diversi e non toccano il Bilancio.

1. Apri il progetto su supabase.com → **SQL Editor** → **New query**.
2. Incolla tutto il contenuto del file `supabase.sql` di questo repository → **Run**. Deve comparire «Success».
3. L'utente è lo stesso del Bilancio (email e password che usi già). Non serve crearne un altro.

## 3. Installare l'app

- **iPhone:** apri l'indirizzo con Safari → tasto Condividi → **Aggiungi alla schermata Home**.
- **Mac:** apri l'indirizzo con Safari → menu Archivio → **Aggiungi al Dock**.

**Sul primo dispositivo** (per esempio il Mac):
1. «Inizia su questo dispositivo» → scegli la **password dell'archivio**. Salvala nel Portachiavi: senza, i dati non si recuperano.
2. Ingranaggio (Impostazioni) → **Database e sincronizzazione** → indirizzo e chiave pubblica del progetto (se sul Mac hai già il Bilancio in Safari sono proposti da soli), email e password dell'utente Supabase → **Accedi e sincronizza**.

**Sul secondo dispositivo** (per esempio l'iPhone): «Ho già il Kanban su un altro dispositivo» → stessi dati del database + password dell'archivio.

La password dell'archivio viene chiesta solo la prima volta su ogni dispositivo.

## 4. Collegare l'agenda: il Comando Rapido «Kanban Sync»

Il Comando Rapido fa due cose ogni volta che parte:
1. **scrive** in Calendario le attività che hai messo in agenda dall'app (e cancella o sposta quelle cambiate);
2. **legge** da Calendario gli orari occupati di oggi e dei prossimi 14 giorni (solo inizio, fine e nome del calendario: niente titoli, partecipanti o note) e li manda all'app, che così calcola il tuo tempo libero.

Si crea una volta sola, sull'iPhone: grazie a iCloud compare anche sul Mac.

### 4.1 Preparazione

1. In **Calendario** crea un nuovo calendario chiamato **Kanban** nell'account **iCloud** (così si vede su tutti i dispositivi). Scegli un colore che ti piace: lì finiranno le attività pianificate.
2. Nell'app: Impostazioni → **Agenda (Comando Rapido)** → **Genera il codice per il Comando Rapido**. Compaiono tre valori: **Codice segreto**, **Indirizzo**, **Chiave pubblica**. Tocca «Copia tutto» e incollali in una nota temporanea: ti servono tra poco. Il codice si vede solo in quel momento (se lo perdi, lo rigeneri).

### 4.2 Costruzione del Comando Rapido

Apri **Comandi Rapidi** → **+** → chiamalo esattamente **Kanban Sync**. Aggiungi le azioni nell'ordine (cercale nella barra in basso). Tra parentesi c'è il nome inglese, se il telefono è in inglese.

**Parte A — i tre valori**

1. **Testo** (Text): incolla il *Codice segreto*.
2. **Imposta variabile** (Set Variable): nome `Codice`.
3. **Testo**: incolla l'*Indirizzo* (finisce con `/rest/v1/rpc/`).
4. **Imposta variabile**: nome `Indirizzo`.
5. **Testo**: incolla la *Chiave pubblica*.
6. **Imposta variabile**: nome `Chiave`.

**Parte B — scrivere in Calendario**

7. **Ottieni contenuto dell'URL** (Get Contents of URL).
   - URL: la variabile `Indirizzo` seguita dal testo `kanban_pull` (scrivi subito dopo la variabile, senza spazi).
   - Tocca la freccia per le opzioni: Metodo **POST**.
   - Intestazioni: aggiungi `apikey` = variabile `Chiave`.
   - Corpo della richiesta: **JSON** → aggiungi un campo di tipo **Testo**: chiave `p_token`, valore variabile `Codice`.
8. **Ripeti con ogni elemento** (Repeat with Each) in *Contenuto dell'URL*. Dentro la ripetizione:
   1. **Ottieni valore del dizionario** (Get Dictionary Value): valore per la chiave `id` in *Elemento ripetuto* → poi **Aggiungi a variabile** (Add to Variable) `Fatti`.
   2. **Ottieni valore del dizionario**: chiave `note` in *Elemento ripetuto* → **Imposta variabile** `NotaOp`.
   3. **Ottieni valore del dizionario**: chiave `kind` in *Elemento ripetuto*.
   4. **Se** (If) *Valore dizionario* **è** `create`:
      - **Ottieni valore del dizionario** chiave `start` in *Elemento ripetuto* → **Imposta variabile** `Inizio`.
      - **Ottieni valore del dizionario** chiave `end` in *Elemento ripetuto* → **Imposta variabile** `Fine`.
      - **Ottieni valore del dizionario** chiave `title` in *Elemento ripetuto* → **Imposta variabile** `Titolo`.
      - **Aggiungi nuovo evento** (Add New Event): Titolo = `Titolo`, Calendario = **Kanban**, Inizio = `Inizio`, Fine = `Fine`; tocca «Mostra altro» → Note = `NotaOp`. Disattiva «Mostra durante l'esecuzione».
   5. **Altrimenti** (Otherwise):
      - **Trova eventi di calendario** (Find Calendar Events): aggiungi il filtro **Calendario è Kanban**; nessun limite.
      - **Ripeti con ogni elemento** in *Eventi di calendario*:
        - **Ottieni dettagli degli eventi di calendario** (Get Details of Calendar Events): **Note** di *Elemento ripetuto 2*.
        - **Se** *Note* **contiene** `NotaOp` → **Rimuovi eventi** (Remove Events): *Elemento ripetuto 2*; disattiva «Conferma prima della rimozione».
        - Fine Se.
      - Fine Ripeti.
   6. Fine Se.
9. Fine Ripeti.

**Parte C — leggere l'agenda**

10. **Trova eventi di calendario**: in alto scegli **Qualsiasi** (Any) e aggiungi due filtri: **Data di inizio è oggi** e **Data di inizio è nei prossimi 15 giorni**. Nessun limite (o un limite alto, per esempio 500).
11. **Ripeti con ogni elemento** in *Eventi di calendario*:
    1. **Ottieni dettagli degli eventi di calendario**: **Note** di *Elemento ripetuto*.
    2. **Abbina testo** (Match Text): schema `kanban:[0-9A-Za-z_-]+` in *Note*.
    3. **Testo** con una sola riga, così (le barre verticali `|` vanno scritte):
       `Data di inizio|Data di fine|È tutto il giorno|Calendario|Corrispondenze`
       dove:
       - *Data di inizio*: inserisci la variabile *Elemento ripetuto*, toccala e scegli **Data di inizio**; poi, sempre toccandola, **Formato data: ISO 8601** con **Includi ora ISO 8601** attivo;
       - *Data di fine*: come sopra con **Data di fine**;
       - *È tutto il giorno*: *Elemento ripetuto* → **È tutto il giorno** (Is All Day);
       - *Calendario*: *Elemento ripetuto* → **Calendario**;
       - *Corrispondenze*: la variabile *Corrispondenze* dell'azione «Abbina testo».
    4. **Aggiungi a variabile** `Righe`.
12. Fine Ripeti.
13. **Combina testo** (Combine Text): `Righe` con **A capo** (New Lines) → **Imposta variabile** `Eventi`.
14. **Combina testo**: `Fatti` con **A capo** → **Imposta variabile** `FattiTesto`.
15. **Ottieni contenuto dell'URL**:
    - URL: `Indirizzo` seguita da `kanban_push`.
    - Metodo **POST**, intestazione `apikey` = `Chiave`.
    - Corpo **JSON** con tre campi di tipo Testo: `p_token` = `Codice`, `p_done` = `FattiTesto`, `p_events` = `Eventi`.

Fatto. Avvialo una volta a mano con ▶︎: ti chiederà il permesso di usare Calendario e di collegarsi a `supabase.co`. Rispondi **Consenti sempre**. La risposta finale deve contenere `"ok" : true`.

### 4.3 Farlo partire da solo

- **Ogni mattina:** Comandi Rapidi → **Automazione** → **+** → **Ora del giorno** → per esempio 7:00, ogni giorno → **Esegui immediatamente** → azione **Esegui comando rapido: Kanban Sync**. Puoi aggiungerne altre (13:00, 18:00) per tenere aggiornato il tempo libero.
- **Quando pianifichi dall'app:** con «Apri il Comando Rapido da solo dopo ogni modifica» attivo (Impostazioni → Agenda), l'app apre Kanban Sync appena metti, sposti o togli un'attività dall'agenda. Su iPhone, quando ha finito, torna all'app con il gesto o il tasto in alto a sinistra.
- **Quando vuoi:** in Today c'è **Aggiorna agenda**.

### 4.4 Come si comporta l'agenda

| Cosa fai sulla card | Cosa succede all'evento nel calendario Kanban |
|---|---|
| La chiudi **prima** dell'inizio | Cancellato |
| La chiudi **durante** | Accorciato fino all'ora di chiusura |
| La chiudi **dopo** la fine | Resta com'è |
| La sposti a un altro orario o giorno | Spostato |
| La riporti in Backlog o Ready, o la mandi in The Pen | Cancellato |
| Cambi durata, azione o tag | Aggiornato |
| Sposti o cancelli l'evento **in Calendario** | Alla lettura successiva la card si aggiorna |

Gli eventi del calendario Kanban non contano come impegni nel calcolo del tempo libero: sono le tue attività. Gli eventi «tutto il giorno» non vengono contati come occupati.

---

## Come si usa

**Lavagna.** Backlog diviso nei quattro quadranti di importanza e urgenza, poi Ready (con limite WIP), Today (con il tempo caricato rispetto a quello libero), The Pen (in attesa di altri, con il sollecito) e Done (la settimana in corso; il resto è nell'Archivio). Sul Mac trascini le card; su iPhone tocchi una card e scegli dove spostarla.

**Matrice.** Tutte le attività aperte nei quattro quadranti, raggruppate per tag, con numero e ore. Filtri per stato; sul Mac trascini un'attività in un altro quadrante per cambiarne la priorità.

**Today.** Il tempo che resta oggi (finestra di lavoro − agenda − margine), la giornata disegnata con gli impegni, le attività del giorno e i suggerimenti da Ready che ci stanno ancora. **Pianifica la giornata** sistema le attività negli spazi liberi.

**Modelli.** Sequenze di attività che ripeti spesso (per esempio «Proposta di collaborazione»). Applicandole scegli il tag e l'app crea le card collegate: la seconda compare quando chiudi la prima, e così via. Un passo può andare direttamente in The Pen con il sollecito dopo N giorni. Puoi creare un modello anche dalle card di un tag.

**Filtri.** In alto: contenitori (uno o più), tag (uno o più, anche «Senza tag») e ricerca. Valgono per lavagna, matrice e Today. Il tempo di Today conta sempre tutte le card, anche quelle nascoste dai filtri.

**Tasti sul Mac.** `n` nuova attività, `/` cerca, `Esc` chiude.

## Backup

Impostazioni → **Salva backup cifrato** → su iPhone «Salva su File» → iCloud Drive. Si ripristina con la password dell'archivio, anche senza Supabase. «Esporta dati leggibili» crea un JSON non cifrato con tutto.

**Piano gratuito di Supabase:** se per una settimana nessun dispositivo sincronizza, il progetto va in pausa; l'app continua a funzionare con i dati locali e lo riattivi dalla dashboard con un clic. Con l'automazione del mattino il progetto resta sempre attivo.

## Se qualcosa non va

- **Il Comando Rapido dà «Codice del Comando Rapido non valido»:** rigenera il codice nell'app e incollalo nella prima azione Testo.
- **«Aggiungi nuovo evento» non accetta l'orario:** prima di quell'azione aggiungi **Data** (Date) con valore la variabile `Inizio` (e un'altra per `Fine`) e usa quelle date nell'evento.
- **Today dice «Agenda non ancora letta»:** il Comando Rapido non ha mai completato la Parte C. Avvialo a mano e guarda quale azione si ferma.
- **Le card non arrivano sull'altro dispositivo:** controlla il pallino accanto all'ingranaggio (verde = sincronizzato) e, in Impostazioni → Database, «Sincronizza ora».
