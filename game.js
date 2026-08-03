const TRIAL_SECONDS = 5 * 60;
const MAX_EXTENSION_SECONDS = 55 * 60;

const consequences = {
  Variety:
    "Without variety, every corner collapses into a single point.",

  Duration:
    "Without duration, the trial has no end to reach.",

  Limitation:
    "Without limitation, the triangle has no boundary to hold its form."
};

const shell = document.querySelector(".site-shell");
const timerElement = document.querySelector("#timer");
const actionButton = document.querySelector("#action-button");
const instruction = document.querySelector("#instruction");
const statusElement = document.querySelector("#status");
const triangle = document.querySelector("#triangle");

const anchors = [
  ...document.querySelectorAll(".anchor")
];

const rulesModal = document.querySelector("#rules-modal");
const rulesButton = document.querySelector("#rules-button");
const closeRulesButton = document.querySelector("#close-rules");
const understoodButton = document.querySelector("#understood");

const timeExtensionModal = document.querySelector(
  "#time-extension-modal"
);

const acceptExtensionButton = document.querySelector(
  "#accept-extension"
);

const declineExtensionButton = document.querySelector(
  "#decline-extension"
);

const extensionMinutesInput = document.querySelector(
  "#extension-minutes"
);

const extensionSecondsInput = document.querySelector(
  "#extension-seconds"
);

const extensionError = document.querySelector(
  "#extension-error"
);

const eventAlert = document.querySelector("#event-alert");
const eventCode = document.querySelector("#event-code");
const eventTitle = document.querySelector("#event-title");
const eventCopy = document.querySelector("#event-copy");
const eventTime = document.querySelector("#event-time");

const falseEvents = [
  {
    type: "energy",
    title: "Energy anomaly detected",
    copy: "Structural stability is fluctuating."
  },
  {
    type: "gravity",
    title: "Gravitational surge",
    copy: "Anchor loads have exceeded expected limits."
  },
  {
    type: "resonance",
    title: "Resonance cascade",
    copy: "Harmonic stress is moving through the structure."
  },
  {
    type: "drift",
    title: "Spatial drift detected",
    copy: "The triangle is departing its reference position."
  }
];

let gameState = "idle";
let remaining = TRIAL_SECONDS;
let timerId = null;
let extensionOffered = false;
let eventActive = false;
let eventTimeoutId = null;
let eventEndTimeoutId = null;
let eventCountdownId = null;
let eventEndsAt = 0;
let eventNumber = 0;

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function clearFalseEvent() {
  window.clearTimeout(eventTimeoutId);
  window.clearTimeout(eventEndTimeoutId);
  window.clearInterval(eventCountdownId);
  eventTimeoutId = null;
  eventEndTimeoutId = null;
  eventCountdownId = null;
  eventActive = false;
  eventEndsAt = 0;
  shell?.classList.remove(
    "event-active",
    "event-energy",
    "event-gravity",
    "event-resonance",
    "event-drift"
  );
  if (eventAlert) eventAlert.hidden = true;
}

function scheduleFalseEvent() {
  window.clearTimeout(eventTimeoutId);
  if (gameState !== "running" || remaining <= 75) return;

  const delaySeconds = Math.min(
    randomBetween(25, 55),
    Math.max(10, remaining - 70)
  );

  eventTimeoutId = window.setTimeout(startFalseEvent, delaySeconds * 1000);
}

function startFalseEvent() {
  if (gameState !== "running" || eventActive || remaining <= 100) return;

  const event = falseEvents[randomBetween(0, falseEvents.length - 1)];
  const durationSeconds = randomBetween(24, 34);
  eventActive = true;
  eventNumber += 1;
  eventEndsAt = Date.now() + durationSeconds * 1000;

  shell?.classList.add("event-active", `event-${event.type}`);
  if (eventCode) eventCode.textContent = `ANOMALY ${String(eventNumber).padStart(2, "0")}`;
  if (eventTitle) eventTitle.textContent = event.title;
  if (eventCopy) eventCopy.textContent = event.copy;
  if (eventAlert) eventAlert.hidden = false;

  const refreshEventTime = () => {
    const seconds = Math.max(0, Math.ceil((eventEndsAt - Date.now()) / 1000));
    if (eventTime) eventTime.textContent = formatTime(seconds);
  };

  refreshEventTime();
  eventCountdownId = window.setInterval(refreshEventTime, 250);
  eventEndTimeoutId = window.setTimeout(() => {
    clearFalseEvent();
    if (gameState === "running") {
      instruction.innerHTML = "The disturbance passed.<br>The structure remains stable.";
      statusElement.textContent = "STABLE";
      scheduleFalseEvent();
    }
  }, durationSeconds * 1000);

  instruction.innerHTML = `<b>${event.title}.</b><br>Stability threshold compromised.`;
  statusElement.textContent = "UNSTABLE";
}

function loseForEventAction(action) {
  if (!eventActive || gameState !== "running") return false;
  clearFalseEvent();
  stopTimer();
  setState("lost", "Intervention");
  instruction.innerHTML =
    `<b>Intervention detected: ${action}.</b><br>` +
    "The disturbance required no correction. Acting on it destabilized the trial.";
  return true;
}

function closeTimeExtension() {
  if (timeExtensionModal) {
    timeExtensionModal.hidden = true;
  }
}

function showExtensionError(message) {
  if (!extensionError) {
    return;
  }

  extensionError.textContent = message;
  extensionError.hidden = false;
}

function readExtensionSeconds() {
  const minutes = Number(extensionMinutesInput?.value);
  const seconds = Number(extensionSecondsInput?.value);

  if (
    !Number.isInteger(minutes) ||
    !Number.isInteger(seconds)
  ) {
    showExtensionError(
      "Enter whole minutes and seconds."
    );

    return null;
  }

  if (
    minutes < 0 ||
    minutes > 55 ||
    seconds < 0 ||
    seconds > 59
  ) {
    showExtensionError(
      "Use 0–55 minutes and 0–59 seconds."
    );

    return null;
  }

  const total = minutes * 60 + seconds;

  if (total < 1) {
    showExtensionError(
      "Enter at least one second."
    );

    return null;
  }

  if (total > MAX_EXTENSION_SECONDS) {
    showExtensionError(
      "The maximum extension is 55:00."
    );

    return null;
  }

  return total;
}

function offerTimeExtension() {
  if (
    extensionOffered ||
    gameState !== "running" ||
    !timeExtensionModal ||
    !acceptExtensionButton
  ) {
    return;
  }

  extensionOffered = true;

  if (extensionMinutesInput) {
    extensionMinutesInput.value = "01";
  }

  if (extensionSecondsInput) {
    extensionSecondsInput.value = "00";
  }

  if (extensionError) {
    extensionError.hidden = true;
  }

  timeExtensionModal.hidden = false;

  (
    extensionMinutesInput ||
    acceptExtensionButton
  ).focus();
}

function clearLimitationScatter() {
  document
    .querySelectorAll(".scatter-piece")
    .forEach((element) => {
      element.classList.remove("scatter-piece");

      element.style.removeProperty(
        "--scatter-x"
      );

      element.style.removeProperty(
        "--scatter-y"
      );

      element.style.removeProperty(
        "--scatter-rotate"
      );
    });
}

function scatterForLimitation() {
  const pieces = document.querySelectorAll(
    [
      ".masthead > *",
      ".control-panel > :not(#action-button)",
      ".diagram-panel > *",
      "footer > *"
    ].join(",")
  );

  pieces.forEach((element) => {
    const angle = Math.random() * Math.PI * 2;
    const distance = 90 + Math.random() * 240;

    element.style.setProperty(
      "--scatter-x",
      `${Math.cos(angle) * distance}px`
    );

    element.style.setProperty(
      "--scatter-y",
      `${Math.sin(angle) * distance}px`
    );

    element.style.setProperty(
      "--scatter-rotate",
      `${-25 + Math.random() * 50}deg`
    );

    element.classList.add("scatter-piece");
  });
}

function formatTime(total) {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;

  return (
    `${String(minutes).padStart(2, "0")}:` +
    `${String(seconds).padStart(2, "0")}`
  );
}

function setState(nextState, removed = null) {
  clearLimitationScatter();

  if (nextState !== "running") {
    clearFalseEvent();
    closeTimeExtension();
  }

  gameState = nextState;

  shell.className =
    `site-shell state-${gameState}` +
    (
      removed
        ? ` loss-${removed.toLowerCase()}`
        : ""
    );

  triangle.className =
    "triangle" +
    (
      removed
        ? ` removed-${removed.toLowerCase()}`
        : ""
    );

  anchors.forEach((anchor) => {
    anchor.disabled =
      gameState !== "running";

    anchor.classList.toggle(
      "is-removed",
      anchor.dataset.anchor === removed
    );
  });

  if (gameState === "idle") {
    actionButton.textContent = "Begin Trial";
    actionButton.classList.remove("quiet");

    instruction.innerHTML =
      "You have the ability to remove one anchor per attempt.";

    statusElement.textContent =
      "AWAITING TRIAL";

  } else if (gameState === "running") {
    actionButton.textContent = "End Trial";
    actionButton.classList.add("quiet");

    instruction.innerHTML =
      "The structure is holding.<br>" +
      "Choose carefully.";

    statusElement.textContent = "STABLE";

  } else if (gameState === "lost") {
    actionButton.textContent = "Try Again";
    actionButton.classList.remove("quiet");

    instruction.innerHTML =
      `<b>${removed} was removed.</b><br>` +
      consequences[removed];

    statusElement.textContent =
      "STRUCTURE LOST";

    if (removed === "Limitation") {
      requestAnimationFrame(
        scatterForLimitation
      );
    }

  } else {
    actionButton.textContent = "Try Again";
    actionButton.classList.remove("quiet");

    instruction.innerHTML =
      "<b>The triangle endured.</b><br>" +
      "Variety, Duration, and Limitation " +
      "remained in balance.";

    statusElement.textContent =
      "TRIAL COMPLETE";
  }
}

function stopTimer() {
  window.clearInterval(timerId);
  timerId = null;
}

function begin() {
  stopTimer();
  clearFalseEvent();

  remaining = TRIAL_SECONDS;
  extensionOffered = false;
  eventNumber = 0;

  closeTimeExtension();

  timerElement.textContent =
    formatTime(remaining);

  setState("running");
  scheduleFalseEvent();

  timerId = window.setInterval(() => {
    remaining -= 1;

    timerElement.textContent =
      formatTime(remaining);

    if (remaining === 60) {
      offerTimeExtension();
    }

    if (remaining <= 0) {
      stopTimer();
      setState("won");
    }
  }, 1000);
}

actionButton?.addEventListener("click", () => {
  if (
    gameState === "idle" ||
    gameState === "lost" ||
    gameState === "won"
  ) {
    begin();
    return;
  }

  if (loseForEventAction("trial controls used")) return;

  stopTimer();

  remaining = TRIAL_SECONDS;

  timerElement.textContent =
    formatTime(remaining);

  setState("idle");
});

acceptExtensionButton?.addEventListener(
  "click",
  () => {
    if (gameState !== "running") {
      return;
    }

    if (loseForEventAction("duration altered")) return;

    const extensionSeconds =
      readExtensionSeconds();

    if (extensionSeconds === null) {
      return;
    }

    stopTimer();
    closeTimeExtension();
    setState("lost", "Duration");

    instruction.innerHTML =
      "<b>Duration was extended.</b><br>" +
      "Changing the trial's fixed duration " +
      "removed its original boundary.";
  }
);

declineExtensionButton?.addEventListener(
  "click",
  () => {
    if (loseForEventAction("duration prompt answered")) return;
    closeTimeExtension();
  }
);

[
  extensionMinutesInput,
  extensionSecondsInput
].forEach((input) => {
  if (!input) {
    return;
  }

  input.addEventListener("input", () => {
    if (extensionError) {
      extensionError.hidden = true;
    }
  });

  input.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Enter") {
        acceptExtensionButton?.click();
      }
    }
  );
});

timeExtensionModal?.addEventListener(
  "click",
  (event) => {
    if (event.target === timeExtensionModal) {
      closeTimeExtension();
    }
  }
);

anchors.forEach((anchor) => {
  anchor.addEventListener("click", () => {
    if (gameState !== "running") {
      return;
    }

    if (loseForEventAction(`${anchor.dataset.anchor} touched`)) return;

    stopTimer();

    setState(
      "lost",
      anchor.dataset.anchor
    );
  });
});

function openRules() {
  if (!rulesModal) {
    return;
  }

  rulesModal.hidden = false;
  closeRulesButton?.focus();
}

function closeRules() {
  if (!rulesModal) {
    return;
  }

  rulesModal.hidden = true;
  rulesButton?.focus();
}

rulesButton?.addEventListener(
  "click",
  () => {
    if (loseForEventAction("rules opened")) return;
    openRules();
  }
);

closeRulesButton?.addEventListener(
  "click",
  closeRules
);

understoodButton?.addEventListener(
  "click",
  closeRules
);

rulesModal?.addEventListener(
  "click",
  (event) => {
    if (event.target === rulesModal) {
      closeRules();
    }
  }
);

document.addEventListener(
  "keydown",
  (event) => {
    if (event.key !== "Escape") {
      return;
    }

    if (
      timeExtensionModal &&
      !timeExtensionModal.hidden
    ) {
      closeTimeExtension();

    } else if (
      rulesModal &&
      !rulesModal.hidden
    ) {
      closeRules();
    }
  }
);