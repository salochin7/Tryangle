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

let gameState = "idle";
let remaining = TRIAL_SECONDS;
let timerId = null;
let extensionOffered = false;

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

  remaining = TRIAL_SECONDS;
  extensionOffered = false;

  closeTimeExtension();

  timerElement.textContent =
    formatTime(remaining);

  setState("running");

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
  closeTimeExtension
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
  openRules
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