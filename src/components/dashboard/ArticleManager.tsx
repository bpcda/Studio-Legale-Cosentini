import { notifyPublication } from "@/hooks/usePublicPage";
import { publicationId } from "@/lib/publication";
import { useCallback, useEffect, useState } from "react";
import {
  databases, isConfigured, Query, Permission, Role,
  DB_ID, COLLECTIONS, normalizeDocs, cleanPayload,
} from "@/lib/appwrite";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import RichTextEditor from "@/components/RichTextEditor";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { FileText, Plus, Trash2, X, RefreshCw, Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Article {
  id: string;
  title: string;
  excerpt: string;
  content: string | null;
  external_url: string | null;
  tags: string[];
  author_name: string | null;
  author_team_member_id: string | null;
  date: string;
  created_at: string;
}

interface TeamMember {
  id: string;
  full_name: string;
}

// Public-read + admin write permissions for new docs
const publicReadAdminWrite = [
  Permission.read(Role.any()),
  Permission.update(Role.label("admin")),
  Permission.delete(Role.label("admin")),
];

const ArticleManager = () => {
  const { toast } = useToast();
  const [articles, setArticles] = useState<Article[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [articleDate, setArticleDate] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [authorType, setAuthorType] = useState<string>("external");
  const [externalAuthorName, setExternalAuthorName] = useState("");
  const [isExternal, setIsExternal] = useState(false);

  const fetchArticles = useCallback(async () => {
    if (!isConfigured) return;
    setLoading(true);
    try {
      const res = await databases.listDocuments(DB_ID, COLLECTIONS.articles, [
        Query.orderDesc("date"),
        Query.limit(200),
      ]);
      setArticles(normalizeDocs<Article>(res.documents));
    } catch (err) {
      console.error("fetchArticles error:", err);
    }
    setLoading(false);
  }, []);

  const fetchTeamMembers = useCallback(async () => {
    if (!isConfigured) return;
    try {
      const res = await databases.listDocuments(DB_ID, COLLECTIONS.team_members, [
        Query.orderAsc("display_order"),
        Query.limit(100),
      ]);
      setTeamMembers(normalizeDocs<TeamMember>(res.documents));
    } catch (err) {
      console.error("fetchTeamMembers error:", err);
    }
  }, []);

  useEffect(() => {
    fetchArticles();
    fetchTeamMembers();
  }, [fetchArticles, fetchTeamMembers]);

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagInput("");
  };

  const removeTag = (tag: string) => setTags(tags.filter((x) => x !== tag));

  const resetForm = () => {
    setTitle(""); setExcerpt(""); setContent(""); setExternalUrl(""); setArticleDate("");
    setTags([]); setTagInput(""); setAuthorType("external"); setExternalAuthorName("");
    setIsExternal(false); setShowForm(false); setEditingId(null);
  };

  const startEdit = (a: Article) => {
    setEditingId(a.id);
    setTitle(a.title);
    setExcerpt(a.excerpt || "");
    setContent(a.content || "");
    setExternalUrl(a.external_url || "");
    setArticleDate(a.date?.slice(0, 10) || "");
    setTags(a.tags || []);
    setIsExternal(!!a.external_url);
    if (a.author_team_member_id) setAuthorType(a.author_team_member_id);
    else { setAuthorType("external"); setExternalAuthorName(a.author_name || ""); }
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!isConfigured || !title.trim()) {
      toast({ title: "Compila almeno il titolo", variant: "destructive" });
      return;
    }
    if (isExternal && !/^https?:\/\//i.test(externalUrl.trim())) {
      toast({ title: "Inserisci l'URL dell'articolo esterno", variant: "destructive" });
      return;
    }
    if (!isExternal && !content.trim()) {
      toast({ title: "Inserisci il contenuto dell'articolo", variant: "destructive" });
      return;
    }

    const text = new DOMParser().parseFromString(content, "text/html").body.textContent?.trim();
    if (!isExternal && (!text || /lorem\s+ipsum/i.test([title, text, excerpt].join(" ")))) {
      toast({ title: "Verifica il testo vuoto o provvisorio", variant: "destructive" });
      return;
    }
    setSaving(true);

    const isTeamMember = authorType !== "external";
    const teamMemberName = isTeamMember
      ? teamMembers.find((m) => m.id === authorType)?.full_name || null
      : null;

    const payload = cleanPayload({
      title: title.trim(),
      excerpt: excerpt.trim() || null,
      content: isExternal ? null : content.trim(),
      external_url: isExternal ? externalUrl.trim() : null,
      tags,
      date: articleDate || new Date().toISOString().split("T")[0],
      author_name: isTeamMember ? teamMemberName : (externalAuthorName.trim() || "Autore esterno"),
      author_team_member_id: isTeamMember ? authorType : null,
    });

    try {
      if (editingId) {
        await databases.updateDocument(DB_ID, COLLECTIONS.articles, editingId, payload);
        toast({ title: "Articolo aggiornato" });
      } else {
        await databases.createDocument(DB_ID, COLLECTIONS.articles, publicationId(title), payload, publicReadAdminWrite);
        toast({ title: "Articolo pubblicato" });
      }
      notifyPublication(COLLECTIONS.articles);
      resetForm();
      fetchArticles();
    } catch (err: unknown) {
      toast({ title: "Errore", description: err instanceof Error ? err.message : "Errore salvataggio", variant: "destructive" });
    }
    setSaving(false);
  };

  const deleteArticle = async (id: string) => {
    if (!isConfigured) return;
    try {
      await databases.deleteDocument(DB_ID, COLLECTIONS.articles, id);
      notifyPublication(COLLECTIONS.articles);
      setArticles((prev) => prev.filter((a) => a.id !== id));
      toast({ title: "Articolo eliminato" });
    } catch (err: unknown) {
      toast({ title: "Errore", description: err instanceof Error ? err.message : undefined, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4">
      <div className="manager-bar flex items-center justify-between">
        <h2 className="text-sm font-medium text-foreground">Elenco articoli</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" aria-label="Aggiorna elenco" onClick={fetchArticles} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
          {editingId ? (
            <Button variant="outline" size="sm" onClick={resetForm}>Annulla modifica</Button>
          ) : (
            <Button size="sm" onClick={() => setShowForm(!showForm)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              {showForm ? "Annulla" : "Nuovo articolo"}
            </Button>
          )}
        </div>
      </div>

      {showForm && (
        <div className="rounded-lg border border-border bg-card p-4 space-y-4">
          <Input placeholder="Titolo dell'articolo" value={title} onChange={(e) => setTitle(e.target.value)} />

          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-foreground">Tipo:</label>
            <Button variant={!isExternal ? "default" : "outline"} size="sm" onClick={() => setIsExternal(false)}>Interno</Button>
            <Button variant={isExternal ? "default" : "outline"} size="sm" onClick={() => setIsExternal(true)}>Esterno</Button>
          </div>

          {isExternal ? (
            <Input placeholder="URL articolo esterno (es. https://...)" value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} />
          ) : (
            <RichTextEditor content={content} onChange={setContent} placeholder="Contenuto completo dell'articolo..." />
          )}

          <Textarea placeholder="Estratto / anteprima (opzionale, mostrato nella card)" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} />

          <Input type="date" value={articleDate} onChange={(e) => setArticleDate(e.target.value)} />

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Autore</label>
            <Select value={authorType} onValueChange={(v) => { setAuthorType(v); setExternalAuthorName(""); }}>
              <SelectTrigger>
                <SelectValue placeholder="Seleziona autore" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="external">Autore esterno</SelectItem>
                {teamMembers.map((m) => (
                  <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {authorType === "external" && (
              <Input placeholder="Nome autore esterno (opzionale)" value={externalAuthorName} onChange={(e) => setExternalAuthorName(e.target.value)} />
            )}
          </div>

          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                placeholder="Aggiungi tag"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                className="flex-1"
              />
              <Button variant="outline" size="sm" onClick={addTag} type="button">Aggiungi</Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="gap-1 pr-1">
                    {tag}
                    <button onClick={() => removeTag(tag)} className="hover:text-destructive"><X className="h-3 w-3" /></button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={resetForm}>Annulla</Button>
            <Button size="sm" onClick={handleSubmit} disabled={saving}>
              {saving ? "Salvataggio..." : editingId ? "Aggiorna" : "Pubblica"}
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">
          <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
          Nessun articolo pubblicato
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Titolo</TableHead>
                <TableHead className="hidden sm:table-cell">Tipo</TableHead>
                <TableHead className="hidden md:table-cell">Data</TableHead>
                <TableHead className="text-right w-24">Azioni</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {articles.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <div className="space-y-0.5">
                      <span className="font-medium text-sm">{a.title}</span>
                      <p className="text-xs text-muted-foreground line-clamp-1">{a.excerpt || a.content}</p>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge variant={a.external_url ? "outline" : "secondary"} className="text-xs">
                      {a.external_url ? "Esterno" : "Interno"}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                    {new Date(a.date).toLocaleDateString("it-IT", { day: "2-digit", month: "short", year: "numeric" })}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" aria-label={`Modifica ${a.title}`} onClick={() => startEdit(a)} className="text-muted-foreground hover:text-foreground">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" aria-label={`Elimina ${a.title}`} onClick={() => deleteArticle(a.id)} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default ArticleManager;
