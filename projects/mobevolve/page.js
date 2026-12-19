const $ = (selector) => document.querySelector(selector);
const tables = [...document.querySelectorAll("#benchmark .scores")];
const findings = [
  $("#finding").textContent.trim(),
  "On the Montréal benchmark, MobEvolve reduces the overall error by 10.8% relative to the strongest baseline for joint activity and location generation.",
];
const selected = new Set([
  "MobEvolve (ours)",
  "AIRL Behavior Choice",
  "Deep Behavior Choice",
  "LLMob Few-shot",
  "Markov",
]);

const narrow = matchMedia("(max-width: 960px)");
const toggle = $("#metric-toggle");
const headings = tables.map((panel) => panel.querySelector("thead").innerHTML);
function updateColumns() {
  const compact =
    narrow.matches && toggle.getAttribute("aria-expanded") === "false";
  $("#benchmark").classList.toggle("compact", compact);
  toggle.textContent = compact ? "Show all metrics" : "Show scores only";
  tables.forEach((panel, index) => {
    const table = panel.querySelector("table");
    table.tHead.innerHTML = compact
      ? '<tr><th scope="col">Method</th><th scope="col" aria-label="Individual">Indiv.</th><th scope="col" aria-label="Distribution">Distr.</th><th scope="col" aria-label="Behavior">Behav.</th><th scope="col">Overall</th></tr>'
      : headings[index];
    table
      .querySelectorAll("colgroup")
      .forEach(
        (group, i) => (group.span = compact || i === 0 || i === 4 ? 1 : 3),
      );
    table
      .querySelectorAll(".family th")
      .forEach((th) => (th.colSpan = compact ? 5 : 11));
    panel.scrollLeft = 0;
  });
}
toggle.onclick = () => {
  toggle.setAttribute(
    "aria-expanded",
    toggle.getAttribute("aria-expanded") !== "true",
  );
  updateColumns();
};
narrow.addEventListener("change", updateColumns);
updateColumns();

function switcher(group, render) {
  const buttons = [...$(group).querySelectorAll("button")];
  buttons.forEach((button, i) =>
    button.addEventListener("click", () => {
      buttons.forEach((b) =>
        b.setAttribute("aria-pressed", String(button === b)),
      );
      render(i);
    }),
  );
  render(0);
}

switcher("#cities", (i) => {
  tables.forEach((panel, index) => {
    panel.hidden = index !== i;
  });
  const table = tables[i].querySelector("table");
  const sorted = [...table.rows]
    .filter((row) => selected.has(row.cells[0].textContent.trim()))
    .map((row) => [
      row.cells[0].textContent.trim().replace(" (ours)", ""),
      Number(row.lastElementChild.textContent),
    ])
    .sort((a, b) => a[1] - b[1]);
  const max = sorted[sorted.length - 1][1];
  $("#finding").textContent = findings[i];
  $("#chart").setAttribute(
    "aria-label",
    table.dataset.city + " overall test scores, selected methods",
  );
  $("#chart").innerHTML = sorted
    .map(
      (row) =>
        `<div class="row"><span>${row[0]}</span><i style="--width:${(100 * row[1]) / max}%"></i><b>${row[1].toFixed(4)}</b></div>`,
    )
    .join("");
});
$("#copy").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText($("#bib").textContent);
    button.textContent = "Copied ✓";
  } catch {
    const range = document.createRange();
    range.selectNodeContents($("#bib"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    button.textContent = "Selected · copy manually";
  }
  setTimeout(() => (button.textContent = "Copy BibTeX"), 2400);
});
