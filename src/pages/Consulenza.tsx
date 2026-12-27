import { officeLocation, officeVisits } from "@/lib/office";
import type { ConsultationDraft } from "@/components/SiteLayout";
import { Link, useOutletContext } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { ExecutionMethod } from "appwrite";
import SEO from "@/components/SEO";
import { Send, Video, MapPin, Phone, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { recordRequest } from "@/lib/consent";
import {
  account,
  databases,
  functions,
  isConfigured,
  Permission,
  Role,
  DB_ID,
  COLLECTIONS,
  FUNCTIONS,
} from "@/lib/appwrite";

const serviceTypes = [
  { value: "generico", label: "Consulenza Generica" },
  { value: "civile", label: "Diritto Civile" },
  { value: "amministrativo", label: "Diritto Amministrativo" },
  { value: "patrimoniale", label: "Patrimoniale & Wealth Management" },
  { value: "trust", label: "Trust" },
  { value: "231", label: "Modello 231 e Organismo di Vigilanza" },
  { value: "recupero-crediti", label: "Recupero Crediti" },
  { value: "custodia", label: "Custodia e Amministrazione Giudiziaria" },
];

const messageGuide = "Descriva brevemente la questione e il tipo di assistenza che cerca.";

const Consulenza = ({ contacts = false }: { contacts?: boolean }) => {
  const draft = useOutletContext<ConsultationDraft>();
  const [summary, setSummary] = useState(() => contacts ? "" : draft.current);
  const [include, setInclude] = useState(false);
  useEffect(() => { draft.current = ""; }, [draft]);
  const [feedback, setFeedback] = useState("");
  const fromAssessment = useRef(Boolean(summary));
  const retry = useRef<{ body: string; id: string }>();
  const sending = useRef(false);
  const lastSent = useRef(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceType, setServiceType] = useState(summary ? "231" : "");
  const [message, setMessage] = useState(summary ? "Vorrei un confronto sul Modello 231 della mia impresa." : "");
  const [consultationMode, setConsultationMode] = useState<string>("webcall");

  const validPhone = /^\+?[0-9 ()-]+$/.test(phone.trim()) && /^\d{6,15}$/.test(phone.replace(/\D/g, ""));
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isValid = fullName.trim().length >= 2 && validEmail && validPhone
    && !!serviceType && message.trim().length >= 10;

  /**
   * Make sure we have *some* Appwrite session before writing the doc / invoking the function.
   * If the visitor isn't logged in, create a short-lived anonymous session (idempotent: if one
   * already exists, account.get() succeeds and we skip).
   */
  const ensureSession = async () => {
    try {
      await account.get();
    } catch {
      await account.createAnonymousSession();
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isValid || sending.current || isSubmitting) return;
    if (new FormData(e.currentTarget).get("website") || Date.now() - lastSent.current < 60000) {
      setFeedback("Invio sospeso. Attenda un minuto prima di riprovare.");
      return;
    }
    setFeedback("");

    sending.current = true;
    setIsSubmitting(true);

    const payload = {
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      service_type: serviceType,
      message: message.trim() + (include && summary && serviceType === "231" ? "\n\n" + summary : ""),
      consultation_mode: consultationMode,
      status: "pending",
    };

    try {
      if (!isConfigured) throw new Error("Modulo non configurato");
      await ensureSession();

      // A lost response must not create another request on an identical retry.
      const body = JSON.stringify(payload);
      if (retry.current?.body !== body) retry.current = { body, id: crypto.randomUUID() };
      const saved = await databases.createDocument(
        DB_ID,
        COLLECTIONS.consultation_requests,
        retry.current.id,
        payload,
        [
          Permission.read(Role.label("admin")),
          Permission.update(Role.label("admin")),
          Permission.delete(Role.label("admin")),
        ]
      );

      retry.current = undefined;
      // Fire-and-forget email notification
      functions
        .createExecution(
          FUNCTIONS.send_consultation_email,
          JSON.stringify(payload),
          true, // async
          "/",
          ExecutionMethod.POST
        )
        .catch(() => console.warn("Notifica email non disponibile"));

      lastSent.current = Date.now();
      setFeedback("Richiesta inviata. Lo Studio la contatterà per concordare data e orario. L’appuntamento non è ancora confermato.");
      try {
        if (!fromAssessment.current) recordRequest(saved.$id);
      } catch { /* Optional measurement must never change the outcome of a saved request. */ }
      setInclude(false);
      setSummary("");
      setFullName("");
      setEmail("");
      setPhone("");
      setServiceType("");
      setMessage("");
      setConsultationMode("webcall");
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === 409) {
        setFeedback("La richiesta potrebbe essere già registrata. Per conferma chiami lo 081 7511775.");
        return;
      }
      setFeedback("Richiesta non inviata. Riprovi oppure chiami lo 081 7511775.");
    } finally {
      sending.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-body consultation" data-assessment-draft={fromAssessment.current || undefined}>
      {contacts ? (
        <SEO title="Contatti e sede di Napoli" path="/contatti"
          description="Via Nuova del Campo 14, Napoli. Telefono 081 7511775, email avvocato@cosentini.it. Lo Studio riceve solo su appuntamento." />
      ) : (
        <SEO title="Richiedi una consulenza" path="/consulenza"
          description="Richiedi una consulenza legale allo Studio Legale Cosentini. In sede a Napoli solo su appuntamento o in videoconferenza." />
      )}

      <div className="max-w-5xl mx-auto px-6 py-12 md:py-20">
        <div className="grid md:grid-cols-5 gap-12 md:gap-16">
          {/* Left — Info */}
          <div className="md:col-span-2">
            {contacts ? (
              <>
                <p className="rubric">Napoli</p>
                <h1>Contatti</h1>
                <h2 className="mt-8 text-3xl">Sede dello Studio</h2>
                <address className="not-italic mt-3">{officeLocation}</address>
                <p>{officeVisits}</p>
                <a className="text-link my-4" href="https://www.google.com/maps/search/?api=1&query=Via+Nuova+del+Campo+14+Napoli" rel="noreferrer">
                  Indicazioni su Google Maps
                </a>
              </>
            ) : (
              <>
                <h1
                  className="font-serif text-3xl md:text-4xl font-semibold text-foreground leading-[1.1] mb-4"
                  style={{ textWrap: "balance" }}
                >
                  Richiedi una consulenza
                </h1>
                <p className="text-muted-foreground leading-relaxed mb-8">
                  Compili il modulo con le sue informazioni e la natura della sua richiesta.
                  Lo Studio la contatterà per concordare data, orario e modalità della consulenza.
                </p>

                <div className="space-y-6">
                  <h2 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
                    Modalità disponibili
                  </h2>

                  <div className="space-y-4">
                    <div className="flex items-start gap-4 p-4 rounded-lg bg-card border border-border">
                      <div className="p-2 rounded-md bg-accent/10 text-accent mt-0.5">
                        <Video size={20} />
                      </div>
                      <div>
                        <p className="font-medium text-foreground text-sm">Videochiamata</p>
                        <p className="text-muted-foreground text-sm leading-relaxed mt-1">
                          Consulenza da remoto via piattaforma da concordare con lo Studio.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4 p-4 rounded-lg bg-card border border-border">
                      <div className="p-2 rounded-md bg-accent/10 text-accent mt-0.5">
                        <MapPin size={20} />
                      </div>
                      <div>
                        <p className="font-medium text-foreground text-sm">Di persona</p>
                        <p className="text-muted-foreground text-sm leading-relaxed mt-1">
                          {officeLocation}. {officeVisits}
                        </p>
                      </div>
                    </div>
                  </div>

                </div>
              </>
            )}
            <div className="pt-4 border-t border-border space-y-3">
              <a href="tel:+390817511775" className="flex items-center gap-3 text-sm text-muted-foreground hover:text-foreground transition-colors">
                <Phone size={14} />
                Napoli: 081 751 1775
              </a>
              <a href="mailto:avvocato@cosentini.it" className="flex items-center gap-3 text-sm text-muted-foreground hover:text-foreground transition-colors">
                <Mail size={14} />
                avvocato@cosentini.it
              </a>
            </div>
          </div>

          {/* Right — Form */}
          <div className="md:col-span-3">
            <form method="post" onSubmit={handleSubmit} className="space-y-6">
              {contacts && <h2 className="text-3xl">Scriva allo Studio</h2>}
              <input className="hidden" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <noscript>Per inviare il modulo attivi JavaScript oppure usi i recapiti dello Studio.</noscript>
              <div className="space-y-2">
                <Label htmlFor="fullName">Nome completo *</Label>
                <Input
                  id="fullName" name="fullName" autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Mario Rossi"
                  required
                  minLength={2} maxLength={100}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email" name="email" autoComplete="email"
                    type="email" spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="mario.rossi@email.it"
                    required
                    maxLength={255} aria-invalid={!!email && !validEmail}
                  />
                  {email && !validEmail && <p className="text-sm">Verifichi l’indirizzo email.</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Telefono *</Label>
                  <Input
                    id="phone" name="phone" autoComplete="tel"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+39 333 1234567"
                    required
                    maxLength={20} aria-invalid={!!phone && !validPhone}
                  />
                  {phone && !validPhone && <p className="text-sm">Inserisca da 6 a 15 cifre.</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="serviceType">Tipo di servizio *</Label>
                <Select value={serviceType} onValueChange={value => { setServiceType(value); setInclude(false); }} required>
                  <SelectTrigger id="serviceType" aria-label="Tipo di servizio">
                    <SelectValue placeholder="Seleziona il tipo di consulenza" />
                  </SelectTrigger>
                  <SelectContent>
                    {serviceTypes.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Messaggio *</Label>
                <Textarea
                  id="message" name="message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={messageGuide}
                  aria-describedby="message-help"
                  minLength={10}
                  rows={5}
                  required
                  maxLength={2000}
                  className="resize-y"
                />
                <p id="message-help" className="text-sm">Almeno 10 caratteri. Eviti dati sensibili o riservati.</p>
              </div>

              {summary && serviceType === "231" && (
                <div className="summary231 space-y-3 text-sm">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" className="shrink-0" checked={include} disabled={isSubmitting}
                      onChange={event => setInclude(event.target.checked)} />
                    Includi le risposte nel messaggio (facoltativo)
                  </label>
                  <details>
                    <summary className="cursor-pointer underline">Leggi il riepilogo</summary>
                    <p className="whitespace-pre-line mt-3">{summary}</p>
                  </details>
                  <p aria-live="polite">{include
                    ? "Con l’invio, lo Studio riceverà il riepilogo anche via email e lo conserverà insieme alla richiesta."
                    : "Il riepilogo resterà escluso dalla richiesta."}</p>
                </div>
              )}

              <div className="space-y-3">
                <Label id="mode-label">Modalità di consulenza preferita *</Label>
                <RadioGroup aria-labelledby="mode-label" value={consultationMode} onValueChange={setConsultationMode} className="grid sm:grid-cols-2 gap-3">
                  <label
                    htmlFor="mode-webcall"
                    className={`flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-all duration-200 ${
                      consultationMode === "webcall"
                        ? "border-accent bg-accent/5 shadow-sm"
                        : "border-border bg-card hover:border-muted-foreground/30"
                    }`}
                  >
                    <RadioGroupItem value="webcall" id="mode-webcall" />
                    <div>
                      <p className="font-medium text-sm text-foreground">Videochiamata</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Da remoto, modalità da concordare</p>
                    </div>
                  </label>
                  <label
                    htmlFor="mode-persona"
                    className={`flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-all duration-200 ${
                      consultationMode === "persona"
                        ? "border-accent bg-accent/5 shadow-sm"
                        : "border-border bg-card hover:border-muted-foreground/30"
                    }`}
                  >
                    <RadioGroupItem value="persona" id="mode-persona" />
                    <div>
                      <p className="font-medium text-sm text-foreground">Di persona</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Presso lo Studio, su disponibilità</p>
                    </div>
                  </label>
                </RadioGroup>
              </div>

              <p className="text-xs text-muted-foreground">
                L’invio non prenota un appuntamento. Lo Studio utilizza i dati per rispondere alla richiesta.{" "}
                <Link to="/privacy-policy" className="underline" target="_blank" rel="noopener noreferrer">Informativa privacy (nuova scheda)</Link>.
              </p>

              <p role="status" aria-live="polite" className="empty:hidden">{feedback}</p>
              <Button
                type="submit"
                size="lg"
                className="w-full gap-2 active:scale-[0.97] transition-transform"
                disabled={!isValid || isSubmitting}
              >
                {isSubmitting ? (
                  "Invio in corso…"
                ) : (
                  <>
                    <Send size={16} />
                    Invia richiesta
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Consulenza;
