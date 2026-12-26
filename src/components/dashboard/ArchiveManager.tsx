import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { databases, DB_ID, storage, ID, Query, getFileUrl } from "@/lib/appwrite";
import { categories, archivePath, type RecordEntry } from "@/lib/archive";
import { notifyPublication } from "@/hooks/usePublicPage";
import { teamPhoto } from "@/lib/teamPhoto";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const collection = "archive";
export default function ArchiveManager() {
  const [editing, edit] = useState<RecordEntry>();
  const [busy, setBusy] = useState(false);
  const [status, report] = useState("");
  const [revision, reset] = useState(0);
  const {data, isLoading, isError, refetch} = useQuery({
    queryKey: ["admin",collection],
    queryFn: async () => {
      const rows: RecordEntry[] = [];
      for (;;) {
        const queries = [Query.limit(100), Query.orderDesc("year")];
        if (rows.length) queries.push(Query.cursorAfter(rows[rows.length-1].$id));
        const page = await databases.listDocuments(DB_ID,collection,queries);
        rows.push(...page.documents as unknown as RecordEntry[]);
        if (!page.documents.length || rows.length >= page.total) return rows;
      }
    },
  });

  async function change(row: RecordEntry | undefined, fields?: FormData) {
    if (busy) return;
    if (!fields && !confirm("Eliminare la scheda e il relativo allegato?")) return;
    setBusy(true);
    report("");
    let uploaded: string | undefined;
    try {
      if (fields) {
        const value = (key: string) => String(fields.get(key) || "").trim();
        if (!value("title") || !value("source")) throw Error("Indica titolo ed ente o testata.");
        const link = value("link");
        if (link && !/^https:\/\//i.test(link)) throw Error("Usa un indirizzo HTTPS.");
        const input = fields.get("file");
        let fileId = row?.fileId ?? null;
        let format = row?.format ?? null;
        if (input instanceof File && input.size) {
          if (input.size > 10485760) throw Error("Il file supera 10 MB.");
          const file = input.type === "application/pdf" ? new File([input],"documento.pdf",{type:input.type}) : teamPhoto(input);
          format = file.type.split("/")[1];
          const created = await storage.createFile(collection, ID.unique(), file);
          fileId = uploaded = created.$id;
        } else if (fields.has("remove")) {
          fileId = format = null;
        }
        const payload = {title:value("title"), category:value("category"), year:Number(value("year")),
          source:value("source"), detail:value("detail") || null, link:link || null, fileId, format};
        if (row) await databases.updateDocument(DB_ID,collection,row.$id,payload);
        else await databases.createDocument(DB_ID,collection,ID.unique(),payload);
      } else if (row) await databases.deleteDocument(DB_ID,collection,row.$id);
    } catch (error) {
      if (uploaded) await storage.deleteFile(collection,uploaded).catch(() => report("Verifica il file su Appwrite."));
      report(error instanceof Error ? error.message : "Operazione non riuscita.");
      setBusy(false);
      return;
    }
    report(fields ? "Scheda pubblicata." : "Scheda eliminata.");
    if (row?.fileId && (uploaded || !fields || fields.has("remove"))) {
      await storage.deleteFile(collection,row.fileId).catch(() => report("Scheda aggiornata. Rimuovi il precedente file pubblico da Appwrite."));
    }
    notifyPublication(collection);
    edit(undefined);
    reset(n => n+1);
    await refetch();
    setBusy(false);
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void change(editing,new FormData(e.currentTarget));
  }
  if (isLoading) return <p>Caricamento…</p>;
  if (isError) return <p role="alert">Archivio non disponibile. Verifica la configurazione Appwrite e i permessi.</p>;
  return <div className="space-y-5">
    <a className="underline" href={archivePath} target="_blank" rel="noreferrer">Apri archivio pubblico ↗</a>
    <form key={editing?.$id || revision} onSubmit={submit}>
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2 border bg-card p-5">
        <h2 className="sm:col-span-2 text-3xl">{editing ? "Modifica scheda" : "Nuova scheda"}</h2>
        <label>Categoria<select className="block bg-background border p-2 w-full" name="category" defaultValue={editing?.category}>
          {categories.map(c => <option key={c}>{c}</option>)}</select></label>
        <label>Anno<Input name="year" type="number" min="1900" max="2100" required defaultValue={editing?.year} /></label>
        <label className="sm:col-span-2">Titolo<Input name="title" required maxLength={300} defaultValue={editing?.title}/></label>
        <label>Ente o testata<Input name="source" required maxLength={200} defaultValue={editing?.source}/></label>
        <label>Data, luogo o pagine (facoltativo)<Input name="detail" maxLength={300} defaultValue={editing?.detail}/></label>
        <label>Fonte online (facoltativa)<Input name="link" type="url" maxLength={1500} placeholder="https://" defaultValue={editing?.link}/></label>
        <label>Allegato facoltativo · PDF, JPEG, PNG o WebP fino a 10 MB<Input type="file" name="file" accept="application/pdf,image/jpeg,image/png,image/webp"/></label>
        {editing?.fileId && <div><a className="underline" href={getFileUrl(collection, editing.fileId)} target="_blank" rel="noreferrer">Vedi allegato</a>
          <label className="ml-4"><input type="checkbox" name="remove"/> Rimuovi allegato</label></div>}
        <label className="sm:col-span-2"><input type="checkbox" required/> Ho verificato i dati personali e i diritti di pubblicazione. La scheda e il file saranno pubblici.</label>
        <Button type="submit">{busy ? "Salvataggio…" : editing ? "Salva modifiche" : "Pubblica"}</Button>
        {editing && <Button type="button" variant="outline" onClick={()=>edit(undefined)}>Annulla</Button>}
      </fieldset>
    </form>
    <p role="status">{status}</p>
    {data?.map(row => <div key={row.$id} className="flex flex-wrap gap-3 items-center border-t py-4">
      <span className="mr-auto">{row.year} · {row.title}</span>
      <Button disabled={busy} variant="outline" onClick={()=>{edit(row);report("");window.scrollTo(0,0)}}>Modifica</Button>
      <Button disabled={busy} variant="outline" onClick={()=>void change(row)}>Elimina</Button>
    </div>)}
  </div>;
}
