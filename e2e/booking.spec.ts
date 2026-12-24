import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const PASSWORD = "un-mot-de-passe-long";

const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** Les deux tailles d'écran partagent la base : chacune a ses dates et ses comptes. */
const plan = (project: string) => ({
  offset: project === "telephone" ? 60 : 30,
  email: (name: string) => `${name}-${project}@example.com`,
});

async function checkPage(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id} : ${nodes[0]?.html}`)).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow, "la page déborde en largeur").toBeLessThanOrEqual(0);
}

async function signUp(page: Page, email: string) {
  await page.getByLabel("Prénom").fill("Afi");
  await page.getByLabel("Nom", { exact: true }).fill("Test");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Téléphone").fill("+228 90 00 00 00");
  await page.getByLabel("Mot de passe").fill(PASSWORD);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
}

test("un client cherche, réserve, retrouve son séjour et l'annule", async ({ page }, info) => {
  const { offset, email } = plan(info.project.name);
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Kpalimé" })).toBeVisible();
  await checkPage(page);

  // Un adulte seul, sans enfant : l'ancienne version refusait cette recherche.
  await page.getByLabel("Arrivée").fill(inDays(offset));
  await page.getByLabel("Départ").fill(inDays(offset + 3));
  await page.getByLabel("Adultes").selectOption("1");
  await page.getByRole("button", { name: "Chercher" }).click();
  await expect(page.getByText(/6 chambres\./)).toBeVisible();
  await checkPage(page);

  await page.getByRole("link", { name: "Choisir : chambre Kpalimé" }).click();
  await expect(page.getByText("165 000 F CFA")).toBeVisible();
  await checkPage(page);

  await page.getByRole("button", { name: "Se connecter et réserver" }).click();
  await page.getByRole("link", { name: "Créer un compte" }).click();
  await checkPage(page);
  await signUp(page, email("afi"));

  // De retour sur la chambre, avec les mêmes dates.
  await page.getByRole("button", { name: "Réserver", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Votre chambre est réservée" })).toBeVisible();
  await expect(page.getByText(/^HH-[A-Z2-9]{8}$/)).toBeVisible();
  await checkPage(page);

  await page.getByRole("main").getByRole("link", { name: "Mes séjours" }).click();
  await expect(page.getByText("Confirmée")).toBeVisible();
  await checkPage(page);

  await page.getByRole("link", { name: /Kpalimé/ }).click();
  await page.getByRole("button", { name: /^Annuler la réservation/ }).click();
  await page.getByRole("button", { name: "Annuler le séjour" }).click();
  await expect(page.getByRole("heading", { name: "Séjour annulé" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Annuler/ })).toHaveCount(0);
  // Une police, une image ou un script bloqué par la CSP apparaît ici.
  expect(errors).toEqual([]);
});

test("une chambre prise disparaît pour les autres, et l'hôtel voit le client", async ({
  page,
  browser,
}, info) => {
  const { offset, email } = plan(info.project.name);
  const stay = `arrivee=${inDays(offset + 10)}&depart=${inDays(offset + 12)}`;

  await page.goto(`/inscription?retour=${encodeURIComponent(`/chambres/kara?${stay}`)}`);
  await signUp(page, email("kofi"));
  await page.getByRole("button", { name: "Réserver", exact: true }).click();
  const reference = await page.getByText(/^HH-/).innerText();

  const visitor = await (await browser.newContext({ locale: "fr-FR" })).newPage();
  await visitor.goto(`/chambres/kara?${stay}`);
  await expect(visitor.getByText(/Cette chambre est déjà prise à ces dates/)).toBeVisible();
  await expect(visitor.getByRole("button", { name: "Se connecter et réserver" })).toBeDisabled();
  await visitor.goto(`/chambres?${stay}`);
  await expect(visitor.getByRole("heading", { name: "Kpalimé" })).toBeVisible();
  await expect(visitor.getByRole("heading", { name: "Kara" })).toHaveCount(0);

  await visitor.goto("/connexion");
  await visitor.getByLabel("E-mail").fill("reception@woezon.test");
  await visitor.getByLabel("Mot de passe").fill("mot-de-passe-de-test");
  await visitor.getByRole("button", { name: "Se connecter" }).click();
  await expect(visitor.getByText(`${reference}, 120 000 F CFA`)).toBeVisible();
  await expect(visitor.getByText(email("kofi"))).toBeVisible();
  await checkPage(visitor);
});

test("on choisit ses dates au calendrier, et on garde une adresse à partager", async ({ page }) => {
  await page.goto("/chambres/aneho");
  await page.getByRole("button", { name: /Choisir les dates/ }).click();
  await page.getByRole("button", { name: /mois suivant|next month/i }).click();
  const days = page.getByRole("gridcell").getByRole("button");
  await days.filter({ hasText: /^10$/ }).click();
  await expect(page.getByText("Choisissez votre jour de départ")).toBeVisible();
  await days.filter({ hasText: /^12$/ }).click();
  await expect(page.getByText("76 000 F CFA")).toBeVisible();
  await expect(page).toHaveURL(/arrivee=\d{4}-\d{2}-10&depart=\d{4}-\d{2}-12/);
  await page.reload();
  await expect(page.getByText("76 000 F CFA")).toBeVisible();
});

test("un client n'entre pas dans l'espace de l'hôtel", async ({ page }, info) => {
  await page.goto("/gestion");
  await expect(page).toHaveURL(/connexion/);
  await page.goto("/inscription?retour=/gestion");
  await signUp(page, plan(info.project.name).email("curieux"));
  await expect(page.getByText("Cette page est réservée à l'hôtel.")).toBeVisible();
});

test("une adresse inconnue mène à une page claire", async ({ page }) => {
  await page.goto("/nimporte-quoi");
  await expect(page.getByRole("heading", { name: "Cette page n'existe pas" })).toBeVisible();
  await checkPage(page);
});

test("un message envoyé depuis la page Contact arrive à la réception", async ({ page }, info) => {
  const email = plan(info.project.name).email("question");
  await page.goto("/contact");
  await page.getByLabel("Nom complet").fill("Afi Test");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Téléphone").fill("+228 90 00 00 00");
  await page.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByText("Votre message est trop court.")).toBeVisible();
  await checkPage(page);
  await page.getByLabel("Message").fill("Avez-vous un lit pour bébé ?");
  await page.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByText("Votre message est bien arrivé à la réception.")).toBeVisible();

  await page.goto("/connexion");
  await page.getByLabel("E-mail").fill("reception@woezon.test");
  await page.getByLabel("Mot de passe").fill("mot-de-passe-de-test");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("link", { name: email })).toBeVisible();
});

test("le menu et la recherche par type fonctionnent", async ({ page }, info) => {
  await page.goto("/");
  if (info.project.name === "telephone") {
    await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  }
  await page.getByRole("navigation").getByRole("link", { name: "Réserver" }).click();
  await page.getByLabel("Type de chambre").selectOption("Suite");
  await page.getByRole("button", { name: "Chercher" }).click();
  await expect(page.getByRole("heading", { name: "Sokodé" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kara" })).toHaveCount(0);
});
