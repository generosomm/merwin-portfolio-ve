/* =============================================================
   Contact: the project form, the two frames that choose a service,
   the email link and the local time. Without this file the form
   still posts straight to the form service.
   ============================================================= */
(() => {
  /* With an access key (data/11-contact.json) the brief goes to Web3Forms
     and lands in the inbox. Without one, the visitor's email opens with
     the brief already written. */
  function initProjectForm() {
    const form = document.querySelector("#project-brief");
    const status = form?.querySelector(".brief-status");
    if (!form || !status) return;

    let messages = {};
    try {
      messages = JSON.parse(form.dataset.messages || "{}");
    } catch {
      messages = {};
    }

    const say = (key, state) => {
      status.textContent = messages[key] || "";
      status.dataset.state = state;
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      if (button.disabled) return;
      if (!form.reportValidity()) return;

      const fields = Object.fromEntries(new FormData(form).entries());
      const serviceLabel = form.querySelector('select[name="service"]')?.selectedOptions[0]?.textContent || fields.service;
      const subject = String(messages.subject || "").replace("{service}", serviceLabel);
      const lines = [
        [messages.name, fields.name],
        [messages.replyTo, fields.email],
        [messages.service, serviceLabel],
        [messages.deadline, fields.deadline],
        [messages.message, fields.message]
      ].filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`);

      const key = form.dataset.key;
      if (!key) {
        const address = form.dataset.address;
        const compose = new URL("https://mail.google.com/mail/");
        compose.search = new URLSearchParams({ view: "cm", fs: "1", to: address, su: subject, body: lines.join("\n\n") }).toString();
        const mobileEmail = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
        const emailUrl = mobileEmail
          ? `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n\n"))}`
          : compose.href;
        if (mobileEmail) window.location.href = emailUrl;
        else window.open(emailUrl, "_blank", "noopener,noreferrer");
        say(mobileEmail ? "mobileOpened" : "gmailOpened", "info");
        const retry = document.createElement("a");
        retry.href = emailUrl;
        if (!mobileEmail) retry.target = "_blank";
        retry.rel = "noopener noreferrer";
        retry.textContent = (mobileEmail ? messages.mobileRetry : messages.gmailRetry) || "";
        status.append(" ", retry);
        return;
      }

      button.disabled = true;
      say("sending", "info");
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch(form.dataset.endpoint || "https://api.web3forms.com/submit", {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ access_key: key, subject, from_name: fields.name, email: fields.email, message: lines.join("\n\n") })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.success !== true) throw new Error("rejected");
        form.reset();
        say("sent", "ok");
      } catch {
        say("failed", "error");
      } finally {
        clearTimeout(timer);
        button.disabled = false;
      }
    });
  }

  /* The frames, the service buttons and the list always agree. */
  function initChoice() {
    const form = document.querySelector("#project-brief");
    const select = form?.elements.service;
    const group = document.querySelector("[data-choose]");
    if (!select || !group) return;
    const picks = [...group.querySelectorAll("[data-pick]")];
    const show = () => picks.forEach((pick) => pick.setAttribute("aria-pressed", String(pick.dataset.pick === select.value)));
    const choose = (service) => { select.value = service; show(); };
    picks.forEach((pick) => pick.addEventListener("click", () => choose(pick.dataset.pick)));
    document.querySelectorAll("a[data-service]").forEach((link) => link.addEventListener("click", () => choose(link.dataset.service)));
    select.addEventListener("change", show);
    form.addEventListener("reset", () => setTimeout(show));
    addEventListener("pageshow", show); /* the browser may restore an earlier choice */
    group.hidden = false;
    show();
  }

  /* Computers open Gmail; phones and tablets keep the email app link. */
  function initEmail() {
    const link = document.querySelector("a[data-email]");
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (!link || mobile) return;
    link.href = `https://mail.google.com/mail/?${new URLSearchParams({ view: "cm", fs: "1", to: link.dataset.email, su: link.dataset.subject })}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }

  function initLocalTime() {
    const clocks = Array.from(document.querySelectorAll(".contact-time[data-time-zone]"));
    if (!clocks.length) return;

    const tick = () => {
      clocks.forEach((clock) => {
        try {
          const time = new Intl.DateTimeFormat("en-US", {
            hour: "numeric",
            minute: "2-digit",
            timeZone: clock.dataset.timeZone
          }).format(new Date());
          clock.textContent = [time, clock.dataset.timeLabel].filter(Boolean).join(" ");
        } catch {
          clock.remove();
        }
      });
    };
    tick();
    window.setInterval(tick, 30000);
  }

  initProjectForm();
  initChoice();
  initEmail();
  initLocalTime();
})();
