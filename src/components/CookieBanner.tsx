import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { measurementEnabled, preference, remember, startMeasurement } from "@/lib/consent";

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(!preference());
    startMeasurement();
    const reopen = () => setVisible(true);
    window.addEventListener("cookie-settings", reopen);
    return () => window.removeEventListener("cookie-settings", reopen);
  }, []);

  function choose(choice: "accepted" | "rejected") {
    remember(choice);
    setVisible(false);
    if (choice === "rejected" && document.getElementById("studio-gtm")) window.location.reload();
    else startMeasurement();
  }

  if (!visible) return null;
  return (
    <aside className="cookie-bar" aria-label="Consenso cookie">
      <p>
        {measurementEnabled
          ? "Usiamo cookie tecnici e, con il tuo consenso, Google Tag Manager per misurare le richieste di consulenza."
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
