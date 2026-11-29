const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ page }) => {
  await page.route("https://fonts.googleapis.com/**", (route) => route.fulfill({ contentType: "text/css", body: "" }));
  await page.route("https://cdnjs.cloudflare.com/**/modern-normalize.min.css", (route) =>
    route.fulfill({ path: require.resolve("modern-normalize/modern-normalize.css"), contentType: "text/css" }),
  );
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready.then(() => true));
});

test("Header groups the contact links inside the address", async ({ page }) => {
  await expect(page.locator(".header-content > *")).toHaveCount(3);
  const links = page.locator("header > .container > address > ul > li > a");
  await expect(links).toHaveCount(2);
  await expect(links.first()).toHaveAttribute("href", /^mailto:/);
  await expect(links.last()).toHaveAttribute("href", /^tel:/);
  for (const link of await links.all()) {
    await expect(link).toHaveCSS("padding-top", "24px");
    await expect(link).toHaveCSS("padding-bottom", "24px");
  }
});

test("Order Service opens the modal after the footer and restores focus on close", async ({ page }) => {
  const trigger = page.getByRole("button", { name: "Order Service" });
  const backdrop = page.locator("body > footer + div#modal");
  await expect(backdrop).toHaveCount(1);
  await expect(trigger).toHaveAttribute("aria-controls", "modal");
  await expect(backdrop).toBeHidden();
  await trigger.click();
  const prompt = "Leave your contacts and we will call you back";
  const dialog = backdrop.getByRole("dialog", { name: prompt, exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("p#modal-title")).toHaveText(prompt);
  await expect(dialog.getByLabel("Name", { exact: true })).toBeFocused();
  await expect(dialog.getByRole("checkbox")).toHaveAttribute("required", "");
  await dialog.getByRole("button", { name: "Close form" }).click();
  await expect(backdrop).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("The close button has a translucent navy border and visible keyboard focus", async ({ page }) => {
  await page.getByRole("button", { name: "Order Service" }).press("Enter");
  const dialog = page.getByRole("dialog");
  const close = dialog.getByRole("button", { name: "Close form" });
  await expect(dialog.getByLabel("Name", { exact: true })).toBeFocused();
  await expect(close).toHaveCSS("border-top-color", "rgba(46, 47, 66, 0.4)");
  await expect(close).toHaveCSS("border-top-style", "solid");
  await expect(close).toHaveCSS("border-top-width", "1px");
  await page.keyboard.press("Shift+Tab");
  await expect(close).toBeFocused();
  await expect(close).toHaveCSS("background-color", "rgb(64, 75, 191)");
  await expect(close).toHaveCSS("outline-style", "solid");
});

test("Keyboard focus highlights the border of each modal text field", async ({ page }) => {
  await page.getByRole("button", { name: "Order Service" }).press("Enter");
  const dialog = page.getByRole("dialog");
  for (const label of ["Name", "Phone", "Email", "Comment"]) {
    const field = dialog.getByRole("textbox", { name: label, exact: true });
    await expect(field).toBeFocused();
    await expect(field).toHaveCSS("outline-style", "none");
    await expect(field).toHaveCSS("border-top-color", "rgb(77, 90, 229)");
    await page.keyboard.press("Tab");
    await expect(field).toHaveCSS("border-top-color", "rgba(46, 47, 66, 0.4)");
  }
  await expect(dialog.getByRole("checkbox")).toBeFocused();
  await expect(dialog.locator(".check-box")).toHaveCSS("outline-style", "solid");
});

test("Newsletter aligns right and shows the white placeholder and green active states", async ({ page }) => {
  const footer = page.locator(".footer-content");
  const sub = footer.locator(".footer-subscription");
  const rightGap = await footer.evaluate(
    (el) =>
      el.getBoundingClientRect().right -
      parseFloat(getComputedStyle(el).paddingRight) -
      el.querySelector(".footer-subscription").getBoundingClientRect().right,
  );
  expect(Math.abs(rightGap)).toBeLessThan(1);
  const email = sub.getByRole("textbox"),
    button = sub.getByRole("button", { name: "Subscribe" });
  expect(await email.evaluate((el) => getComputedStyle(el, "::placeholder").color)).toBe("rgb(255, 255, 255)");
  // Native single-line inputs can round the used line height up to the font metrics.
  const expectedHeight = await email.evaluate((el) => {
    const reference = el.cloneNode(false);
    reference.style.lineHeight = "1.17";
    el.after(reference);
    const height = getComputedStyle(reference).lineHeight;
    reference.remove();
    return height;
  });
  await expect(email).toHaveCSS("line-height", expectedHeight);
  await expect(email).toHaveCSS("height", "40px");
  await email.focus();
  await expect(email).toHaveCSS("border-top-color", "rgb(49, 208, 170)");
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS("background-color", "rgb(49, 208, 170)");
  await email.focus();
  await button.hover();
  await expect(button).toHaveCSS("background-color", "rgb(49, 208, 170)");
});
