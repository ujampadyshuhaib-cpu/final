(() => {
  const apiBase = (window.APP_CONFIG?.apiBaseUrl || "").replace(/\/+$/, "");
  const tokenKey = "saadiya_admin_token";
  const loginView = document.getElementById("login-view");
  const dashboardView = document.getElementById("dashboard-view");
  const loginForm = document.getElementById("login-form");
  const loginButton = document.getElementById("login-button");
  const loginMessage = document.getElementById("login-message");
  const teamEditorList = document.getElementById("team-editor-list");
  const teamFilter = document.getElementById("team-filter");
  const submissionRows = document.getElementById("submission-rows");
  const dashboardMessage = document.getElementById("dashboard-message");
  const pageSize = 50;
  let token = sessionStorage.getItem(tokenKey);
  let currentPage = 1;
  let pageCount = 1;
  let teams = [];

  async function request(path, options = {}) {
    let response;
    try {
      response = await fetch(`${apiBase}/api${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...options.headers,
        },
      });
    } catch {
      throw new Error("Unable to reach the game service. Check the API URL and your connection.");
    }
    const data = await response.json().catch(() => ({}));
    if (response.status === 401 && path !== "/auth/login") {
      token = null;
      sessionStorage.removeItem(tokenKey);
      showLogin("Your session expired. Please sign in again.");
    }
    if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
    return data;
  }

  function showLogin(error = "") {
    dashboardView.hidden = true;
    loginView.hidden = false;
    document.getElementById("admin-identity").hidden = true;
    loginMessage.textContent = error;
  }

  function showDashboard(email) {
    loginView.hidden = true;
    dashboardView.hidden = false;
    document.getElementById("admin-identity").hidden = false;
    document.getElementById("admin-email").textContent = email;
  }

  function showDashboardMessage(text, kind = "") {
    dashboardMessage.textContent = text;
    dashboardMessage.className = `dashboard-message ${kind}`;
  }

  function makeCell(text) {
    const cell = document.createElement("td");
    cell.textContent = text;
    return cell;
  }

  function renderTeams(teamCounts) {
    teams = teamCounts.map(({ id, name }) => ({ id, name }));

    const selected = teamFilter.value;
    teamFilter.replaceChildren(new Option("All teams", ""));
    teams.forEach((team) => teamFilter.add(new Option(team.name, String(team.id))));
    if (teams.some((team) => String(team.id) === selected)) teamFilter.value = selected;

    teamEditorList.replaceChildren();
    teams.forEach((team) => {
      const form = document.createElement("form");
      form.className = "team-editor";
      const input = document.createElement("input");
      input.type = "text";
      input.value = team.name;
      input.maxLength = 60;
      input.setAttribute("aria-label", `Team name for ${team.name}`);
      const button = document.createElement("button");
      button.type = "submit";
      button.textContent = "SAVE NAME";
      form.append(input, button);
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const name = input.value.trim();
        if (!name || name.length > 60) {
          showDashboardMessage("Team names must be between 1 and 60 characters.");
          input.focus();
          return;
        }
        button.disabled = true;
        button.textContent = "SAVING...";
        showDashboardMessage("");
        try {
          const result = await request(`/admin/teams/${team.id}`, {
            method: "PATCH",
            body: JSON.stringify({ name }),
          });
          showDashboardMessage(`${result.team.name} updated. Existing supporter entries remain associated.`, "success");
          await loadDashboard();
        } catch (error) {
          showDashboardMessage(error.message);
        } finally {
          button.disabled = false;
          button.textContent = "SAVE NAME";
        }
      });
      teamEditorList.append(form);
    });
  }

  function renderSubmissions(submissions) {
    submissionRows.replaceChildren();
    if (!submissions.length) {
      const row = document.createElement("tr");
      const cell = makeCell("No supporter entries match these filters.");
      cell.colSpan = 4;
      cell.className = "table-empty";
      row.append(cell);
      submissionRows.append(row);
      return;
    }
    submissions.forEach((submission) => {
      const row = document.createElement("tr");
      const date = new Date(submission.submittedAt);
      row.append(
        makeCell(submission.name),
        makeCell(submission.className),
        makeCell(submission.teamName),
        makeCell(Number.isNaN(date.getTime()) ? "—" : date.toLocaleString()),
      );
      submissionRows.append(row);
    });
  }

  async function loadDashboard() {
    submissionRows.replaceChildren();
    const loadingRow = document.createElement("tr");
    const loadingCell = makeCell("Loading supporter entries...");
    loadingCell.colSpan = 4;
    loadingCell.className = "table-empty";
    loadingRow.append(loadingCell);
    submissionRows.append(loadingRow);

    const parameters = new URLSearchParams({
      page: String(currentPage),
      limit: String(pageSize),
    });
    const selectedTeam = teamFilter.value;
    const search = document.getElementById("search-input").value.trim();
    if (selectedTeam) parameters.set("teamId", selectedTeam);
    if (search) parameters.set("search", search);
    try {
      const data = await request(`/admin/dashboard?${parameters.toString()}`);
      document.getElementById("total-count").textContent = data.totalParticipants.toLocaleString();
      const teamStats = document.getElementById("team-stats");
      teamStats.replaceChildren();
      data.teams.forEach((team) => {
        const card = document.createElement("article");
        card.className = "team-stat";
        const name = document.createElement("span");
        name.className = "team-stat-name";
        name.textContent = team.name;
        const count = document.createElement("strong");
        count.textContent = Number(team.supporterCount).toLocaleString();
        card.append(name, count);
        teamStats.append(card);
      });
      renderTeams(data.teams);
      renderSubmissions(data.submissions);
      pageCount = Math.max(1, data.pagination.totalPages);
      document.getElementById("page-label").textContent = `Page ${data.pagination.page} of ${pageCount}`;
      document.getElementById("previous-page").disabled = data.pagination.page <= 1;
      document.getElementById("next-page").disabled = data.pagination.page >= pageCount;
      document.getElementById("result-count").textContent =
        `${data.pagination.totalItems.toLocaleString()} matching supporter${data.pagination.totalItems === 1 ? "" : "s"}`;
    } catch (error) {
      const row = document.createElement("tr");
      const cell = makeCell(error.message);
      cell.colSpan = 4;
      cell.className = "table-empty";
      row.append(cell);
      submissionRows.replaceChildren(row);
      showDashboardMessage(error.message);
    }
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginButton.disabled = true;
    loginMessage.textContent = "";
    try {
      const result = await request("/auth/login", {
        method: "POST",
        headers: {},
        body: JSON.stringify({
          email: document.getElementById("login-email").value.trim(),
          password: document.getElementById("login-password").value,
        }),
      });
      token = result.token;
      sessionStorage.setItem(tokenKey, token);
      showDashboard(result.admin.email);
      loginForm.reset();
      await loadDashboard();
    } catch (error) {
      loginMessage.textContent = error.message;
    } finally {
      loginButton.disabled = false;
    }
  });

  document.getElementById("filters-form").addEventListener("submit", (event) => {
    event.preventDefault();
    currentPage = 1;
    loadDashboard();
  });
  teamFilter.addEventListener("change", () => {
    currentPage = 1;
    loadDashboard();
  });
  document.getElementById("previous-page").addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage -= 1;
      loadDashboard();
    }
  });
  document.getElementById("next-page").addEventListener("click", () => {
    if (currentPage < pageCount) {
      currentPage += 1;
      loadDashboard();
    }
  });
  document.getElementById("logout-button").addEventListener("click", async () => {
    try {
      await request("/auth/logout", { method: "POST" });
    } catch (error) {
      showLogin(error.message);
    }
    token = null;
    sessionStorage.removeItem(tokenKey);
    loginForm.reset();
    showLogin();
  });

  async function start() {
    if (!token) return showLogin();
    try {
      const result = await request("/auth/me");
      showDashboard(result.admin.email);
      await loadDashboard();
    } catch (error) {
      showLogin(error.message);
    }
  }

  start();
})();
