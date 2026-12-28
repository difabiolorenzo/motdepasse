// Mode hors ligne : garde une copie du jeu sur l'appareil.
// Avec internet, la dernière version en ligne est toujours demandée d'abord : rien à changer ici
// à chaque mise à jour du jeu. La copie sert sans connexion, ou si le réseau est trop lent.

const CACHE = "motdepasse";
const DELAI_RESEAU = 3000; // ms avant d'utiliser la copie

// Tous les fichiers dont le jeu a besoin. Un fichier ajouté au jeu doit être ajouté ici ;
// un nom erroné empêche l'installation du mode hors ligne.
const FICHIERS = [
    "./",
    "tokens.css",
    "style.css",
    "mots.js",
    "script.js",
    "Manifest.webmanifest",
    "src/img/icon_192.png"
].map((fichier) => new URL(fichier, self.location).href);

self.addEventListener("install", (event) => {
    self.skipWaiting();
    event.waitUntil(caches.open(CACHE).then((cache) =>
        cache.addAll(FICHIERS.map((url) => new Request(url, { cache: "reload" })))));
});

self.addEventListener("fetch", (event) => {
    const url = event.request.url.replace(/[?#].*$/, "").replace(/\/index\.html$/, "/");
    // Le reste (trouve-mot.fr, autres pages) passe par le navigateur, comme d'habitude
    if (event.request.method !== "GET" || !FICHIERS.includes(url)) return;

    const reseau = demander(url);
    event.respondWith(repondre(url, reseau, event.request.mode === "navigate"));
    // Une réponse arrivée après le délai met quand même la copie à jour
    event.waitUntil(reseau.catch(() => {}));
});

async function demander(url) {
    const reponse = await fetch(url, { cache: "no-cache" });
    if (!reponse.ok) throw new Error(`${url} : erreur ${reponse.status}`);
    const cache = await caches.open(CACHE);
    await cache.put(url, reponse.clone());
    return reponse;
}

// Quand la page vient de la copie, ses autres fichiers aussi, sans attendre de nouveau
let page_en_copie = false;

async function repondre(url, reseau, est_page) {
    const attente = !est_page && page_en_copie ? 0 : DELAI_RESEAU;
    const delai = new Promise((_, rejeter) => setTimeout(rejeter, attente));
    try {
        const reponse = await Promise.race([reseau, delai]);
        if (est_page) page_en_copie = false;
        return reponse;
    } catch {
        if (est_page) page_en_copie = true;
        const cache = await caches.open(CACHE);
        return (await cache.match(url)) || reseau;
    }
}
