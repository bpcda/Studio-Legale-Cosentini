// One registry for the router, static HTML, sitemap and internal links.
// Only change after editorial and professional approval of all three texts.
const approved = false;
export const review = import.meta.env.MODE === "review";
export const showProfiles = approved || review;
export const profile = "/avv-sergio-cosentini";
export const compliance = "/modello-231-organismo-di-vigilanza";
export const procurement = "/diritto-amministrativo-appalti-pubblici";
export const professionalPaths = showProfiles ? [profile, compliance, procurement] : [];
export const staticPaths = ["/consulenza", "/contatti", "/privacy-policy", "/cookie-policy", ...professionalPaths];
