# Personal Kanban

Lavagna Kanban personale ispirata al libro *Personal Kanban* (Jim Benson, Tonianne DeMaria Barry): backlog nei quadranti di importanza e urgenza, Ready con limite WIP, Today pianificato sul tempo libero reale, The Pen con i solleciti, matrice per tag, modelli di sequenze e collegamento con Calendario tramite Comandi Rapidi.

App web installabile (iPhone e Mac), senza dipendenze né build: HTML, CSS e JavaScript. Dati cifrati sul dispositivo (AES-GCM 256), sincronizzati su un progetto Supabase personale.

Istruzioni complete in italiano: [LEGGIMI.md](LEGGIMI.md).

| File | Cosa fa |
|---|---|
| `index.html`, `style.css`, `js/app.js` | Interfaccia |
| `js/model.js` | Regole: quadranti, sequenze, tempo del giorno, pianificazione, agenda |
| `js/store.js` | Archivio locale cifrato |
| `js/sync.js` | Sincronizzazione e agenda via API REST di Supabase |
| `supabase.sql` | Tabelle e funzioni da eseguire una volta su Supabase |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installazione e funzionamento offline |
