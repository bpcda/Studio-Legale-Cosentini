import { authorAnchor } from "@/lib/editorial";
import { Phone, Mail, ArrowUpRight } from "lucide-react";
import SEO from "@/components/SEO";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useState } from "react";
import { usePublicPage } from "@/hooks/usePublicPage";

import studio from "@/assets/sergio-studio.webp";
import toga from "@/assets/sergio-toga.webp";
import profilo from "@/assets/sergio-profilo.webp";
import ritratto from "@/assets/sergio-ritratto.webp";

const portraits = [
  { src: studio, alt: "Sergio Cosentini in toga in biblioteca" },
  { src: ritratto, alt: "Sergio Cosentini in abito blu" },
  { src: toga, alt: "Sergio Cosentini in toga di tre quarti" },
  { src: profilo, alt: "Primo piano di Sergio Cosentini" },
];

function Portraits() {
  const [current, select] = useState(0);
  return (
    <div className="mx-auto">
      <img {...portraits[current]} className="h-[min(35vh,320px)] w-full object-contain" />
      <div className="flex justify-center gap-3 my-3">
        {portraits.map(({ src, alt }, index) => (
          <button type="button" key={src} aria-label={alt} aria-pressed={current === index}
            className="aria-pressed:ring-2 ring-offset-2 ring-primary" onClick={() => select(index)}>
            <img src={src} alt="" width="44" height="52" className="h-[52px] object-cover object-top" />
          </button>
        ))}
      </div>
    </div>
  );
}

interface TeamMember {
  id: string;
  full_name: string;
  role_title: string;
  short_description: string;
  long_description: string;
  email: string;
  phone: string;
  photo_url: string;
  display_order: number;
}

const LoStudio = () => {
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const { data = [], isLoading, isError } = usePublicPage<TeamMember[]>();

  const members = data.map(member => authorAnchor(member.full_name)
    ? { ...member, photo_url: studio }
    : member);

  return (
    <div className="about page-body measure">
      <SEO
        title="Lo Studio"
        description="Scopri lo Studio Legale Cosentini: chi siamo, le nostre competenze e il nostro team di avvocati a Napoli."
        path="/lo-studio"
        people={members.map(m => ({ name: m.full_name, jobTitle: m.role_title || undefined, image: m.photo_url || undefined }))}
      />
      <section className="about-intro">
        <div>
          <p className="rubric">Napoli</p>
          <h1>Lo Studio</h1>
          <p lang="la" className="motto">Rem tene, verba sequentur</p>
        </div>
        <div>
          <h2>Esperienza e competenza al servizio dei vostri diritti</h2>
          <p>Lo Studio Legale Cosentini offre ai propri clienti la garanzia che le attività
            di assistenza e consulenza derivano dalla diretta esperienza dei suoi componenti.
            Con sede a Napoli, lo studio opera su tutto il territorio nazionale
            con un approccio rigoroso e orientato ai risultati.</p>
          <Link className="text-link" to="/consulenza">Richiedi una consulenza <ArrowUpRight aria-hidden /></Link>
        </div>
      </section>

      {isLoading && <p role="status">Caricamento dei professionisti…</p>}
      {isError && !members.length && <p role="alert">Profili non disponibili. Riprova tra poco.</p>}
      {members.length > 0 && (
        <section className="professionals">
          <h2>I professionisti dello studio</h2>
          {members.map(member => (
            <article key={member.id} id={authorAnchor(member.full_name)} className="person">
              {member.photo_url ? (
                <img src={member.photo_url} className="object-top" alt="" width="280" height="280" />
              ) : (
                <span className="initials" aria-hidden>{member.full_name.split(" ").map(n => n[0]).join("")}</span>
              )}
              <div>
                <h3>{member.full_name}</h3>
                {member.role_title && <span className="role">{member.role_title}</span>}
                <span className="bio">{member.short_description}</span>
                <button type="button" className="text-link" aria-haspopup="dialog"
                  aria-label={`Scopri di più su ${member.full_name}`} onClick={() => setSelectedMember(member)}>
                  Scopri di più <ArrowUpRight aria-hidden />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Member detail dialog */}
      <Dialog open={!!selectedMember} onOpenChange={() => setSelectedMember(null)}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          {selectedMember && (
            <>
              <DialogHeader>
                {authorAnchor(selectedMember.full_name) ? <Portraits /> : selectedMember.photo_url && (
                  <div className="w-24 h-24 rounded-full overflow-hidden mx-auto mb-4 border-2 border-border">
                    <img
                      src={selectedMember.photo_url}
                      alt={selectedMember.full_name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <DialogTitle className="text-center text-xl font-serif">
                  {selectedMember.full_name}
                </DialogTitle>
                {selectedMember.role_title && (
                  <p className="text-accent text-sm font-medium text-center">{selectedMember.role_title}</p>
                )}
              </DialogHeader>

              <div className="mt-4 space-y-4">
                <p className="text-muted-foreground text-sm leading-relaxed whitespace-pre-line">
                  {selectedMember.long_description || selectedMember.short_description}
                </p>

                {(selectedMember.email || selectedMember.phone) && (
                  <div className="pt-4 border-t border-border space-y-2">
                    {selectedMember.email && (
                      <a href={`mailto:${selectedMember.email}`} className="flex items-center gap-2 text-sm text-accent hover:underline">
                        <Mail size={14} />
                        {selectedMember.email}
                      </a>
                    )}
                    {selectedMember.phone && (
                      <a href={`tel:${selectedMember.phone}`} className="flex items-center gap-2 text-sm text-foreground hover:text-accent transition-colors">
                        <Phone size={14} />
                        {selectedMember.phone}
                      </a>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LoStudio;
