(() => {
  const apiBase = (window.APP_CONFIG?.apiBaseUrl || "").replace(/\/+$/, "");
  const teamList = document.getElementById("team-list");
  const form = document.getElementById("prediction-form-element");
  const submitButton = document.getElementById("submit-button");
  const selectedTeamName = document.getElementById("selected-team-name");
  const message = document.getElementById("form-message");
  let teams = [];
  let selectedTeamId = null;
  let isSubmitting = false;

  async function request(path, options = {}) {
    let response;
    try {
      response = await fetch(`${apiBase}/api${path}`, {
        ...options,
        headers: { "Content-Type": "application/json", ...options.headers },
      });
    } catch {
      throw new Error("We couldn't reach the game service. Please check your connection and try again.");
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
    return data;
  }

  function showMessage(text, kind) {
    message.textContent = text;
    message.className = `form-message ${kind}`;
  }

  function renderTeams() {
    teamList.replaceChildren();
    teams.forEach((team, index) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "team-card";
      card.setAttribute("aria-pressed", String(team.id === selectedTeamId));
      card.setAttribute("aria-label", `Choose ${team.name}`);

      const number = document.createElement("span");
      number.className = "team-number";
      number.textContent = `SIDE 0${index + 1}`;
      const crest = document.createElement("span");
      crest.className = "team-crest";
      crest.setAttribute("aria-hidden", "true");
      crest.textContent = team.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
      const name = document.createElement("span");
      name.className = "team-name";
      name.textContent = team.name;
      card.append(number, crest, name);
      card.addEventListener("click", () => {
        selectedTeamId = team.id;
        selectedTeamName.textContent = team.name;
        selectedTeamName.classList.add("has-selection");
        teamList.querySelectorAll(".team-card").forEach((item) => {
          item.setAttribute("aria-pressed", String(item === card));
        });
        submitButton.disabled = isSubmitting || !selectedTeamId;
        message.textContent = "";
      });
      teamList.append(card);
    });
  }

  async function loadTeams() {
    try {
      const data = await request("/teams");
      if (!Array.isArray(data.teams) || data.teams.length !== 4) {
        throw new Error("The game teams are not configured correctly. Please contact the game organizer.");
      }
      teams = data.teams;
      renderTeams();
      submitButton.disabled = !selectedTeamId;
    } catch (error) {
      teamList.replaceChildren();
      const failure = document.createElement("p");
      failure.className = "team-loading";
      failure.setAttribute("role", "alert");
      failure.textContent = error.message;
      teamList.append(failure);
      submitButton.disabled = true;
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    const name = document.getElementById("student-name").value.trim();
    const className = document.getElementById("student-class").value.trim();
    if (name.length < 2 || !className || !selectedTeamId) {
      showMessage("Enter your full name and class, then choose a team.", "error");
      return;
    }

    isSubmitting = true;
    submitButton.disabled = true;
    submitButton.querySelector("span").textContent = "SUBMITTING...";
    showMessage("", "");
    try {
      await request("/submissions", {
        method: "POST",
        body: JSON.stringify({ name, className, teamId: selectedTeamId }),
      });
      showMessage("Your prediction is in. Thanks for backing your team!", "success");
      form.reset();
      selectedTeamId = null;
      selectedTeamName.textContent = "Choose a team above";
      selectedTeamName.classList.remove("has-selection");
      renderTeams();
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      isSubmitting = false;
      submitButton.querySelector("span").textContent = "SUBMIT MY PREDICTION";
      submitButton.disabled = !selectedTeamId;
    }
  });

  loadTeams();
})();
