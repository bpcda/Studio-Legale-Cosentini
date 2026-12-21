import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const CONSENT_KEY = "cookie_consent";

const CookieBanner = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(CONSENT_KEY);
    if (!consent) {
      const timer = setTimeout(() => setVisible(true), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  const accept = () => {
    localStorage.setItem(CONSENT_KEY, "accepted");
    setVisible(false);
  };

  const reject = () => {
    localStorage.setItem(CONSENT_KEY, "rejected");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside className="cookie-bar" aria-label="Consenso cookie">
      <p>
        Questo sito utilizza solo cookie tecnici necessari al funzionamento. Non utilizziamo cookie di profilazione o marketing.
        {" "}<Link to="/cookie-policy">Cookie Policy</Link> e <Link to="/privacy-policy">Privacy Policy</Link>.
      </p>
      <div>
        <Button size="sm" onClick={accept}>Accetta</Button>
        <Button variant="outline" size="sm" onClick={reject}>Solo necessari</Button>
      </div>
    </aside>
  );
};

export default CookieBanner;
