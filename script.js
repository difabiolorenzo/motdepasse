const byId = (id) => document.getElementById(id);

const button_password_start = byId("button_password_start");
const button_password_recap = byId("button_password_recap");
const button_password_settings = byId("button_password_settings");
const button_password_invalidate = byId("button_password_invalidate");
const button_password_pass = byId("button_password_pass");
const button_password_validate = byId("button_password_validate");
const password_ingame_status = byId("password_ingame_status");
const password_ingame_display = byId("password_ingame_display");
const password_timer = byId("password_timer");

// Icône et texte de chaque résultat : la couleur n'est jamais le seul repère.
const RESULTS = {
    correct: { icon: "i-trouve", label: "Trouvé" },
    disabled: { icon: "i-rate", label: "Raté" },
    pass: { icon: "i-passe", label: "Passé" },
    waiting: { icon: "i-non-joue", label: "Non joué" }
};

let game, global, settings, timer_left;

function init() {
    defaultVariables();
    bindEvents();
    initPassword();
    registerServiceWorker();
}

// Garde le jeu sur l'appareil pour l'ouvrir sans internet (sw.js). Demande https ou localhost.
function registerServiceWorker() {
    if (!("serviceWorker" in navigator) || !window.isSecureContext || location.protocol === "file:") return;
    navigator.serviceWorker.register("sw.js").catch((error) => console.error("Mode hors ligne indisponible :", error));
}

function defaultVariables() {
    game = {
        words: [],
        index: 0
    };
    global = {
        version: [1, 0, 0],
        modal_recap: byId("modal_recap"),
        modal_settings: byId("modal_settings"),
        globalTimerInterval: null,
        wordTimerInterval: null,
        nextWordTimeout: null,
        showWordTimeout: null,
        answer_lock_delay: 400, // ms sans réponse possible après un changement de mot
        answer_locked_until: 0,
        automatic_timed_word_change_delay: 1000
    };
    settings = {
        word_amount: 5,
        use_api: false, // false : liste de mots.js, true : trouve-mot.fr
        use_timer_global: false,
        timer_global: 30,
        use_timer_word: false,
        timer_word: 5
    };

    // Affichage de la version
    byId("version").textContent = `Mot de passe ${global.version.join(".")}`;

    // Réglages
    bindSlider("slider_word_amount", "word_amount", (n) => `${n} ${n > 1 ? "mots" : "mot"}`);
    bindSlider("slider_timer_global", "timer_global", (n) => `${n} secondes`);
    bindSlider("slider_timer_word", "timer_word", (n) => `${n} secondes`);

    byId("input_use_api").checked = settings.use_api;
    byId("input_use_api").addEventListener("change", (event) => {
        settings.use_api = event.target.checked;
        showMessage("");
    });

    // Un seul chronomètre à la fois : activer l'un coupe l'autre
    byId("input_timer_global").addEventListener("change", (event) => setTimerMode(event.target.checked ? "global" : "none"));
    byId("input_timer_word").addEventListener("change", (event) => setTimerMode(event.target.checked ? "word" : "none"));
    setTimerMode("none");
}

function bindSlider(id, key, format) {
    const slider = byId(id);
    const show = () => {
        byId(id + "_value").textContent = format(settings[key]);
        slider.setAttribute("aria-valuetext", format(settings[key]));
    };
    slider.value = settings[key];
    slider.addEventListener("input", () => {
        settings[key] = parseInt(slider.value);
        show();
    });
    show();
}

function setTimerMode(mode) {
    settings.use_timer_global = mode === "global";
    settings.use_timer_word = mode === "word";
    byId("input_timer_global").checked = settings.use_timer_global;
    byId("input_timer_word").checked = settings.use_timer_word;
}

function bindEvents() {
    button_password_start.addEventListener("click", initializeWords);
    button_password_settings.addEventListener("click", () => openModal(global.modal_settings));
    button_password_recap.addEventListener("click", password_showRecap);
    byId("exit_button").addEventListener("click", endPassword);

    button_password_invalidate.addEventListener("click", () => answerWord(passwordInvalidate));
    button_password_pass.addEventListener("click", () => answerWord(passwordPass));
    button_password_validate.addEventListener("click", () => answerWord(passwordValidate));

    window.addEventListener("resize", fitAll);

    // Clic en dehors de la fenêtre, pour les navigateurs sans l'attribut closedby
    if (!("closedBy" in HTMLDialogElement.prototype)) {
        for (const modal of [global.modal_recap, global.modal_settings]) {
            modal.addEventListener("click", (event) => {
                const box = modal.getBoundingClientRect();
                const inside = event.clientX >= box.left && event.clientX <= box.right
                    && event.clientY >= box.top && event.clientY <= box.bottom;
                // Un clic déclenché au clavier n'a pas de position (0, 0)
                if (event.target === modal && !inside && !isAnswerLocked()) modal.close();
            });
        }
    }
}

function lockAnswers() {
    global.answer_locked_until = performance.now() + global.answer_lock_delay;
}

function isAnswerLocked() {
    return performance.now() < global.answer_locked_until;
}

// Un double appui ne doit compter que pour le mot affiché, pas pour le suivant
function answerWord(answer) {
    if (isAnswerLocked()) return;
    answer();
    passwordDisplayNextWord();
}

function openModal(modal) {
    if (!modal.open) modal.showModal();
}

function showMessage(text) {
    byId("home_message").textContent = text;
}

function createIcon(name) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    svg.setAttribute("class", "icone");
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", "#" + name);
    svg.append(use);
    return svg;
}

// Tire des mots au hasard dans MOTS (mots.js), sans doublon
function drawWordsFromList() {
    const remaining = [...MOTS];
    const word_arr = [];
    while (word_arr.length < settings.word_amount && remaining.length > 0) {
        const [word] = remaining.splice(Math.floor(Math.random() * remaining.length), 1);
        word_arr.push({ id: word_arr.length, word: word.toUpperCase(), status: "waiting" });
    }
    return word_arr;
}

async function fetchWordsfromAPI() {
    const PASSWORD_WEBSITE_API = 'https://trouve-mot.fr/api/random/';
    try {
        const response = await fetch(PASSWORD_WEBSITE_API + settings.word_amount);
        const data = await response.json();
        const word_arr = data.map((item, i) => ({
            id: i, // identifiant fixe
            word: item.name.toUpperCase(),
            status: "waiting"
        }));

        return word_arr;
    } catch (error) {
        console.error('Error fetching ' + PASSWORD_WEBSITE_API + ' data:', error);
        return [];
    }
}

async function initializeWords() {
    showMessage("");
    button_password_start.disabled = true;
    button_password_start.textContent = "Tirage des mots…";

    game.index = 0;
    game.words = settings.use_api ? await fetchWordsfromAPI() : drawWordsFromList();

    button_password_start.disabled = false;
    button_password_start.textContent = "Lancer";

    if (game.words.length === 0) {
        button_password_recap.hidden = true;
        showMessage(settings.use_api
            ? "Impossible de tirer des mots sur trouve-mot.fr. Vérifiez la connexion internet, ou désactivez trouve-mot.fr dans Paramètres."
            : "La liste de mots est vide.");
        button_password_start.focus();
        return;
    }

    password_ingame_status.replaceChildren();
    for (const word of game.words) {
        const token = document.createElement("li");
        token.classList.add("jeton");
        token.dataset.id = word.id; // 🔑 lien DOM ↔ mot
        password_ingame_status.appendChild(token);
        updateIndicator(word);
    }

    startPassword();
}

function initPassword() {
    game.index = 0;
    game.words = [];
}

function startPassword() {
    byId("home").hidden = true;
    byId("game").hidden = false;
    window.scrollTo(0, 0);

    password_timer.hidden = !(settings.use_timer_global || settings.use_timer_word);

    showWord("");
    passwordDisplayNextWord();
    password_ingame_display.focus();

    if (settings.use_timer_global == true) {
        initTimerGlobal();
    }
}

function endPassword() {
    clearInterval(global.globalTimerInterval);
    clearInterval(global.wordTimerInterval);
    clearTimeout(global.nextWordTimeout);
    clearTimeout(global.showWordTimeout);

    byId("game").hidden = true;
    byId("home").hidden = false;
    button_password_recap.hidden = false;
    button_password_start.focus();
}

function disableActionButtons(value) {
    document.getElementById("button_password_invalidate").disabled = value;
    document.getElementById("button_password_pass").disabled = value;
    document.getElementById("button_password_validate").disabled = value;
}

function highlightWord(word) {
    for (const token of password_ingame_status.children) {
        const current = token.dataset.id === String(word.id);
        token.classList.toggle("highlighted", current);
        if (current) token.setAttribute("aria-current", "step");
        else token.removeAttribute("aria-current");
    }
}

function updateIndicator(word) {
    const token = password_ingame_status.querySelector(`[data-id="${word.id}"]`);
    if (!token) return;
    const result = RESULTS[word.status];
    const label = document.createElement("span");
    label.className = "visuellement-cache";
    label.textContent = `Mot ${word.id + 1} : ${result.label}`;

    token.classList.remove("correct", "disabled", "pass", "waiting");
    token.classList.add(word.status);
    token.replaceChildren(label);
    if (word.status !== "waiting") token.append(createIcon(result.icon));
}

function showWord(text) {
    const element = password_ingame_display.querySelector(".ajuste");
    element.textContent = text;
    fitText(element);
}

// Réduit un mot trop long pour qu'il s'affiche en entier, sans descendre sous 19 px :
// c'est la taille à partir de laquelle un texte gras compte comme « grand » pour le contraste.
function fitText(element) {
    element.classList.remove("coupe");
    element.style.fontSize = "";
    element.style.letterSpacing = "";
    if (element.scrollWidth <= element.clientWidth) return;

    element.style.letterSpacing = "0";
    const size = parseFloat(getComputedStyle(element).fontSize);
    const fitted = Math.floor(size * Math.min(1, element.clientWidth / element.scrollWidth));
    element.style.fontSize = Math.max(fitted, 19) + "px";
    if (element.scrollWidth > element.clientWidth) element.classList.add("coupe");
}

function fitAll() {
    document.querySelectorAll(".ajuste").forEach(fitText);
}

function passwordDisplayNextWord() {
    const index = game.index;

    if (index >= game.words.length) {
        password_displayRecap();
        return;
    }
    disableActionButtons(false);
    lockAnswers();

    if (settings.use_timer_word == true) {
        initTimerWord()
    }

    const word = game.words[index];
    password_ingame_display.classList.remove("password-changing-word");
    setTimeout(() => password_ingame_display.classList.add("password-changing-word"), 1);
    clearTimeout(global.showWordTimeout);
    global.showWordTimeout = setTimeout(() => {
        showWord(word.word);
    }, 250);

    highlightWord(word);
}

function passwordValidate() {
    const index = game.index;
    const word = game.words[index];

    word.status = "correct";
    updateIndicator(word);

    game.index++;
}

function passwordInvalidate() {
    const index = game.index;
    const word = game.words[index];

    word.status = "disabled";
    updateIndicator(word);

    game.index++;
}

function passwordPass() {
    const index = game.index;
    const word = game.words[index];

    word.status = "pass";
    updateIndicator(word);

    // 🔄 le "pass" revient en fin de liste
    game.words.push(word);
    game.index++;
}

function showTime(duration) {
    // Alerte sur les 5 dernières secondes, ou la seconde moitié d'un temps très court
    password_timer.classList.toggle("urgent", timer_left <= Math.min(5, Math.floor(duration / 2)));
    password_timer.textContent = timer_left;
}

function initTimerGlobal() {
    clearInterval(global.globalTimerInterval);
    timer_left = settings.timer_global;

    showTime(settings.timer_global);

    global.globalTimerInterval = setInterval(() => {
        timer_left--;
        showTime(settings.timer_global);

        if (timer_left <= 0) {
            clearInterval(global.globalTimerInterval);
            password_displayRecap(); // fin de partie quand le chrono global est terminé
        }
    }, 1000);
}

function passwordDisplayNextWordDelayed() {
    global.nextWordTimeout = setTimeout(function() {
        initTimerWord()
        passwordDisplayNextWord();
    }, global.automatic_timed_word_change_delay)
}

function initTimerWord() {
    clearInterval(global.wordTimerInterval);
    timer_left = settings.timer_word;

    showTime(settings.timer_word);

    global.wordTimerInterval = setInterval(() => {
        timer_left--;
        showTime(settings.timer_word);

        if (timer_left <= 0) {
            clearInterval(global.wordTimerInterval);
            disableActionButtons(true);
            passwordInvalidate()
            passwordDisplayNextWordDelayed()
        }
    }, 1000);
}

function password_displayRecap() {
    endPassword();
    // Un double appui sur la dernière réponse ne doit pas fermer le récapitulatif aussitôt
    lockAnswers();
    global.modal_recap.setAttribute("closedby", "closerequest");
    setTimeout(() => global.modal_recap.setAttribute("closedby", "any"), global.answer_lock_delay);
    password_showRecap();
}

function password_showRecap() {
    // Un mot passé revient en fin de liste : on ne le garde qu'une fois, dans l'ordre du tirage
    const words = [...new Set(game.words)].sort((a, b) => a.id - b.id);
    const found = words.filter((word) => word.status === "correct").length;
    byId("password_recap_score").textContent =
        `${found} ${found > 1 ? "mots trouvés" : "mot trouvé"} sur ${words.length}`;

    byId("password_recap_placeholder").replaceChildren(...words.map((word) => {
        const item = document.createElement("li");
        const name = document.createElement("span");
        const result = document.createElement("span");
        item.className = "ecusson " + word.status;
        name.className = "ajuste";
        name.textContent = word.word;
        result.className = "resultat";
        result.append(createIcon(RESULTS[word.status].icon), RESULTS[word.status].label);
        item.append(name, result);
        return item;
    }));
    openModal(global.modal_recap);
    fitAll();
}

init();
