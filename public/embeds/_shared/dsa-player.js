(function () {
  function phaseClass(phase) {
    const p = String(phase || "").toUpperCase();
    if (p === "BUILD" || p === "INIT") return "phase-build";
    if (p === "DONE" || p === "COMPLETE") return "phase-done";
    return "phase-replace";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  window.DsaPlayer = {
    mount: function (config) {
      let steps = [];
      let currentStep = 0;
      let timer = null;

      const btnPrev = document.getElementById("btn-prev");
      const btnPlay = document.getElementById("btn-play");
      const btnNext = document.getElementById("btn-next");
      const btnReset = document.getElementById("btn-reset");
      const speedSelect = document.getElementById("speed-select");
      const stepCounter = document.getElementById("step-counter");
      const phaseBadge = document.getElementById("phase-badge");
      const narration = document.getElementById("narration");
      const varsGrid = document.getElementById("vars-grid");

      function stopPlay() {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
        if (btnPlay) btnPlay.textContent = "Play";
      }

      function render() {
        const step = steps[currentStep];
        if (!step) return;

        if (stepCounter) stepCounter.textContent = `${currentStep + 1} / ${steps.length}`;
        if (phaseBadge) {
          phaseBadge.textContent = step.phase || "STEP";
          phaseBadge.className = "phase-badge " + phaseClass(step.phase);
        }
        if (narration) narration.textContent = step.narration || "";
        if (varsGrid && Array.isArray(step.vars)) {
          varsGrid.innerHTML = step.vars
            .map(
              (v) =>
                `<div class="var-box"><span>${escapeHtml(v.label)}</span><strong>${escapeHtml(v.value)}</strong></div>`
            )
            .join("");
        }

        if (btnPrev) btnPrev.disabled = currentStep === 0;
        if (btnNext) btnNext.disabled = currentStep >= steps.length - 1;

        if (typeof config.renderStep === "function") {
          config.renderStep(step, currentStep, steps.length);
        }
      }

      function togglePlay() {
        if (timer) {
          stopPlay();
          return;
        }
        if (currentStep >= steps.length - 1) {
          currentStep = 0;
        }
        if (btnPlay) btnPlay.textContent = "Pause";
        const delay = Number(speedSelect ? speedSelect.value : 950) || 950;
        timer = setInterval(() => {
          if (currentStep < steps.length - 1) {
            currentStep++;
            render();
          } else {
            stopPlay();
          }
        }, delay);
      }

      function reload() {
        stopPlay();
        steps = config.buildSteps();
        currentStep = 0;
        render();
      }

      if (btnPrev) {
        btnPrev.addEventListener("click", () => {
          stopPlay();
          if (currentStep > 0) {
            currentStep--;
            render();
          }
        });
      }

      if (btnNext) {
        btnNext.addEventListener("click", () => {
          stopPlay();
          if (currentStep < steps.length - 1) {
            currentStep++;
            render();
          }
        });
      }

      if (btnReset) {
        btnReset.addEventListener("click", () => {
          stopPlay();
          currentStep = 0;
          render();
        });
      }

      if (btnPlay) btnPlay.addEventListener("click", togglePlay);

      if (speedSelect) {
        speedSelect.addEventListener("change", () => {
          if (timer) {
            stopPlay();
            togglePlay();
          }
        });
      }

      reload();
      return { reload, stopPlay };
    },
  };
})();
