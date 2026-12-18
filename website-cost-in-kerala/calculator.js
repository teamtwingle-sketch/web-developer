const estimate = document.querySelector("#estimate");
const [plan, initial, renewal] = estimate.querySelectorAll("select, input");
const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function calculate() {
  const valid = initial.validity.valid && renewal.validity.valid;
  document.querySelector("#error").hidden = valid;
  document.querySelector("#results").hidden = !valid;
  if (!valid) return;
  const firstYear = Number(plan.value) + Number(initial.value);
  document.querySelector("#year-one").textContent = rupees.format(firstYear);
  document.querySelector("#two-years").textContent = rupees.format(firstYear + Number(renewal.value));
}

estimate.addEventListener("input", calculate);
estimate.addEventListener("reset", () => requestAnimationFrame(calculate));
estimate.addEventListener("submit", event => event.preventDefault());
window.addEventListener("pageshow", calculate);
calculate();
estimate.hidden = false;
