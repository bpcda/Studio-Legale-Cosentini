import { ExecutionMethod } from "appwrite";
import AssessmentStats from "@/components/dashboard/AssessmentStats";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { databases, functions, isConfigured, Query, DB_ID, COLLECTIONS, FUNCTIONS, normalizeDocs } from "@/lib/appwrite";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LogOut, RefreshCw, Calendar, Search, Menu, X, FileText, MessageSquare, Users, BookOpen, ChevronRight, Video, MapPin, ArrowUpRight, ChartColumn, Clock3, CircleCheck, Inbox, SlidersHorizontal, FolderOpen } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import monogram from "@/assets/sc.svg";
import "./dashboard.css";
import SentenceManager from "@/components/dashboard/SentenceManager";
import ArchiveManager from "@/components/dashboard/ArchiveManager";
import TeamManager from "@/components/dashboard/TeamManager";
import ArticleManager from "@/components/dashboard/ArticleManager";
import SEO from "@/components/SEO";

interface ConsultationRequest {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  service_type: string;
  message: string;
  consultation_mode: string;
  status: string;
  created_at: string;
}

const serviceLabels: Record<string, string> = {
  generico: "Generica",
  civile: "Diritto Civile",
  amministrativo: "Diritto Amministrativo",
  patrimoniale: "Patrimoniale & Wealth",
  trust: "Trust",
  "231": "Responsabilità 231/01",
  "recupero-crediti": "Recupero Crediti",
  custodia: "Custodia Giudiziaria",
};

const modeLabels: Record<string, string> = {
  webcall: "Videochiamata",
  persona: "In Presenza",
};

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "In attesa", variant: "secondary" },
  accepted: { label: "Accettata", variant: "default" },
  completed: { label: "Completata", variant: "outline" },
  rejected: { label: "Rifiutata", variant: "destructive" },
};

const sections = [
  { id: "consulenze", title: "Consulenze", icon: MessageSquare, group: "Studio" },
  { id: "assessment", title: "Statistiche 231", icon: ChartColumn },
  { id: "team", title: "Team", icon: Users },
  { id: "articoli", title: "Articoli", icon: BookOpen, group: "Contenuti" },
  { id: "sentenze", title: "Sentenze", icon: FileText },
  { id: "archive", title: "Attestati e pubblicazioni", icon: FolderOpen },
];

const Dashboard = () => {
  const [section, setSection] = useState("consulenze");
  const [expanded, setExpanded] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const [search, setSearch] = useState("");
  const [issue, setIssue] = useState("");
  const [totalAvailable, setTotalAvailable] = useState(0);
  const [lastRefresh, setLastRefresh] = useState<Date>();
  const { user, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<ConsultationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [viewingRequest, setViewingRequest] = useState<ConsultationRequest | null>(null);

  useEffect(() => {
    if (!authLoading && !user) navigate("/login");
  }, [user, authLoading, navigate]);

  const fetchRequests = async () => {
    if (!isConfigured) return;
    setIssue("");
    setLoading(true);
    try {
      const res = await databases.listDocuments(DB_ID, COLLECTIONS.consultation_requests, [
        Query.orderDesc("$createdAt"),
        Query.limit(200),
      ]);
      setTotalAvailable(res.total);
      setLastRefresh(new Date());
      setRequests(normalizeDocs<ConsultationRequest>(res.documents));
    } catch {
      setIssue("Impossibile aggiornare le richieste. Riprova con Aggiorna.");
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user) fetchRequests();
  }, [user]);

  const updateStatus = async (id: string, newStatus: string) => {
    if (!isConfigured) return;
    setIssue("");
    setUpdatingId(id);
    try {
      await databases.updateDocument(DB_ID, COLLECTIONS.consultation_requests, id, { status: newStatus });
      setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r)));

      const request = requests.find((r) => r.id === id);
      if (request && ["accepted", "rejected", "completed"].includes(newStatus)) {
        functions
          .createExecution(
            FUNCTIONS.send_status_email,
            JSON.stringify({
              full_name: request.full_name,
              email: request.email,
              service_type: request.service_type,
              new_status: newStatus,
            }),
            true,
            "/",
            ExecutionMethod.POST
          )
          .catch((err) => console.error("Status email error:", err));
      }
    } catch {
      setIssue("Stato non aggiornato. Riprova tra poco.");
    }
    setUpdatingId(null);
  };

  const query = search.trim().toLocaleLowerCase("it");
  const filtered = requests.filter(r => (filterStatus === "all" || r.status === filterStatus)
    && (!query || [r.full_name, r.email, r.phone, serviceLabels[r.service_type] ?? r.service_type]
      .some(value => value?.toLocaleLowerCase("it").includes(query))));

  const counts = {
    total: requests.length,
    pending: requests.filter((r) => r.status === "pending").length,
    accepted: requests.filter((r) => r.status === "accepted").length,
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="desk">
      <SEO
        title="Dashboard"
        description="Area riservata di amministrazione dello Studio Legale Cosentini: gestione richieste di consulenza, articoli, sentenze e team."
        path="/dashboard"
        noindex
      />
      <Tabs value={section} orientation="vertical" className="desk-layout"
        onValueChange={value => {
          setSection(value);
          if (expanded) menu.current?.focus();
          setExpanded(false);
          window.scrollTo(0, 0);
        }}>
        <aside className="desk-sidebar" data-expanded={expanded} onKeyDown={e => {
          if (e.key === "Escape") { setExpanded(false); menu.current?.focus(); }
        }}>
          <div className="desk-brand">
            <img src={monogram} alt="" width="62" height="37" />
            <span>Studio Legale<strong>Cosentini</strong></span>
            <button type="button" ref={menu} aria-expanded={expanded} aria-controls="desk-menu"
              aria-label={expanded ? "Chiudi menu" : "Apri menu"} onClick={() => setExpanded(!expanded)}>
              {expanded ? <X /> : <Menu />}
            </button>
          </div>
          <div className="desk-menu" id="desk-menu">
            <TabsList aria-label="Sezioni della dashboard" className="desk-nav">
              {sections.map(({id,title,icon:Icon,group}) =>
                <div role="presentation" key={id}>
                  {group && <div aria-hidden className="desk-group">{group}</div>}
                  <TabsTrigger value={id} onClick={() => {
                    if (expanded) { setExpanded(false); menu.current?.focus(); }
                  }}>
                    <Icon aria-hidden />{title}
                    {id === "consulenze" && counts.pending > 0 && <span aria-hidden>{counts.pending}</span>}
                  </TabsTrigger>
                </div>)}
            </TabsList>
            <div className="desk-gulf" aria-hidden />
            <div className="desk-user">
              <div><strong>{user.name || "Account"}</strong><span>{user.email}</span></div>
              <button onClick={() => signOut()} title="Esci" aria-label="Esci"><LogOut size={18}/></button>
            </div>
          </div>
        </aside>

        <main className="desk-main">
          <div className="desk-top">
            <span><Calendar size={16}/> {new Date().toLocaleDateString("it-IT", {weekday:"long", day:"numeric",month:"long",year:"numeric"})}</span>
            <a href="/" target="_blank" rel="noopener noreferrer">Visita il sito <ArrowUpRight size={17} /></a>
          </div>
          <div className="desk-heading">
            <h1>{sections.find(s => s.id === section)?.title}</h1>
            {section === "consulenze" &&
              <Button className="desk-refresh" variant="outline" onClick={fetchRequests} disabled={loading || !!updatingId}>
                <RefreshCw className={loading ? "animate-spin" : ""} /> Aggiorna
              </Button>}
          </div>
          <TabsContent value="consulenze">
            <div className="desk-summary">
              {[
                { label: "Richieste totali", value: counts.total, id:"all", icon:Inbox },
                { label: "In attesa", value: counts.pending, id:"pending", icon:Clock3 },
                { label: "Accettate", value: counts.accepted, id:"accepted", icon:CircleCheck },
              ].map(({label,value,id,icon:Icon}) =>
                <button key={id} data-state-key={id} onClick={() => {setFilterStatus(id); setSearch("");}}
                  aria-pressed={filterStatus === id && !query}>
                  <i><Icon aria-hidden /></i><span>{label}<strong>{lastRefresh ? value : "—"}</strong></span>
                </button>)}
            </div>
            {totalAvailable > requests.length && <p className="mt-3 text-sm">Conteggi e filtri sulle ultime {requests.length} richieste di {totalAvailable}.</p>}
            {issue && <p className="mt-4 text-destructive" role="alert">{issue}</p>}
            <section className="desk-register" aria-label="Elenco richieste">
              <div className="desk-tools">
                <h2>Richieste</h2>
                <label className="desk-search">
                  <Search aria-hidden size={17} />
                  <input aria-label="Cerca per nome, recapito o servizio" placeholder="Cerca richieste…" type="search"
                    value={search} onChange={e => setSearch(e.target.value)} />
                </label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger aria-label="Filtra per stato" className="desk-filter">
                    <SlidersHorizontal aria-hidden size={15}/><SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tutti gli stati</SelectItem>
                    <SelectItem value="pending">In attesa</SelectItem>
                    <SelectItem value="accepted">Accettate</SelectItem>
                    <SelectItem value="completed">Completate</SelectItem>
                    <SelectItem value="rejected">Rifiutate</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {loading ? (
                <div className="flex justify-center py-12" role="status">
                  <RefreshCw className="animate-spin" /><span className="sr-only">Caricamento richieste</span>
                </div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground" role="status">
                  <Inbox className="mx-auto mb-3" />
                  <p>{issue && !lastRefresh ? "Richieste non disponibili" : "Nessuna richiesta trovata"}</p>
                  {(query || filterStatus !== "all") && <button className="underline min-h-11" onClick={() => {setSearch("");setFilterStatus("all");}}>Azzera filtri</button>}
                </div>
              ) : (
                <Table className="desk-requests">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Richiedente</TableHead>
                      <TableHead>Servizio</TableHead>
                      <TableHead>Modalità</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Stato</TableHead>
                      <TableHead><span className="sr-only">Dettagli</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map(req => (
                      <TableRow key={req.id}>
                        <TableCell>
                          <div className="desk-person">
                            <span aria-hidden>{req.full_name.trim().split(/\s+/).slice(0,2).map(n => n[0]).join("").toUpperCase()}</span>
                            <div><strong>{req.full_name}</strong><small>{req.email}</small><small>{req.phone}</small></div>
                          </div>
                        </TableCell>
                        <TableCell>{serviceLabels[req.service_type] ?? req.service_type}</TableCell>
                        <TableCell><span className="desk-mode">
                          {req.consultation_mode === "webcall" ? <Video/> : <MapPin/>}
                          {modeLabels[req.consultation_mode] ?? req.consultation_mode}
                        </span></TableCell>
                        <TableCell>{new Date(req.created_at).toLocaleDateString("it-IT",{day:"2-digit",month:"short",year:"numeric"})}</TableCell>
                        <TableCell>
                          <Select value={req.status} onValueChange={value => updateStatus(req.id, value)}
                            disabled={!!updatingId}>
                            <SelectTrigger className="desk-state" data-state-key={req.status}
                              aria-label={"Stato di " + req.full_name + ", " + (statusConfig[req.status]?.label ?? req.status)}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries(statusConfig).map(([key,{label}]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <button className="desk-open" onClick={() => setViewingRequest(req)}
                            title="Visualizza messaggio" aria-label={"Dettagli richiesta di " + req.full_name}>
                            <ChevronRight size={19}/>
                          </button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {lastRefresh && !loading && <footer><span role="status">{filtered.length} di {requests.length} richieste</span>
                <span>Aggiornato alle {lastRefresh.toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"})}</span>
              </footer>}
            </section>

            <Dialog open={!!viewingRequest} onOpenChange={() => setViewingRequest(null)}>
              <DialogContent className="desk-detail" aria-describedby={undefined}>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Dettagli richiesta
                  </DialogTitle>
                </DialogHeader>
                {viewingRequest && (
                  <div className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-muted-foreground text-xs">Nome</p>
                        <p className="font-medium">{viewingRequest.full_name}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">Email</p>
                        <p className="font-medium">{viewingRequest.email}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">Telefono</p>
                        <p className="font-medium">{viewingRequest.phone}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">Servizio</p>
                        <p className="font-medium">{serviceLabels[viewingRequest.service_type] ?? viewingRequest.service_type}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">Modalità</p>
                        <p className="font-medium">{modeLabels[viewingRequest.consultation_mode] ?? viewingRequest.consultation_mode}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">Stato</p>
                        <Badge variant={statusConfig[viewingRequest.status]?.variant ?? "secondary"}>
                          {statusConfig[viewingRequest.status]?.label ?? viewingRequest.status}
                        </Badge>
                      </div>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs mb-1">Messaggio</p>
                      <div className="bg-muted/50 rounded-lg p-4 text-sm whitespace-pre-wrap max-h-64 overflow-y-auto">
                        {viewingRequest.message}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Ricevuta il {new Date(viewingRequest.created_at).toLocaleDateString("it-IT", {
                        day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
                      })}
                    </p>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </TabsContent>

          <TabsContent value="sentenze">
            <SentenceManager />
          </TabsContent>

          <TabsContent value="articoli">
            <ArticleManager />
          </TabsContent>

          <TabsContent value="team">
            <TeamManager />
          </TabsContent>
          <TabsContent value="archive"><ArchiveManager /></TabsContent>
          <TabsContent value="assessment"><AssessmentStats /></TabsContent>
        </main>
      </Tabs>
    </div>
  );
};

export default Dashboard;
