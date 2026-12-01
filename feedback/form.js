(() => {
  const metrics = [
    { key: "responsiveness", label: "Layout on your device" },
    { key: "usability", label: "Ease of use" },
    { key: "learning", label: "Helpfulness for learning" },
    { key: "fidelity", label: "Waveform realism" }
  ];
  const values = ["1", "2", "3", "4", "5", "Not sure"];
  const labels = { 1: "1, Poor", 5: "5, Excellent" };
  const byId = id => document.getElementById(id);
  const form = byId("feedback");
  const fields = byId("fields");
  const submit = byId("submit");
  const role = byId("role");
  const delivery = byId("delivery");
  const status = byId("delivery-message");
  const services = window.ecgSiteServices || {};
  const preview = services.preview === true;
  const formId = services.feedbackFormId || "";
  const endpoint = /^[a-z0-9]{6,32}$/i.test(formId) && `https://formspree.io/f/${formId}`;

  byId("ratings").innerHTML = metrics.map(({ key, label }) => `
    <fieldset data-rating="${key}">
      <legend class="visually-hidden">${label}</legend>
      <div class="rating-row">
        <div class="rating-heading">
          <span class="rating-label" aria-hidden="true">${label}</span>
          <button type="button" class="clear-rating" aria-label="Clear ${label.toLowerCase()} rating" disabled>Clear</button>
        </div>
        <div class="scale">
          <div class="scale-ends" aria-hidden="true"><span>Poor</span><span>Excellent</span></div>
          <div class="choices">${values.map(value => `
            <label class="choice"><input type="radio" name="${key}" value="${value}" aria-label="${labels[value] || value}"><span>${value}</span></label>`).join("")}</div>
        </div>
      </div>
    </fieldset>`).join("");

  for (const row of form.querySelectorAll("[data-rating]")) {
    const clear = row.querySelector(".clear-rating");
    row.addEventListener("change", event => {
      if (event.target.type === "radio") clear.disabled = false;
    });
    clear.addEventListener("click", () => {
      const selected = row.querySelector("input:checked");
      if (!selected) return;
      selected.checked = false;
      selected.focus({ preventScroll: true });
      clear.disabled = true;
    });
  }

  function showResult(answers) {
    const result = byId("result");
    const heading = byId("result-title");
    result.replaceChildren();
    if (preview) {
      function add(label, text, wide = false) {
        if (!text) return;
        const row = document.createElement("div");
        const title = document.createElement("dt");
        const value = document.createElement("dd");
        if (wide) row.className = "result-wide";
        title.textContent = label;
        value.textContent = text;
        value.dir = "auto";
        row.append(title, value);
        result.append(row);
      }
      for (const { key, label } of metrics) add(label, answers.get(key));
      if (role.value) add("Role", role.selectedOptions[0].textContent);
      add("Comment", answers.get("comment"), true);
      add("Reply email", answers.get("reply-email"), true);
      heading.textContent = "Submission preview";
      byId("result-note").textContent = result.childElementCount ? "Here’s what a submission would contain." : "You can submit with no answers.";
    } else {
      heading.textContent = "Feedback received";
      byId("result-note").textContent = "Thank you for helping improve ECG Studio.";
    }
    byId("edit").hidden = !preview;
    byId("return-link").hidden = preview;
    form.hidden = true;
    byId("outcome").hidden = false;
    heading.focus();
  }

  async function save(answers) {
    if (preview) {
      await new Promise(resolve => setTimeout(resolve, 720));
      return;
    }

    const payload = new FormData();
    payload.set("source", "ECG Studio");
    payload.set("_subject", "New ECG Studio feedback");
    for (const [name, value] of answers) {
      if (value) payload.set(name === "reply-email" ? "email" : name, value);
    }

    const response = await fetch(endpoint, {
      method: "POST",
      body: payload,
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok || !(response.headers.get("content-type") || "").includes("application/json")) {
      throw new Error("The feedback provider did not accept the submission.");
    }
  }

  let saving = false;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (saving || (!preview && !endpoint)) return;
    saving = true;
    const answers = new FormData(form);
    answers.set("comment", answers.get("comment").trim());
    fields.disabled = true;
    submit.disabled = true;
    status.removeAttribute("data-error");
    status.textContent = preview ? "Previewing delivery…" : "Sending feedback…";
    delivery.hidden = false;
    status.scrollIntoView({ block: "nearest" });

    try {
      await save(answers);
      status.textContent = "";
      showResult(answers);
    } catch {
      status.setAttribute("data-error", "");
      status.textContent = "Feedback could not be confirmed. Your answers are still here. Please try again.";
    } finally {
      saving = false;
      fields.disabled = false;
      delivery.hidden = true;
      submit.disabled = false;
    }
  });

  byId("edit").addEventListener("click", () => {
    byId("outcome").hidden = true;
    form.hidden = false;
    (form.querySelector("input:checked") || form.elements.comment).focus();
  });
  const available = preview || Boolean(endpoint);
  byId("feedback-intro").hidden = !available;
  byId("feedback-unavailable").hidden = available;
  form.hidden = !available;
  byId("preview-tag").hidden = !preview;
  byId("insights-link").hidden = !preview;
  byId("submit-note").textContent = preview ? "Preview only. Your answers stay on this page." :
    "ECG Studio uses your optional email only to reply.";
  if (preview) submit.textContent = "Try submission";
  submit.disabled = !preview && !endpoint;
})();
