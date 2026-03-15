const AUTH_TOKEN = "AUTH_TOKEN";

let autoRefreshInterval = null;
let lastStatus = null;

window.onload = () => {
  fetchMailbox();
  startAutoRefresh();
  renderStats();
};

// fetch from Blynk HTTP API
async function fetchMailbox() {
  try {
    const [lightAdc, mailStatus] = await Promise.all([
      fetch(`https://blynk.cloud/external/api/get?token=${AUTH_TOKEN}&v0`), // V0 (light)
      fetch(`https://blynk.cloud/external/api/get?token=${AUTH_TOKEN}&v10`), // V10 (mail status)
    ]);

    const light = parseFloat(await lightAdc.text());
    const status = (await mailStatus.text()).trim();

    // if the mailbox was just opened, log the open event
    if (status === "open" && lastStatus !== "open") {
      recordOpenEvent();
    }

    lastStatus = status;

    // update dashboard
    update(light, status);
  } catch (err) {
    console.log(err);
  }
}

// log open
function recordOpenEvent() {
  const events = JSON.parse(localStorage.getItem("openEvents") || "[]");
  events.push(new Date().toISOString());
  localStorage.setItem("openEvents", JSON.stringify(events));
  renderStats();
}

// update light reading, status, and timestamp
function update(light, status) {
  // update light reading
  document.getElementById("lightValue").textContent = light;

  // update mailbox status
  const statusText = document.getElementById("status");

  statusText.textContent = status;

  // update timestamp
  const now = new Date();
  document.getElementById("lastUpdated").textContent = now.toLocaleTimeString();
}

// update last opened and deliveries today 
function renderStats() {
  const events = JSON.parse(localStorage.getItem("openEvents") || "[]");

  // last opened
  if (events.length > 0) {
    const last = new Date(events[events.length - 1]);
    document.getElementById("lastOpened").textContent = last.toLocaleTimeString(
      [],
      { hour: "2-digit", minute: "2-digit" }
    );
  } else {
    document.getElementById("lastOpened").textContent = "{}";
  }

  // deliveries today
  const today = new Date().toDateString();
  const todayCount = events.filter(
    (e) => new Date(e).toDateString() === today
  ).length;
  document.getElementById("deliveriesToday").textContent = todayCount;
}

// auto refresh
function startAutoRefresh() {
  if (autoRefreshInterval) clearInterval(autoRefreshInterval);
  autoRefreshInterval = setInterval(fetchMailbox, 3000);
}
