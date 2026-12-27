import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { measurementEnabled, preference, remember, syncMeasurement, watchMeasurement } from "@/lib/consent";

export default function CookieBanner() {
  const route = useLocation();
  useEffect(watchMeasurement, []);
  useEffect(() => { syncMeasurement(); }, [route]);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(!preference());
    const reopen = () => setVisible(true);
    window.addEventListener("cookie-settings", reopen);
    return () => window.removeEventListener("cookie-settings", reopen);
  }, []);

  function choose(choice: "accepted" | "rejected") {
    remember(choice);
    setVisible(false);
  }

  if (!visible) return null;
  return (
    <aside className="cookie-bar" aria-label="Consenso cookie">
      <p>
        {measurementEnabled
          ? "Usiamo cookie tecnici e, con il tuo consenso, Google Analytics tramite Tag Manager per contare visite e richieste inviate. Puoi cambiare scelta in Preferenze cookie."
          : "Usiamo solo cookie tecnici necessari al sito."}
        {" "}<Link to="/cookie-policy">Cookie Policy</Link> e <Link to="/privacy-policy">Privacy Policy</Link>.
      </p>
      <div>
        {measurementEnabled && <Button size="sm" onClick={() => choose("accepted")}>Accetta</Button>}
        <Button size="sm" onClick={() => choose("rejected")}>Solo necessari</Button>
      </div>
    </aside>
  );
}
